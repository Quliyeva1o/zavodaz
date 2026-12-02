"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteBanner } from "./actions";

const small = "h-9 min-w-9 rounded-[4px] px-2.5 text-body-sm hover:bg-gray-100 disabled:opacity-40";

export function DeleteBannerButton({ id, label }: { id: string; label: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <>
      <button type="button" onClick={() => setConfirming(true)} disabled={pending} className={`${small} text-red-700`}>
        Sil
      </button>
      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="banner-confirm" className="flex w-full max-w-md flex-col gap-4 rounded-[10px] bg-white p-6">
            <h2 id="banner-confirm" className="text-subtitle-2s-semibold">Banner silinsin?</h2>
            <p className="text-body-md text-gray-700">“{label}” yerindəki banner həmişəlik silinəcək. Geri qaytarmaq mümkün deyil.</p>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setConfirming(false)} className="h-10 rounded-[4px] px-4 text-body-md hover:bg-gray-100">
                Ləğv et
              </button>
              <button
                type="button"
                className="h-10 rounded-[4px] bg-red-700 px-4 text-body-md text-white"
                onClick={() => {
                  setConfirming(false);
                  startTransition(async () => {
                    await deleteBanner(id);
                    router.refresh();
                  });
                }}
              >
                Bəli, sil
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
