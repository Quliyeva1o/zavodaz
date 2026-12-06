import type { Locale } from "@/i18n/config";
import { ApplicationsView } from "@/components/cabinet/applications-view";

/** `/kabinet/vakansiyalar/muracietler` — "Bütün vakansiyalar" (dropdown default), spec §5. */
export default async function VacancyApplicationsAllPage({ params, searchParams }: PageProps<"/[lang]/cabinet/vacancies/applications">) {
  const lang = (await params).lang as Locale;
  const sp = await searchParams;
  return <ApplicationsView lang={lang} vacancyId={null} page={sp.page} />;
}
