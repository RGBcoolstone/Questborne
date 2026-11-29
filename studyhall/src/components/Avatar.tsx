/** Shows an emoji avatar, or an uploaded / provider picture when the value is an image. */
export default function Avatar({ value, size = 24 }: { value: string; size?: number }) {
  if (/^(data:image|https?:)/.test(value)) {
    return <img src={value} alt="" width={size} height={size} referrerPolicy="no-referrer" className="inline-block rounded-full object-cover align-middle" style={{ width: size, height: size }} />;
  }
  return <span>{value}</span>;
}
