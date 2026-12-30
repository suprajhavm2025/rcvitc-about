/** Resizes ImageKit photos with the same `tr` parameters rcvitc.in uses. */
export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (!src.startsWith("https://ik.imagekit.io/")) return src;
  return `${src}?tr=w-${width}%2Cq-${quality ?? 75}`;
}
