"use client";

import { useActionState, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { applyForRegistration, type RegistrationState } from "@/features/registration/actions";
import { REGISTRATION_FIELDS } from "@/features/registration/schema";
import type { FactoryType } from "@/features/catalog/types";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { AuthShell } from "./auth-shell";
import { FactoryTypePicker } from "./factory-type-picker";

type Props = { lang: Locale; t: Dictionary["auth"]; typeLabels: Record<FactoryType, string> };

const title = "text-h3 text-brand-950";
const footerLink = "flex items-center gap-1.5 text-body-md";

export function RegistrationWizard({ lang, t, typeLabels }: Props) {
  const [step, setStep] = useState<"type" | "details">("type");
  const [type, setType] = useState<FactoryType | "">("");
  const [state, action, pending] = useActionState<RegistrationState, FormData>(applyForRegistration, undefined);
  const r = t.register;
  const loginHref = href("login", lang);
  const homeHref = href("home", lang);

  const footer = (
    <p className={footerLink}>
      <span className="text-gray-700">{step === "type" ? r.step1.haveAccount : r.step2.haveAccount}</span>
      <a href={loginHref} className="text-brand-700">
        {step === "type" ? r.step1.login : r.step2.login}
      </a>
    </p>
  );

  if (state?.ok) {
    return (
      <AuthShell figma="register-done" back={{ href: homeHref, label: t.back }} tagline={r.step1.title} footer={null}>
        <h1 className={title}>{r.done.title}</h1>
        <p className="text-body-md text-gray-700">{r.done.text}</p>
        <div className="flex flex-col gap-1 rounded-[4px] bg-gray-50 p-4">
          <span className="text-body-sm font-medium text-brand-950">{r.done.sentTo}</span>
          <span className="text-body-md text-brand-700">{state.values?.email}</span>
        </div>
        <ButtonLink href={homeHref} size="lg" className="w-full">
          {r.done.home}
        </ButtonLink>
        <p className="text-body-sm text-gray-700">{r.done.noEmail}</p>
      </AuthShell>
    );
  }

  if (step === "type") {
    return (
      <AuthShell figma="register-step1" back={{ href: homeHref, label: t.back }} tagline={r.step1.title} footer={footer}>
        <h1 className={title}>{r.step1.title}</h1>
        <FactoryTypePicker label={r.step1.label} options={typeLabels} value={type} onChange={setType} />
        <Button type="button" variant="primary" size="lg" className="w-full" disabled={!type} onClick={() => type && setStep("details")}>
          {r.step1.continue}
        </Button>
      </AuthShell>
    );
  }

  const v = state?.values ?? {};
  const err = (k: string) => {
    const key = state?.errors?.[k] as keyof typeof r.errors | undefined;
    return key ? (r.errors[key] ?? r.errors.required) : undefined;
  };

  return (
    <AuthShell figma="register-step2" back={{ onClick: () => setStep("type"), label: t.back }} tagline={r.step1.title} footer={footer}>
      <form action={action} noValidate className="flex flex-col gap-8">
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="factoryType" value={type} />
        <h1 className={title}>{r.step2.title}</h1>
        <div className="flex flex-col gap-4">
          <Field name="factoryName" label={r.step2.factoryName} placeholder={r.step2.factoryNamePlaceholder} required maxLength={200} defaultValue={v.factoryName} error={err("factoryName")} />
          <div className="flex flex-col gap-4 sm:flex-row">
            <Field name="firstName" label={r.step2.firstName} placeholder={r.step2.firstNamePlaceholder} required autoComplete="given-name" maxLength={60} defaultValue={v.firstName} error={err("firstName")} />
            <Field name="lastName" label={r.step2.lastName} placeholder={r.step2.lastNamePlaceholder} required autoComplete="family-name" maxLength={60} defaultValue={v.lastName} error={err("lastName")} />
          </div>
          <Field name="email" type="email" label={r.step2.email} placeholder={r.step2.emailPlaceholder} required autoComplete="email" maxLength={200} defaultValue={v.email} error={err("email")} />
          <Field name="phone" type="tel" label={r.step2.phone} placeholder={r.step2.phonePlaceholder} required autoComplete="tel" maxLength={20} defaultValue={v.phone} error={err("phone")} />
        </div>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
          {r.step2.submit}
        </Button>
        {state?.formError && (
          <p role="alert" className="text-body-sm text-red-700">
            {r.errors[state.formError]}
          </p>
        )}
      </form>
    </AuthShell>
  );
}

// Re-exported for the e2e tests / anything that needs the raw field list without importing the server action module.
export { REGISTRATION_FIELDS };
