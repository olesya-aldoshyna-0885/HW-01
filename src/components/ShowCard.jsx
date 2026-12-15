// Search results can lack a picture, a rating or a premiere date.
export default function ShowCard({ show }) {
  const year = show.premiered?.slice(0, 4) ?? 'TBA'
  const rating = show.rating?.average?.toFixed(1) ?? '—'

  return (
    <li className="group relative aspect-[2/3] overflow-hidden rounded-xl bg-panel transition duration-300 hover:-translate-y-1 hover:shadow-glow">
      {show.image ? (
        <img
          src={show.image.medium}
          alt={show.name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center border border-dashed border-gold/40 px-3 pb-16 text-center">
          <p className="text-sm text-gold">
            Use your imagination while we work on loading the picture ✨
          </p>
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent p-3 pt-12">
        <h2 className="line-clamp-2 text-sm font-semibold sm:text-base">
          {show.name}
        </h2>
        <p className="mt-1 flex items-center justify-between text-sm">
          <span className="font-bold text-gold">★ {rating}</span>
          <span className="text-cream/70">{year}</span>
        </p>
      </div>
    </li>
  )
}
