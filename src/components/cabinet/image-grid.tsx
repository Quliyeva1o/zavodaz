"use client";

import type { Dictionary } from "@/i18n/dictionaries";
import { mediaSrc, type MediaRef } from "@/features/media/url";

const small = "h-8 rounded-[4px] border border-gray-200 px-3 text-body-sm hover:bg-gray-100 disabled:opacity-40";

function Hidden({ fields }: { fields: Record<string, string> }) {
  return (
    <>
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
    </>
  );
}

/**
 * Factory gallery grid (Figma "Şəkillər" — anket + Şəxsi kabinet dashboard share the same `factory_images`
 * table). Visual language follows the public certificate grid (200×200, r10, gray-50): move/delete use
 * plain text buttons (same accessible pattern as the admin panel) — no dedicated icon has been exported
 * from Figma for this yet (see docs/11-addim-7-kabinet-plan.md, Tapşırıq 5).
 */
export function ImageGrid({
  items,
  max,
  onMove,
  onDelete,
  hint,
  t,
}: {
  items: MediaRef[];
  max: number;
  onMove: (form: FormData) => Promise<void>;
  onDelete: (form: FormData) => Promise<void>;
  hint: string;
  t: Dictionary["cabinet"]["gallery"];
}) {
  const photoLabel = (n: number) => t.photo.replace("{n}", String(n));
  return (
    <div className="flex flex-col gap-3">
      <p className="text-caption text-gray-500">{hint}</p>
      {items.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {items.map((m, i) => (
            <li key={m.id} className="flex flex-col gap-2 rounded-[10px] bg-gray-50 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- own /media route, already resized variant */}
              <img src={mediaSrc(m, 320)} alt={photoLabel(i + 1)} className="aspect-square w-full rounded-[4px] object-cover" />
              <div className="flex gap-1.5">
                {(
                  [
                    ["up", t.moveUp, i === 0],
                    ["down", t.moveDown, i === items.length - 1],
                  ] as const
                ).map(([dir, label, disabled]) => (
                  <form key={dir} action={onMove}>
                    <Hidden fields={{ mediaId: m.id, dir }} />
                    <button type="submit" disabled={disabled} aria-label={`${photoLabel(i + 1)}: ${label.toLowerCase()}`} className={small}>
                      {label}
                    </button>
                  </form>
                ))}
                <form action={onDelete}>
                  <Hidden fields={{ mediaId: m.id }} />
                  <button type="submit" aria-label={`${photoLabel(i + 1)}: ${t.delete.toLowerCase()}`} className={`${small} text-red-700`}>
                    {t.delete}
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
      {items.length >= max && <p className="text-caption text-gray-500">{t.maxReached.replace("{max}", String(max))}</p>}
    </div>
  );
}
