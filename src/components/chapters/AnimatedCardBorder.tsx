// A short bright segment that travels along the literal border line of the parent
// card (constant speed around the rectangle, corners included) rather than a radial
// glow sweeping from the center. Render this as an absolutely-positioned child of a
// `relative`-positioned card.
export const AnimatedCardBorder = () => (
  <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
    <rect
      x="0"
      y="0"
      width="100%"
      height="100%"
      rx="11"
      pathLength={100}
      fill="none"
      stroke="hsl(var(--primary))"
      strokeWidth={2}
      strokeLinecap="round"
      strokeDasharray="12 88"
      className="animate-border-trace"
    />
  </svg>
);
