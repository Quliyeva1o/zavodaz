import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import type { NewsCardData } from "@/features/news/queries";
import { NewsCard } from "./news-card";

/** Figma 178:2547 (desktop, 420 wide, 3 cards stacked) / 704:20420 (mobile): "Oxşar xəbərlər" — the 3 latest other articles. */
export function RelatedNews({ lang, items }: { lang: Locale; items: NewsCardData[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="related-news-title" className="flex flex-col gap-[30px]">
      <h2 id="related-news-title" className="text-subtitle-1-medium text-brand-950">
        {dict(lang).news.similar}
      </h2>
      {items.map((item) => (
        <NewsCard key={item.id} data={item} lang={lang} />
      ))}
    </section>
  );
}
