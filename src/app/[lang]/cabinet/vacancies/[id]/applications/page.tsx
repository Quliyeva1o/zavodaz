import type { Locale } from "@/i18n/config";
import { ApplicationsView } from "@/components/cabinet/applications-view";

/** `/kabinet/vakansiyalar/{id}/muracietler` — one vacancy (dropdown seçimi), spec §5's literal URL. */
export default async function VacancyApplicationsOnePage({ params, searchParams }: PageProps<"/[lang]/cabinet/vacancies/[id]/applications">) {
  const { lang, id } = (await params) as { lang: Locale; id: string };
  const sp = await searchParams;
  return <ApplicationsView lang={lang} vacancyId={id} page={sp.page} />;
}
