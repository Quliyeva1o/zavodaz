"use client";

import { useState, useTransition } from "react";
import { cancelPaymentAction } from "./actions";
import type { PaymentItem } from "@/features/billing/admin-queries";

const th = "px-4 py-3 text-left text-body-sm font-semibold";
const td = "px-4 py-3 text-body-sm align-top";

const formatAmount = (q: number) => `${(q / 100).toFixed(2)} ₼`;

/** `createdAt` arrives pre-formatted (page.tsx's `formatDateTime`) — a client component must not format
 * a locale-aware date itself: Node's and the browser's ICU data for "az" can disagree, which is exactly
 * the hydration mismatch the admin panel's shared helper (registrations-table's pattern) avoids. */
export type PaymentRow = Omit<PaymentItem, "createdAt"> & { createdAt: string };

function Row({ item }: { item: PaymentRow }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const confirm = () => {
    startTransition(async () => {
      const result = await cancelPaymentAction(item.id, note);
      if (!result.ok) setError(result.error === "notCurrent" ? "Zavod artıq başqa tarifdədir, ləğv edilə bilmədi" : "Xəta baş verdi");
      else setOpen(false);
    });
  };

  return (
    <tr className="border-b border-gray-100 align-top hover:bg-gray-50">
      <td className={td}>{item.createdAt}</td>
      <td className={td}>
        <a href={`/admin/factories/${item.factoryId}`} className="underline">
          {item.factoryName}
        </a>
      </td>
      <td className={td}>
        {item.planName} ({item.period === "year" ? "illik" : "aylıq"})
      </td>
      <td className={td}>{formatAmount(item.amountQ)}</td>
      <td className={td}>{item.reference}</td>
      <td className={td}>
        <span className={`rounded-full px-2 py-0.5 text-caption ${item.status === "cancelled" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
          {item.status === "cancelled" ? "Ləğv edilib" : "Aktiv"}
        </span>
        {item.note && <p className="mt-1 text-caption text-gray-500">{item.note}</p>}
      </td>
      <td className={td}>
        {item.status === "approved" &&
          (open ? (
            <div className="flex flex-col gap-2">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Səbəb (bank hesabında bu köçürmə tapılmadı və s.)"
                rows={2}
                className="w-56 rounded-[4px] border border-gray-200 px-2 py-1 text-caption focus:border-brand-700 focus:outline-none"
              />
              <div className="flex gap-2">
                <button type="button" onClick={confirm} disabled={pending} className="h-8 rounded-[4px] bg-red-700 px-3 text-caption text-white disabled:opacity-60">
                  Təsdiqlə
                </button>
                <button type="button" onClick={() => setOpen(false)} className="h-8 rounded-[4px] border border-gray-200 px-3 text-caption">
                  İmtina
                </button>
              </div>
              {error && <span className="text-caption text-red-700">{error}</span>}
            </div>
          ) : (
            <button type="button" onClick={() => setOpen(true)} className="h-9 rounded-[4px] border border-gray-200 px-3 text-caption hover:bg-gray-100">
              Ləğv et
            </button>
          ))}
      </td>
    </tr>
  );
}

export function PaymentsTable({ items }: { items: PaymentRow[] }) {
  if (items.length === 0) return <p className="text-body-md text-gray-500">Hələ ödəniş yoxdur.</p>;
  return (
    <div className="overflow-x-auto rounded-[10px] bg-white">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-gray-200">
            <th className={th}>Tarix</th>
            <th className={th}>Zavod</th>
            <th className={th}>Tarif</th>
            <th className={th}>Məbləğ</th>
            <th className={th}>Referans</th>
            <th className={th}>Status</th>
            <th className={th}></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <Row key={item.id} item={item} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
