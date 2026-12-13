const API_URL = import.meta.env.VITE_TVMAZE_API_URL || 'https://api.tvmaze.com'

const IDS_PER_PAGE = 250 // TVmaze: page N of /shows holds IDs N*250 .. N*250+249
const PAGES_TO_LOAD = 15
const BATCH_SIZE = 4
const SHOWS_LIMIT = 20
const TIMEOUT_MS = 20000

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function getJson(path, signal, retries = 5) {
  const response = await fetch(`${API_URL}${path}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  })

  // TVmaze allows about 20 requests per 10 seconds.
  if (response.status === 429 && retries > 0) {
    await wait(2000)
    signal.throwIfAborted()
    return getJson(path, signal, retries - 1)
  }

  if (!response.ok) {
    throw new Error(`TVmaze responded with status ${response.status}`)
  }

  return response.json()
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
  const maxId = Math.max(...Object.keys(updates).map(Number))
  const lastPage = Math.floor(maxId / IDS_PER_PAGE)
  const pages = Array.from({ length: PAGES_TO_LOAD }, (_, i) => lastPage - i)

  const shows = []
  for (let i = 0; i < pages.length; i += BATCH_SIZE) {
    const batch = pages.slice(i, i + BATCH_SIZE)
    const results = await Promise.all(
      batch.map((page) => getJson(`/shows?page=${page}`, signal)),
    )
    shows.push(...results.flat())
  }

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
