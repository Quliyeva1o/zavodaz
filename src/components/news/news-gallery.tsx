import { mediaSrc, mediaSrcSet } from "@/features/media/url";

/** Extra images an admin added to the article (0–3), shown as a simple row/grid after the body text. */
export function NewsGallery({ images }: { images: { id: string; variants: number[]; blur: string }[] }) {
  if (images.length === 0) return null;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {images.map((img) => (
        <div key={img.id} className="relative aspect-[4/3] overflow-hidden rounded-[10px] bg-photo-placeholder bg-cover" style={{ backgroundImage: `url("${img.blur}")` }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- own /media route with WebP variants and blur placeholder */}
          <img
            src={mediaSrc(img, 640)}
            srcSet={mediaSrcSet(img)}
            sizes="(min-width:640px) 410px, 100vw"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
        </div>
      ))}
    </div>
  );
}
