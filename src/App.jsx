import { useEffect, useState } from 'react'
import { fetchNewestShows } from './api/tvmaze.js'
import ErrorMessage from './components/ErrorMessage.jsx'
import Loader from './components/Loader.jsx'
import ShowCard from './components/ShowCard.jsx'

const LOADING = { status: 'loading' }

export default function App() {
  const [state, setState] = useState(LOADING)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    fetchNewestShows(controller.signal)
      .then((shows) => {
        if (!controller.signal.aborted) setState({ status: 'ready', shows })
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        console.error(error)
        setState({ status: 'error', details: error.message })
      })

    return () => controller.abort()
  }, [attempt])

  const retry = () => {
    setState(LOADING)
    setAttempt((n) => n + 1)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-8">
        <h1 className="text-4xl font-extrabold tracking-tight">
          Watch<span className="text-gold">Next</span>
        </h1>
        <p className="mt-1 text-cream/70">The newest TV shows on TVmaze</p>
      </header>

      <main>
        {state.status === 'loading' && <Loader />}
        {state.status === 'error' && (
          <ErrorMessage details={state.details} onRetry={retry} />
        )}
        {state.status === 'ready' &&
          (state.shows.length > 0 ? (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {state.shows.map((show) => (
                <ShowCard key={show.id} show={show} />
              ))}
            </ul>
          ) : (
            <p className="py-24 text-center text-cream/70">No shows found.</p>
          ))}
      </main>

      <footer className="mt-10 text-center text-sm text-cream/50">
        Data provided by{' '}
        <a
          href="https://www.tvmaze.com"
          target="_blank"
          rel="noreferrer"
          className="text-gold underline"
        >
          TVmaze
        </a>
      </footer>
    </div>
  )
}
