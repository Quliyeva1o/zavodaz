"use client";

import { useActionState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { changePassword, type PasswordState } from "@/features/cabinet/actions";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

const ERROR_MESSAGE: Record<NonNullable<PasswordState>["error"] & string, (t: Dictionary["cabinet"]["settings"]["password"]) => string> = {
  current: (t) => t.errors.current,
  tooShort: (t) => t.errors.tooShort,
  mismatch: (t) => t.errors.mismatch,
};

/** Figma "Tənzimləmələr/Şifrə" (1149:52457) — current password known, unlike the forgot-password flow at `/sifre-berpa`. */
export function SettingsPasswordTab({ lang, t }: { lang: Locale; t: Dictionary["cabinet"]["settings"]["password"] }) {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePassword, undefined);
  const forgotHref = href("reset", lang);

  return (
    <form action={action} noValidate className="flex max-w-md flex-col gap-5" key={state?.ok ? "done" : "form"}>
      <input type="hidden" name="lang" value={lang} />
      <Field name="current" label={t.current} type="password" required defaultValue="" error={state?.error === "current" ? ERROR_MESSAGE.current(t) : undefined} />
      <a href={forgotHref} className="self-start text-body-sm text-brand-700 underline">
        {t.forgot}
      </a>
      <Field name="next" label={t.next} type="password" required defaultValue="" error={state?.error === "tooShort" ? ERROR_MESSAGE.tooShort(t) : undefined} />
      <a href={forgotHref} className="self-start text-body-sm text-brand-700 underline">
        {t.forgot}
      </a>
      <Field name="repeat" label={t.repeat} type="password" required defaultValue="" error={state?.error === "mismatch" ? ERROR_MESSAGE.mismatch(t) : undefined} />
      <a href={forgotHref} className="self-start text-body-sm text-brand-700 underline">
        {t.forgot}
      </a>
      <div className="flex items-center gap-4">
        <Button type="submit" size="lg" disabled={pending}>
          {t.save}
        </Button>
        {state?.ok && !pending && (
          <p role="status" className="text-body-sm text-green-600">
            {t.saved}
          </p>
        )}
      </div>
    </form>
  );
}
