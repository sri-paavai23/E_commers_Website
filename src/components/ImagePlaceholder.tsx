export function ImagePlaceholder({
  label = "No photo",
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-stone-100 via-stone-100 to-stone-200/70 text-stone-400">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={compact ? "h-5 w-5" : "h-8 w-8"}
      >
        <rect width="18" height="18" x="3" y="3" rx="2.5" ry="2.5" />
        <circle cx="9" cy="9" r="2" />
        <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
      </svg>
      {!compact && label ? (
        <span className="text-[11px] font-medium tracking-wide text-stone-400">
          {label}
        </span>
      ) : null}
    </div>
  );
}
