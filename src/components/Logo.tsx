/** Questborne mark: an open book with a guiding star. */
export default function Logo({ size = 44, className = '' }: { size?: number; className?: string }) {
  return <img src="/logo-mark.png" alt="Questborne Academy" className={`w-auto ${className}`} style={{ height: size }} />;
}
