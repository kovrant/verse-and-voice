export function NamazStepCard({
  title,
  imageUrl,
  cardColor,
}: {
  title: string
  imageUrl?: string | null
  cardColor: string
}) {
  return (
    <div
      className="relative flex min-h-[140px] flex-col justify-end overflow-hidden rounded-2xl border border-border/40 p-4 shadow-soft sm:min-h-[160px] sm:p-5"
      style={{
        background: `linear-gradient(135deg, ${cardColor}22 0%, ${cardColor}44 100%)`,
      }}
    >
      {/* The left edge fades into the card so the title stays readable. */}
      {imageUrl && (
        <div
          className="pointer-events-none absolute inset-y-0 right-0 aspect-[20/13] max-w-[68%] bg-no-repeat [mask-image:linear-gradient(to_right,transparent,black_12%)]"
          style={{
            backgroundImage: `url(${imageUrl})`,
            backgroundSize: "cover",
            backgroundPosition: "right bottom",
          }}
          aria-hidden
        />
      )}
      <p className="relative max-w-[38%] text-xl font-bold leading-tight tracking-tight text-foreground">
        {title}
      </p>
    </div>
  )
}
