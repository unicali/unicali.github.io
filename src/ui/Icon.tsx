/** Mismo SVG que `svgIcon` (src/lib/icons.ts), para React. */
export default function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg className="ico" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
