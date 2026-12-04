"use client";

import { FACTORY_TYPES, type FactoryType } from "@/features/catalog/types";

/**
 * Figma 420:13592 "Frame 101": 2-column grid of the 6 types (Zavod, Fabrik, Sex, Emalatxana,
 * Kombinatlar, Aqroparklar — the local Figma copy showed only 3 on 2026-11-11, the live file now
 * has all 6, confirmed in-browser). Card: 276×132, r10, gray-50 fill, gray-200 stroke (selected:
 * brand-950, 2px). The home hero's type illustrations (`/home/type-{type}.svg`) are reused here —
 * Figma's own icon for this card is a plain placeholder frame, not a resolvable vector.
 */
export function FactoryTypePicker({
  label,
  options,
  value,
  onChange,
  error,
}: {
  label: string;
  options: Record<FactoryType, string>;
  value: FactoryType | "";
  onChange: (type: FactoryType) => void;
  error?: string;
}) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="text-subtitle-1-medium text-gray-700">{label}</legend>
      <div className="grid grid-cols-2 gap-3.5" role="radiogroup" aria-invalid={!!error || undefined}>
        {FACTORY_TYPES.map((type) => {
          const selected = value === type;
          return (
            <label
              key={type}
              className={`flex min-h-[132px] cursor-pointer flex-col justify-between rounded-[10px] border bg-gray-50 p-4 ${selected ? "border-2 border-brand-950" : "border-gray-200 hover:border-brand-300"}`}
            >
              <input type="radio" name="factoryType" value={type} checked={selected} onChange={() => onChange(type)} className="sr-only" />
              <span className={`text-subtitle-2-medium ${selected ? "text-brand-950" : "text-gray-700"}`}>{options[type]}</span>
              {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, same icons as the home hero */}
              <img src={`/home/type-${type}.svg`} width={46} height={50} alt="" aria-hidden className="h-[50px] w-auto self-end" />
            </label>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="text-body-sm text-red-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}
