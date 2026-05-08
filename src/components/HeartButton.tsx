type Props = {
  active: boolean;
  onToggle: () => void;
  className?: string;
  label?: string;
};

export function HeartButton({ active, onToggle, className = "", label }: Props) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={
        label ?? (active ? "Remove from favorites" : "Add to favorites")
      }
      title={active ? "Remove from favorites" : "Save to favorites"}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
        active
          ? "bg-rose-50 text-rose-500 ring-1 ring-rose-200 hover:bg-rose-100"
          : "bg-white/70 text-leaf-400 ring-1 ring-leaf-200 hover:bg-white hover:text-rose-400"
      } ${className}`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z" />
      </svg>
    </button>
  );
}
