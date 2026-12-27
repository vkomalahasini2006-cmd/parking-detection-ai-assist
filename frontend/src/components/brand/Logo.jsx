export default function Logo({ compact = false }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-line-strong/80 bg-elevated text-ink">
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
          <path
            fill="currentColor"
            d="M6.4 4h6.3a4.6 4.6 0 0 1 0 9.2H9.5V20H6.4V4zm3.1 2.6v4h3.1a2 2 0 0 0 0-4H9.5z"
          />
          <circle cx="17.8" cy="18" r="2.3" fill="#8B7CF6" />
        </svg>
      </span>
      {!compact && (
        <span className="text-[15.5px] font-bold tracking-tight text-ink">
          ParkVision <span className="font-semibold text-violet-mist">AI</span>
        </span>
      )}
    </span>
  );
}
