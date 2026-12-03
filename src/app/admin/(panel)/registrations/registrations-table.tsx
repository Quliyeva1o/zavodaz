"use client";

import { useState, useTransition } from "react";
import { toggleUserStatus } from "./actions";

export type RegistrationItem = {
  id: string;
  date: string;
  typeLabel: string;
  factoryName: string;
  applicant: string;
  email: string;
  phone: string;
  userId: string | null;
  username: string | null;
  userStatus: "active" | "blocked" | null;
  factoryId: string | null;
};

const th = "px-4 py-3 text-left text-body-sm font-semibold";
const td = "px-4 py-3 text-body-sm align-top";

/** Informational list (R2: no approve/reject) + the one action admin still has — suspend/reactivate the account. */
export function RegistrationsTable({ items }: { items: RegistrationItem[] }) {
  const [statuses, setStatuses] = useState<Record<string, "active" | "blocked">>(
    Object.fromEntries(items.filter((i) => i.userId && i.userStatus).map((i) => [i.userId!, i.userStatus!])),
  );
  const [, startTransition] = useTransition();

  const toggle = (userId: string) => {
    const next = statuses[userId] === "blocked" ? "active" : "blocked";
    setStatuses((p) => ({ ...p, [userId]: next }));
    startTransition(() => void toggleUserStatus(userId, next));
  };

  if (items.length === 0) return <p className="text-body-md text-gray-500">Qeydiyyat müraciəti yoxdur.</p>;

  return (
    <div className="overflow-x-auto rounded-[10px] bg-white">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-gray-200">
            <th className={th}>Tarix</th>
            <th className={th}>Tip</th>
            <th className={th}>Zavodun adı</th>
            <th className={th}>Müraciət edən</th>
            <th className={th}>Əlaqə</th>
            <th className={th}>İstifadəçi adı</th>
            <th className={th}>Hesab</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => {
            const status = i.userId ? statuses[i.userId] : null;
            const blocked = status === "blocked";
            return (
              <tr key={i.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className={td}>{i.date}</td>
                <td className={td}>{i.typeLabel}</td>
                <td className={td}>
                  {i.factoryId ? (
                    <a href={`/admin/factories/${i.factoryId}`} className="underline">
                      {i.factoryName}
                    </a>
                  ) : (
                    i.factoryName
                  )}
                </td>
                <td className={td}>{i.applicant}</td>
                <td className={td}>
                  <div className="flex flex-col">
                    <span>{i.email}</span>
                    <span className="text-gray-500">{i.phone}</span>
                  </div>
                </td>
                <td className={td}>{i.username ?? "—"}</td>
                <td className={td}>
                  {i.userId ? (
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-caption ${blocked ? "bg-red-50 text-red-700" : "bg-gray-100 text-gray-700"}`}>
                        {blocked ? "Dayandırılıb" : "Aktiv"}
                      </span>
                      <button type="button" onClick={() => toggle(i.userId!)} className="h-9 rounded-[4px] border border-gray-200 px-3 text-caption hover:bg-gray-100">
                        {blocked ? "Aktivləşdir" : "Dayandır"}
                      </button>
                    </div>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
