import { pick, type Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { getPage } from "@/features/pages/queries";
import { getContactSettings } from "@/features/contact/queries";
import { ContactInfo } from "./contact-info";
import { ContactForm } from "./contact-form";

/**
 * Figma 153:4374 (desktop): left column 617 (title + intro, gap 16, contact list, WhatsApp), right column 605
 * (form) aligned to the bottom, columns spread over 1320. Mobile 692:19212: title, intro, form, contact list.
 * The contact page (h1) and the home page (h2, Figma 560:15614 / 682:18924) lay out the same block; `as` is the title's level.
 */
export async function ContactSection({ lang, as: Title = "h1", titleId }: { lang: Locale; as?: "h1" | "h2"; titleId?: string }) {
  const [page, settings] = await Promise.all([getPage("contact"), getContactSettings()]);
  const title = pick(page.title, lang);
  const intro = pick(page.intro, lang);
  const topics = settings.topics.map((tp) => ({ value: tp.id, label: pick(tp.label, lang) }));
  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,617px)_minmax(0,605px)] lg:justify-between lg:gap-x-8">
      <div className="flex flex-col gap-4 lg:col-start-1 lg:row-start-1">
        <Title id={titleId} className="min-h-[30px] text-mob-h2 text-brand-950 lg:min-h-0 lg:text-h2">
          {title}
        </Title>
        {intro && <p className="text-body-md text-gray-700">{intro}</p>}
      </div>
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-end">
        <ContactForm lang={lang} topics={topics} t={dict(lang).contact} homeHref={href("home", lang)} />
      </div>
      <div className="mt-4 lg:col-start-1 lg:row-start-2 lg:mt-0">
        <ContactInfo lang={lang} />
      </div>
    </div>
  );
}
