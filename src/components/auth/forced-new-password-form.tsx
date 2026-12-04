"use client";

import { useActionState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { setForcedNewPassword, type ForcedPasswordState } from "@/features/auth/reset-actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { AuthShell } from "./auth-shell";

/** Figma "Yeni şifrə təyin edin" 436:11315 — the forced first-login password change (spec §9.1 bənd 3), no code. */
export function ForcedNewPasswordForm({ lang, t }: { lang: Locale; t: Dictionary["auth"] }) {
  const [state, action, pending] = useActionState<ForcedPasswordState, FormData>(setForcedNewPassword, undefined);
  const r = t.reset;
  return (
    <AuthShell figma="forced-new-password" back={{ href: href("home", lang), label: t.back }} tagline={r.forcedTitle} footer={null}>
      <form action={action} noValidate className="flex flex-col gap-8">
        <input type="hidden" name="lang" value={lang} />
        <h1 className="text-h3 text-brand-950">{r.forcedTitle}</h1>
        <p className="text-body-md text-gray-700">{r.forcedText}</p>
        <Field name="password" type="password" label={r.newPassword} placeholder={r.newPasswordPlaceholder} required autoComplete="new-password" error={state?.error && r.errors[state.error]} />
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
          {r.saveAndLogin}
        </Button>
      </form>
    </AuthShell>
  );
}
