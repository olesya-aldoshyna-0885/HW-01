const API_URL = import.meta.env.VITE_TVMAZE_API_URL || 'https://api.tvmaze.com'

const IDS_PER_PAGE = 250 // TVmaze: page N of /shows holds IDs N*250 .. N*250+249
const PAGES_TO_LOAD = 15
const BATCH_SIZE = 4
const SHOWS_LIMIT = 20
const TIMEOUT_MS = 20000
export const SEARCH_PAGE_SIZE = 10 // TVmaze search returns at most 10 shows
// Where the catalog scan for further search results starts.
export const SEARCH_START = { nextPage: 0, lastPage: null, pending: [] }

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Aborts `controller` when `signal` aborts. Returns a function that unlinks them.
// (AbortSignal.any would do this, but older browsers do not have it.)
function followSignal(signal, controller) {
  const abort = () => controller.abort(signal.reason)
  if (signal.aborted) abort()
  else signal.addEventListener('abort', abort, { once: true })
  return () => signal.removeEventListener('abort', abort)
}

async function getJson(path, signal, { retries = 5, fallback } = {}) {
  const controller = new AbortController()
  const unfollow = followSignal(signal, controller)
  const timeout = setTimeout(
    () => controller.abort(new Error('TVmaze did not respond in time')),
    TIMEOUT_MS,
  )

  try {
    const response = await fetch(`${API_URL}${path}`, {
      signal: controller.signal,
    })

    // TVmaze allows about 20 requests per 10 seconds.
    if (response.status === 429 && retries > 0) {
      await wait(2000)
      signal.throwIfAborted()
      return await getJson(path, signal, { retries: retries - 1, fallback })
    }

    if (response.status === 404 && fallback !== undefined) {
      return fallback
    }

    if (!response.ok) {
      throw new Error(`TVmaze responded with status ${response.status}`)
    }

    return await response.json()
  } finally {
    clearTimeout(timeout)
    unfollow()
  }
}

// Loads catalog pages in small batches. If one request fails, the rest are cancelled.
async function getPages(pages, signal) {
  const controller = new AbortController()
  const unfollow = followSignal(signal, controller)
  const shows = []

  try {
    for (let i = 0; i < pages.length; i += BATCH_SIZE) {
      const results = await Promise.all(
        pages.slice(i, i + BATCH_SIZE).map((page) =>
          // A page that does not exist yet answers 404: treat it as empty.
          getJson(`/shows?page=${page}`, controller.signal, { fallback: [] }),
        ),
      )
      shows.push(...results.flat())
    }
    return shows
  } catch (error) {
    controller.abort()
    throw error
  } finally {
    unfollow()
  }
}

async function getLastPage(signal) {
  const updates = await getJson('/updates/shows', signal)
  // Not Math.max(...ids): there are too many IDs to pass as function arguments.
  const maxId = Object.keys(updates).reduce(
    (max, id) => Math.max(max, Number(id)),
    0,
  )
  return Math.floor(maxId / IDS_PER_PAGE)
}

// Adding ?error to the page address simulates a failed request.
async function simulateErrorIfRequested() {
  if (new URLSearchParams(window.location.search).has('error')) {
    await wait(1000)
    throw new Error('Simulated error (the address contains ?error)')
  }
}

export async function fetchNewestShows(signal) {
  await simulateErrorIfRequested()

  const lastPage = await getLastPage(signal)
  const pages = Array.from({ length: PAGES_TO_LOAD }, (_, i) => lastPage - i)

  const shows = await getPages(pages, signal)

  const today = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD

  return shows
    .filter(
      (show) =>
        show.image &&
        show.rating?.average != null &&
        show.premiered &&
        show.premiered <= today,
    )
    .sort((a, b) => b.premiered.localeCompare(a.premiered))
    .slice(0, SHOWS_LIMIT)
}

// TVmaze's own search: fuzzy, at most 10 results, no further pages.
export async function searchShows(query, signal) {
  const results = await getJson(
    `/search/shows?q=${encodeURIComponent(query)}`,
    signal,
  )
  return results.map((result) => result.show)
}

// The next results after TVmaze's search: scans the whole catalog, in ID order,
// for titles containing `query`, until there are enough for one page.
// `position` is not changed, so a failed call can be repeated with it.
export async function findMoreShows({
  query,
  position,
  excludeIds,
  signal,
  onProgress,
}) {
  const lastPage = position.lastPage ?? (await getLastPage(signal))
  const text = query.toLowerCase()
  let { nextPage, pending } = position

  while (pending.length < SEARCH_PAGE_SIZE && nextPage <= lastPage) {
    const length = Math.min(BATCH_SIZE, lastPage - nextPage + 1)
    const pages = Array.from({ length }, (_, i) => nextPage + i)
    const shows = await getPages(pages, signal)
    pending = pending.concat(
      shows.filter(
        (show) =>
          !excludeIds.has(show.id) && show.name.toLowerCase().includes(text),
      ),
    )
    nextPage += length
    onProgress({ checked: nextPage, total: lastPage + 1 })
  }

  const rest = pending.slice(SEARCH_PAGE_SIZE)
  return {
    shows: pending.slice(0, SEARCH_PAGE_SIZE),
    position: { nextPage, lastPage, pending: rest },
    done: nextPage > lastPage && rest.length === 0,
  }
}
