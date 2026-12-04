"use client";

import { useActionState, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { requestResetCode, setNewPassword, verifyResetCode, type RequestCodeState, type SetPasswordState, type VerifyCodeState } from "@/features/auth/reset-actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { AuthShell } from "./auth-shell";

type Step = "email" | "code" | "password";
const title = "text-h3 text-brand-950";

/**
 * Figma "Şifrəni yenilə" (email) 417:13390 → "Kodu daxil edin" 417:13453 → "Şifrəni yenilə" (yeni
 * şifrə) 417:13518. The Figma copy for the first screen says a reset "link" is sent; the spec
 * (§9.1 bənd 4) and the very next screen are code-based, so that text is corrected here to "kod".
 */
export function ForgotPasswordWizard({ lang, t }: { lang: Locale; t: Dictionary["auth"] }) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const r = t.reset;
  const homeHref = href("home", lang);

  const [emailState, emailAction, emailPending] = useActionState<RequestCodeState, FormData>(requestResetCode, undefined);
  const [codeState, codeAction, codePending] = useActionState<VerifyCodeState, FormData>(verifyResetCode, undefined);
  const [resendState, resendAction] = useActionState<RequestCodeState, FormData>(requestResetCode, undefined);
  const [passwordState, passwordAction, passwordPending] = useActionState<SetPasswordState, FormData>(setNewPassword, undefined);

  // "Adjusting state when a prop changes" (react.dev) done in the render body, not an effect: each
  // action result is handled once, the moment it is new — so going back a step with the `onClick`
  // back button (which only changes `step`) never snaps forward again on its own.
  const [handledEmailState, setHandledEmailState] = useState(emailState);
  if (emailState !== handledEmailState) {
    setHandledEmailState(emailState);
    if (emailState?.ok) {
      setEmail(emailState.email ?? "");
      setStep("code");
    }
  }
  const [handledCodeState, setHandledCodeState] = useState(codeState);
  if (codeState !== handledCodeState) {
    setHandledCodeState(codeState);
    if (codeState?.ok) {
      setCode(codeState.code ?? "");
      setStep("password");
    }
  }

  if (step === "email") {
    return (
      <AuthShell figma="forgot-email" back={{ href: homeHref, label: t.back }} tagline={r.emailTitle} footer={null}>
        <form action={emailAction} noValidate className="flex flex-col gap-8">
          <input type="hidden" name="lang" value={lang} />
          <h1 className={title}>{r.emailTitle}</h1>
          <p className="text-body-md text-gray-700">{r.emailText}</p>
          <Field name="email" type="email" label={r.email} placeholder={r.emailPlaceholder} required autoComplete="email" defaultValue={email} error={emailState?.error && r.errors[emailState.error]} />
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={emailPending}>
            {r.confirm}
          </Button>
        </form>
      </AuthShell>
    );
  }

  if (step === "code") {
    return (
      <AuthShell figma="forgot-code" back={{ onClick: () => setStep("email"), label: t.back }} tagline={r.emailTitle} footer={null}>
        <form action={codeAction} noValidate className="flex flex-col gap-8">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="email" value={email} />
          <h1 className={title}>{r.codeTitle}</h1>
          <p className="text-body-md text-gray-700">{r.codeText}</p>
          <Field name="code" label={r.code} inputMode="numeric" maxLength={4} required autoComplete="one-time-code" error={codeState?.error && r.errors[codeState.error]} />
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={codePending}>
            {r.confirm}
          </Button>
          <button type="submit" formAction={resendAction} className="w-fit text-body-sm text-brand-700">
            {resendState?.ok ? r.resendSent : r.resend}
          </button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell figma="forgot-new-password" back={{ onClick: () => setStep("code"), label: t.back }} tagline={r.emailTitle} footer={null}>
      <form action={passwordAction} noValidate className="flex flex-col gap-8">
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="code" value={code} />
        <h1 className={title}>{r.newPasswordTitle}</h1>
        <p className="text-body-md text-gray-700">{r.newPasswordText}</p>
        <Field name="password" type="password" label={r.newPassword} placeholder={r.newPasswordPlaceholder} required autoComplete="new-password" error={passwordState?.error && r.errors[passwordState.error]} />
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={passwordPending}>
          {r.save}
        </Button>
      </form>
    </AuthShell>
  );
}
