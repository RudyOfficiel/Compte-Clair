export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((char) => char + char)
          .join('')
      : clean;
  const value = Number.parseInt(full, 16);
  if (Number.isNaN(value) || full.length !== 6) return `rgba(37, 99, 235, ${alpha})`;
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function mixWithWhite(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const value = Number.parseInt(clean, 16);
  if (Number.isNaN(value) || clean.length !== 6) return hex;
  const r = Math.round(((value >> 16) & 255) * (1 - amount) + 255 * amount);
  const g = Math.round(((value >> 8) & 255) * (1 - amount) + 255 * amount);
  const b = Math.round((value & 255) * (1 - amount) + 255 * amount);
  return `rgb(${r}, ${g}, ${b})`;
}
