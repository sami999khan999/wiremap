const CARDS = [
  { x: 0.5, y: 28.5, from: true },
  { x: 143.5, y: 0.5, from: false },
  { x: 143.5, y: 56.5, from: false },
] as const;

// The start screen's picture: one folder and the two it imports from, as a plain schematic.
export function WiredFolders() {
  return (
    <svg viewBox="0 0 208 93" width={208} height={93} fill="none" aria-hidden="true">
      <path
        d="M64.5 46.5h40M143.5 18.5h-39v56h39"
        className="stroke-[color-mix(in_oklch,var(--border)_60%,var(--fg-muted))]"
      />
      {CARDS.map(({ x, y, from }) => (
        <g key={y} transform={`translate(${x} ${y})`}>
          <rect
            width={64}
            height={36}
            className={from ? "fill-surface stroke-primary" : "fill-surface stroke-border"}
          />
          <path d="M10 12h5l2 2h7v10H10Z" className={from ? "stroke-primary" : "stroke-fg-muted"} />
          <path d="M32 15h20M32 21h12" strokeWidth={2} className="stroke-border" />
        </g>
      ))}
      <g className="fill-primary">
        <path d="M62 44h5v5h-5zM141 16h5v5h-5zM141 72h5v5h-5z" />
      </g>
    </svg>
  );
}
