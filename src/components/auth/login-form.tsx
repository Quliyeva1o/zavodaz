"use client";

import { useActionState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { factoryLogin, type LoginState } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { AuthShell } from "./auth-shell";

/** Figma "Daxil ol" 414:13372 and "İlk dəfə daxil ol" 434:11251 — the same form, only the link below differs. */
export function LoginForm({ lang, t }: { lang: Locale; t: Dictionary["auth"] }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(factoryLogin, undefined);
  const l = t.login;
  const homeHref = href("home", lang);

  return (
    <AuthShell
      figma="login"
      back={{ href: homeHref, label: t.back }}
      tagline={l.title}
      footer={
        <p className="flex items-center gap-1.5 text-body-md">
          <span className="text-gray-700">{l.noAccount}</span>
          <a href={href("register", lang)} className="text-brand-700">
            {l.register}
          </a>
        </p>
      }
    >
      <form action={action} noValidate className="flex flex-col gap-8">
        <input type="hidden" name="lang" value={lang} />
        <h1 className="text-h3 text-brand-950">{l.title}</h1>
        <div className="flex flex-col gap-4">
          <Field name="username" label={l.username} placeholder={l.usernamePlaceholder} required autoComplete="username" />
          <div className="flex flex-col gap-1.5">
            <Field name="password" type="password" label={l.password} placeholder={l.passwordPlaceholder} required autoComplete="current-password" />
            <a href={href("reset", lang)} className="w-fit text-body-sm text-brand-700">
              {l.forgot}
            </a>
          </div>
        </div>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
          {l.submit}
        </Button>
        {state?.error && (
          <p role="alert" className="text-body-sm text-red-700">
            {l.errors[state.error]}
          </p>
        )}
      </form>
    </AuthShell>
  );
}
