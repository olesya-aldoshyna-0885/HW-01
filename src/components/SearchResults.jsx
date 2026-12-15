import { useEffect, useState } from 'react'
import {
  SEARCH_PAGE_SIZE,
  SEARCH_START,
  findMoreShows,
  searchShows,
} from '../api/tvmaze.js'
import ErrorMessage from './ErrorMessage.jsx'
import Loader from './Loader.jsx'
import ShowGrid from './ShowGrid.jsx'

const FIRST_REQUEST = { position: null }
const BUTTON =
  'cursor-pointer rounded-lg border border-gold px-5 py-2 font-semibold text-gold transition hover:shadow-glow disabled:cursor-default disabled:opacity-40 disabled:hover:shadow-none'

// The parent gives this component a new key for every search,
// so its state always belongs to one query.
export default function SearchResults({ query }) {
  const [request, setRequest] = useState(FIRST_REQUEST)
  const [state, setState] = useState({
    status: 'loading',
    pages: [],
    index: 0,
    position: SEARCH_START,
    done: false,
  })

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    const load = request.position
      ? findMoreShows({
          query,
          position: request.position,
          excludeIds: request.excludeIds,
          signal,
          onProgress: (progress) => {
            if (!signal.aborted) setState((s) => ({ ...s, progress }))
          },
        })
      : searchShows(query, signal).then((shows) => ({
          shows,
          position: SEARCH_START,
          done: shows.length < SEARCH_PAGE_SIZE,
        }))

    load
      .then(({ shows, position, done }) => {
        if (signal.aborted) return
        setState((s) => {
          const pages = shows.length > 0 ? [...s.pages, shows] : s.pages
          const index = Math.max(pages.length - 1, 0)
          return { status: 'ready', pages, index, position, done }
        })
      })
      .catch((error) => {
        if (signal.aborted) return
        console.error(error)
        setState((s) => ({ ...s, status: 'error', details: error.message }))
      })

    return () => controller.abort()
  }, [query, request])

  const { status, pages, index, position, done, progress, details } = state
  const isLastPage = index >= pages.length - 1
  const hasPagination = pages.length > 1 || (pages.length === 1 && !done)

  const load = (nextRequest) => {
    setState((s) => ({ ...s, status: 'loading', progress: undefined }))
    setRequest(nextRequest)
  }

  const showPage = (nextIndex) =>
    setState((s) => ({ ...s, status: 'ready', index: nextIndex }))

  const next = () => {
    if (!isLastPage) return showPage(index + 1)
    load({ position, excludeIds: new Set(pages[0].map((show) => show.id)) })
  }

  return (
    <section>
      {pages.length > 0 && (
        <>
          <h2 className="mb-4 text-cream/70">
            Results for “{query}”{hasPagination && ` · page ${index + 1}`}
          </h2>
          <ShowGrid shows={pages[index]} />
        </>
      )}

      {hasPagination && (
        <nav className="mt-6 flex items-center justify-center gap-4">
          <button
            type="button"
            className={BUTTON}
            disabled={index === 0 || status === 'loading'}
            onClick={() => showPage(index - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            className={BUTTON}
            disabled={(isLastPage && done) || status === 'loading'}
            onClick={next}
          >
            Next
          </button>
        </nav>
      )}

      {pages.length > 1 && done && isLastPage && (
        <p className="mt-3 text-center text-cream/70">No more matches.</p>
      )}
      {pages.length === 1 && done && pages[0].length === SEARCH_PAGE_SIZE && (
        <p className="mt-3 text-center text-cream/70">No more matches.</p>
      )}

      {status === 'ready' && pages.length === 0 && (
        <p role="status" className="py-24 text-center text-cream/70">
          No shows match “{query}”. Try another title.
        </p>
      )}

      {status === 'loading' && (
        <Loader
          text={
            progress
              ? `Searching the catalog… ${progress.checked} of ${progress.total} pages checked`
              : 'Searching…'
          }
        />
      )}

      {status === 'error' && (
        <div className="mt-6">
          <ErrorMessage details={details} onRetry={() => load({ ...request })} />
        </div>
      )}
    </section>
  )
}
