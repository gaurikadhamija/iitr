export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading workspace">
      <div className="rounded-3xl bg-[#E8DCC3]/60 h-56 w-full border border-[#D6B08C]/40" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl bg-[#FCF9F3] border border-[#E8DCC3] p-6 space-y-3">
            <div className="w-11 h-11 rounded-xl bg-[#E8DCC3]/80" />
            <div className="h-5 w-2/3 rounded bg-[#E8DCC3]/80" />
            <div className="h-4 w-full rounded bg-[#E8DCC3]/55" />
            <div className="h-4 w-4/5 rounded bg-[#E8DCC3]/55" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-[#FCF9F3] border border-[#E8DCC3] p-6 space-y-4">
        <div className="h-5 w-48 rounded bg-[#E8DCC3]/80" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-xl bg-[#E8DCC3]/50" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function CardListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4 animate-pulse" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-2xl bg-[#FCF9F3] border border-[#E8DCC3] p-5 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="h-5 w-48 rounded bg-[#E8DCC3]/85" />
              <div className="h-4 w-72 max-w-full rounded bg-[#E8DCC3]/55" />
            </div>
            <div className="h-6 w-24 rounded-full bg-[#E8DCC3]/70 shrink-0" />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <div className="h-9 w-28 rounded-xl bg-[#E8DCC3]/65" />
            <div className="h-9 w-24 rounded-xl bg-[#E8DCC3]/45" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function GridSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse" aria-label="Loading items">
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="rounded-2xl bg-[#FCF9F3] border border-[#E8DCC3] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="h-4 w-24 rounded bg-[#E8DCC3]/75" />
            <div className="h-5 w-20 rounded-full bg-[#E8DCC3]/65" />
          </div>
          <div className="h-5 w-3/4 rounded bg-[#E8DCC3]/85" />
          <div className="h-4 w-full rounded bg-[#E8DCC3]/55" />
          <div className="h-9 w-32 rounded-xl bg-[#E8DCC3]/65 pt-1" />
        </div>
      ))}
    </div>
  );
}
