export default function ShowCard({ show }) {
  const year = show.premiered.slice(0, 4)

  return (
    <li className="group relative aspect-[2/3] overflow-hidden rounded-xl bg-panel transition duration-300 hover:-translate-y-1 hover:shadow-glow">
      <img
        src={show.image.medium}
        alt={show.name}
        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent p-3 pt-12">
        <h2 className="line-clamp-2 text-sm font-semibold sm:text-base">
          {show.name}
        </h2>
        <p className="mt-1 flex items-center justify-between text-sm">
          <span className="font-bold text-gold">
            ★ {show.rating.average.toFixed(1)}
          </span>
          <span className="text-cream/70">{year}</span>
        </p>
      </div>
    </li>
  )
}
