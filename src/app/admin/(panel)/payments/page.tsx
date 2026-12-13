import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/features/contact/submissions";
import { getBillingSettings } from "@/features/billing/queries";
import { listPayments } from "@/features/billing/admin-queries";
import { rawFromSettings } from "@/features/billing/admin";
import { BillingSettingsForm } from "./billing-settings-form";
import { PaymentsTable } from "./payments-table";

export default async function PaymentsAdminPage() {
  await requireAdmin();
  const [settings, items] = await Promise.all([getBillingSettings(), listPayments()]);
  return (
    <>
      <h1 className="mb-6 text-h4">Ödənişlər</h1>
      <div className="mb-8 max-w-2xl">
        <BillingSettingsForm initial={rawFromSettings(settings)} />
      </div>
      <PaymentsTable items={items.map((i) => ({ ...i, createdAt: formatDateTime(i.createdAt) }))} />
    </>
  );
}
