"use client";

import { useActionState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { saveNewsletterPrefs, type NewsletterState } from "@/features/cabinet/actions";
import { NOTIFICATION_KEYS, type NotificationPrefs } from "@/features/cabinet/notification-keys";
import { Button } from "@/components/ui/button";

/** Figma "Tənzimləmələr/Xəbər bülleteni" (561:15955) — 7 opt-out checkboxes (R10); the actual sending is step 9. */
export function SettingsNewsletterTab({ lang, t, initial }: { lang: Locale; t: Dictionary["cabinet"]; initial: NotificationPrefs }) {
  const [state, action, pending] = useActionState<NewsletterState, FormData>(saveNewsletterPrefs, undefined);
  const n = t.settings.newsletter;

  return (
    <form action={action} className="flex max-w-xl flex-col gap-5">
      <input type="hidden" name="lang" value={lang} />
      <p className="text-body-md text-brand-950">{n.intro}</p>
      <div className="flex flex-col gap-3">
        {NOTIFICATION_KEYS.map((key) => (
          <label key={key} className="flex items-center gap-3 text-body-md text-gray-700">
            <input type="checkbox" name={key} defaultChecked={initial[key]} className="size-[18px] rounded-[3.54px] border border-gray-200 accent-brand-950" />
            {n.items[key]}
          </label>
        ))}
      </div>
      <div className="flex items-center gap-4">
        <Button type="submit" size="lg" disabled={pending}>
          {t.profile.save}
        </Button>
        {state?.ok && !pending && (
          <p role="status" className="text-body-sm text-green-600">
            {n.saved}
          </p>
        )}
      </div>
    </form>
  );
}
