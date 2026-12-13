export default function ErrorMessage({ details, onRetry }) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-md rounded-xl border border-red-500/50 bg-panel p-6 text-center"
    >
      <h2 className="text-xl font-semibold">Couldn’t load the shows</h2>
      <p className="mt-2 text-cream/70">
        Check your internet connection and try again.
      </p>
      <p className="mt-2 text-sm text-cream/50">Details: {details}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 cursor-pointer rounded-lg bg-gold px-5 py-2 font-semibold text-night transition hover:shadow-glow"
      >
        Try again
      </button>
    </div>
  )
}
