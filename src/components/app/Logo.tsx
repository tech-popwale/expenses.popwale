const LOGO_URL = "/popwale-logo.webp";

/** Popwale brand logo rendered on a guaranteed white background even in dark mode. */
export function Logo({ className, wrapperClassName }: { className?: string; wrapperClassName?: string }) {
  return (
    <span className={`inline-flex items-center justify-center rounded-2xl bg-white px-2 py-1 ${wrapperClassName ?? ""}`}>
      <img
        src={LOGO_URL}
        alt="Popwale"
        width={1160}
        height={509}
        className={`bg-white ${className ?? ""}`}
      />
    </span>
  );
}
