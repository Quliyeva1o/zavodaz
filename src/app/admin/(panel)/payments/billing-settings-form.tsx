"use client";

import { useActionState } from "react";
import { saveBillingSettings, type BillingSaveState } from "./actions";
import type { BillingRaw } from "@/features/billing/admin";

const input = "h-10 w-full rounded-[4px] border border-gray-200 bg-white px-3 text-body-md focus:border-brand-700 focus:outline-none";
const textarea = "w-full rounded-[4px] border border-gray-200 bg-white px-3 py-2 text-body-md focus:border-brand-700 focus:outline-none";

function Field({ label, name, value, error }: { label: string; name: string; value: string; error?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-body-sm">
      {label}
      <input name={name} defaultValue={value} aria-invalid={!!error} className={input} />
      {error && <span className="text-caption text-red-700">{error}</span>}
    </label>
  );
}

export function BillingSettingsForm({ initial }: { initial: BillingRaw }) {
  const [state, action, pending] = useActionState<BillingSaveState, FormData>(saveBillingSettings, undefined);
  const v = state?.values ?? initial;
  const e = state?.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4 rounded-[10px] bg-white p-6">
      <h2 className="text-subtitle-2s-semibold">Bank köçürməsi detalları</h2>
      <p className="text-body-sm text-gray-500">
        Zavod &quot;Tarifə qoşul&quot; deyəndə bu məlumatlar göstərilir (docs/13 R3/R4) — kart forması yoxdur, zavod bu hesaba köçürmə edir.
      </p>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Bank adı" name="bankName" value={v.bankName} error={e.bankName} />
        <Field label="Hesab sahibinin adı" name="accountHolder" value={v.accountHolder} error={e.accountHolder} />
      </div>
      <Field label="IBAN" name="iban" value={v.iban} error={e.iban} />
      <label className="flex flex-col gap-1.5 text-body-sm">
        Əlavə qeyd (könüllü, zavoda göstərilir)
        <textarea name="note" defaultValue={v.note} rows={3} aria-invalid={!!e.note} className={textarea} />
        {e.note && <span className="text-caption text-red-700">{e.note}</span>}
      </label>
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className="h-10 rounded-[4px] bg-brand-950 px-6 text-body-md text-white disabled:opacity-60">
          Yadda saxla
        </button>
        {state?.ok && <p role="status" className="text-body-sm text-green-600">Yadda saxlanıldı</p>}
        {state?.errors && <p role="alert" className="text-body-sm text-red-700">Xətaları düzəldin</p>}
      </div>
    </form>
  );
}
