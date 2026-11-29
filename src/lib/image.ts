const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

/** Centre-crops an uploaded picture to a small square JPEG data URL for use as an avatar. */
export async function resizeToAvatar(file: File, size = 128): Promise<string> {
  if (!TYPES.includes(file.type)) throw new Error('Choose a PNG, JPG, WebP or GIF image.');
  if (file.size > 5 * 1024 * 1024) throw new Error('That image is over 5 MB. Choose a smaller one.');
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error('Couldn’t read that image.');
  }
  const m = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  canvas.getContext('2d')!.drawImage(bmp, (bmp.width - m) / 2, (bmp.height - m) / 2, m, m, 0, 0, size, size);
  bmp.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}
