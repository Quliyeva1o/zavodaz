import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/features/contact/submissions";
import { listRegistrations } from "@/features/admin/registrations";
import { TYPE_LABELS } from "../factories/labels";
import { RegistrationsTable } from "./registrations-table";

export default async function RegistrationsAdminPage() {
  await requireAdmin();
  const rows = await listRegistrations();
  const items = rows.map((r) => ({
    id: r.id,
    date: formatDateTime(r.createdAt),
    typeLabel: TYPE_LABELS[r.factoryType as keyof typeof TYPE_LABELS] ?? r.factoryType,
    factoryName: r.factoryName,
    applicant: r.applicant,
    email: r.email,
    phone: r.phone,
    userId: r.userId,
    username: r.username,
    userStatus: r.userStatus,
    factoryId: r.factoryId,
  }));
  return (
    <>
      <h1 className="mb-2 text-h4">Qeydiyyat müraciətləri</h1>
      <p className="mb-6 text-body-sm text-gray-500">
        Qeydiyyat dərhal, admin təsdiqi olmadan baş tutur — bu siyahı yalnız məlumat üçündür. Fake/səhv hesabı burdan dayandıra bilərsiniz.
      </p>
      <p className="mb-2 text-body-sm text-gray-500">Cəmi: {items.length}</p>
      <RegistrationsTable items={items} />
    </>
  );
}
