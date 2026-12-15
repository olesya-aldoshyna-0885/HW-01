export default function Loader({ text = 'Loading shows…' }) {
  return (
    <div role="status" className="flex flex-col items-center gap-4 py-24">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-gold/20 border-t-gold" />
      <p className="text-center text-cream/70">{text}</p>
    </div>
  )
}
