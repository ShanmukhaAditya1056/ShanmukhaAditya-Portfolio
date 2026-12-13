/**
 * SA monogram (same drawing as /public/logo-mark.svg and the favicon).
 * `tile` draws the yellow rounded tile; without it the strokes use currentColor for use on any surface.
 */
export function LogoMark({ size = 40, tile = true, className = '' }) {
  const ink = tile ? 'rgb(var(--rgb-ink))' : 'currentColor';
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true" focusable="false" className={className}>
      {tile && (
        <>
          <rect width="64" height="64" rx="16" fill="rgb(var(--rgb-ground))" />
          <rect x="1.5" y="1.5" width="61" height="61" rx="14.5" stroke="rgb(var(--rgb-red))" strokeWidth="3" />
        </>
      )}
      <path d="M13 18 Q32 10.5 51 18" stroke={ink} strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
      <g stroke={ink} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M28.2 27 C26.9 24.1 24.3 22.6 21.3 22.6 C17.4 22.6 14.6 24.8 14.6 28.1 C14.6 35.4 28.6 32.6 28.6 40.4 C28.6 44 25.5 46.4 21.3 46.4 C17.9 46.4 15.4 45 13.9 42.4" />
        <path d="M34.2 46.6 L42.6 22.4 L51 46.6" />
        <path d="M37.6 38.6 H47.6" strokeWidth="4" />
      </g>
    </svg>
  );
}
