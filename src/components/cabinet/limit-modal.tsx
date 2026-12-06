"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

/**
 * Tarif limiti modalı (Figma "Tarifnizi dəyişin" — yazım səhvi, burda "Tarifinizi dəyişin"), kabinetin
 * Məhsullar (563:17835) / Vakansiyalar (604:19412) siyahısı üzərində: list görünür qalır, overlay tündləşir.
 * Server limiti aşıldığını artıq müəyyənləşdirib (docs/12 R6); bu komponent yalnız göstərir, qərar vermir.
 */
export function LimitModal({
  title,
  text,
  ctaLabel,
  ctaHref,
  closeLabel,
}: {
  title: string;
  text: string;
  ctaLabel: string;
  ctaHref: string;
  closeLabel: string;
}) {
  const [open, setOpen] = useState(true);
  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title={title}
      closeLabel={closeLabel}
      actions={
        <ButtonLink href={ctaHref} size="lg" className="flex w-full">
          {ctaLabel}
        </ButtonLink>
      }
    >
      <p className="text-body-sm text-gray-700">{text}</p>
    </Modal>
  );
}
