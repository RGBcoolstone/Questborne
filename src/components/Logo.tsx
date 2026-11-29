/** StudyHall mark: a hall doorway with an XP lightning bolt. */
export default function Logo({ size = 44, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="StudyHall" className={className}>
      <defs>
        <linearGradient id="sh-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7C4DFF" />
          <stop offset="1" stopColor="#19D3F3" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#sh-g)" />
      <path d="M17 50V31a15 15 0 0 1 30 0v19" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M35 17 25 35h7l-3 13 11-19h-7z" fill="#FFC933" />
      <rect x="13" y="50" width="38" height="4" rx="2" fill="#fff" />
    </svg>
  );
}
