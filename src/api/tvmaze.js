const API_URL = import.meta.env.VITE_TVMAZE_API_URL || 'https://api.tvmaze.com'

const IDS_PER_PAGE = 250 // TVmaze: page N of /shows holds IDs N*250 .. N*250+249
const PAGES_TO_LOAD = 15
const BATCH_SIZE = 4
const SHOWS_LIMIT = 20
const TIMEOUT_MS = 20000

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

// Adding ?error to the page address simulates a failed request.
async function simulateErrorIfRequested() {
  if (new URLSearchParams(window.location.search).has('error')) {
    await wait(1000)
    throw new Error('Simulated error (the address contains ?error)')
  }
}

export async function fetchNewestShows(signal) {
  await simulateErrorIfRequested()

  const updates = await getJson('/updates/shows', signal)
  // Not Math.max(...ids): there are too many IDs to pass as function arguments.
  const maxId = Object.keys(updates).reduce(
    (max, id) => Math.max(max, Number(id)),
    0,
  )
  const lastPage = Math.floor(maxId / IDS_PER_PAGE)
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
