/**
 * The official Jesus Youth mark.
 *
 * Expects the logo at `public/logo.png` (or logo.svg — update LOGO_SRC).
 * Per JY CET convention the campus lockup is the mark with JYCET beneath it.
 *
 * The background was made transparent by scripts/transparent-logo.py. That
 * matters for dark mode: the outer black ring drops into the background and
 * the white ring inside it becomes the outline, so the mark reads on both
 * themes with no recolouring or backing plate.
 */
const LOGO_SRC = "/logo.png";

export function Logo({
  className = "",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      className={`inline-grid place-items-center ${className}`}
      style={style}
    >
      {/* Not next/image: the plate sizes this, and a missing file should
          degrade quietly rather than throw a build-time error. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={LOGO_SRC}
        alt="Jesus Youth"
        className="h-full w-full object-contain"
      />
    </span>
  );
}

/**
 * Vertical lockup — mark above, JYCET below. Use in the hero and footer.
 */
export function LogoLockup({
  size = 96,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span className={`inline-flex flex-col items-center gap-2.5 ${className}`}>
      <Logo className="shrink-0" style={{ width: size, height: size }} />
      <span
        className="font-serif font-bold leading-none tracking-[0.22em] text-ink"
        style={{ fontSize: Math.max(13, size * 0.19) }}
      >
        JYCET
      </span>
    </span>
  );
}

/**
 * Horizontal lockup for the header, where vertical space is tight.
 */
export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <Logo className="h-10 w-10 shrink-0" />
      <span className="leading-tight">
        <span
          className="block font-serif font-semibold tracking-tight text-ink"
          style={{ fontSize: compact ? "0.95rem" : "1.05rem" }}
        >
          Jesus Youth
        </span>
        <span className="block text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-gold">
          CET Campus
        </span>
      </span>
    </span>
  );
}
