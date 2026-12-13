import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href, cabinetPath } from "@/i18n/routes";
import { requireFactory } from "@/lib/auth";
import { getMyFactory } from "@/features/cabinet/queries";
import { checkProductLimit } from "@/features/cabinet/limits";
import { getProductInquiries } from "@/features/cabinet/product-inquiries";
import { getProductForEdit, listProductGallery, listProductsAdmin } from "@/features/factory/admin-content-db";
import { CabinetShell } from "@/components/cabinet/shell";
import { ProductsList } from "@/components/cabinet/products-list";
import { ProductForm } from "@/components/cabinet/product-form";
import { ProductInquiriesTable } from "@/components/cabinet/product-inquiries-table";
import { LimitModal } from "@/components/cabinet/limit-modal";

const TABS = ["products", "inquiries"] as const;
type Tab = (typeof TABS)[number];

const PRODUCT_ID = /^[1-9]\d{0,15}$/;

/**
 * Kabinet "Məhsullar" (spec §9.3; Figma 561:17184 boş / 563:17634 1 məhsul / 1249:55200 müraciətlər):
 * `?tab=` ilə Məhsullar/Müraciətlər (settings tənzimləmələrindəki eyni naxış); `?form=yeni|redakte&id=`
 * ilə yeni/redaktə (Figma-da tam səhifə, amma spec §5-in URL cədvəlində ayrıca marşrut göstərilmədiyi
 * üçün eyni `/kabinet/mehsullar` yolunda sorğu parametri kimi — axtarış səhifəsinin `?q=` naxışı kimi).
 */
export default async function CabinetProductsPage({ params, searchParams }: PageProps<"/[lang]/cabinet/products">) {
  const lang = (await params).lang as Locale;
  const t = dict(lang);
  const sp = await searchParams;
  const tabParam = sp.tab;
  const tab: Tab = (TABS as readonly string[]).includes(String(tabParam)) ? (tabParam as Tab) : "products";

  const user = await requireFactory(lang);
  const found = await getMyFactory(user.id);
  if (!found) redirect(href("login", lang));
  const factoryId = found.factory.id;

  const tabHref = (t2: Tab) => (t2 === "products" ? cabinetPath("products", lang) : `${cabinetPath("products", lang)}?tab=${t2}`);
  const tabClass = (active: boolean) => `px-4 py-2.5 text-subtitle-2s ${active ? "border-b-2 border-brand-950 text-brand-950" : "text-gray-500 hover:text-brand-950"}`;
  const shell = (children: React.ReactNode) => (
    <CabinetShell lang={lang} t={t} current="products" crumb={t.cabinet.nav.products} name={found.factory.name} username={user.username} typeLabel={t.factoryType[found.factory.type]}>
      {children}
    </CabinetShell>
  );

  if (tab === "inquiries") {
    const page = Math.max(1, Number(sp.page) || 1);
    const result = await getProductInquiries(factoryId, page);
    return shell(
      <>
        <h1 className="text-h4 text-brand-950">{t.cabinet.nav.products}</h1>
        <nav aria-label={t.cabinet.nav.products} className="flex gap-2 border-b border-gray-200">
          {TABS.map((t2) => (
            <a key={t2} href={tabHref(t2)} className={tabClass(t2 === tab)}>
              {t2 === "products" ? t.cabinet.products.tabProducts : t.cabinet.products.tabInquiries}
            </a>
          ))}
        </nav>
        <ProductInquiriesTable lang={lang} factorySlug={found.factory.slug} currentPage={page} page={result} t={t.cabinet.products.inquiries} />
      </>,
    );
  }

  const formParam = String(sp.form ?? "");
  const idParam = String(sp.id ?? "");

  if (formParam === "yeni") {
    const limit = await checkProductLimit(factoryId);
    if (!limit.ok) {
      const items = await listProductsAdmin(factoryId);
      return shell(
        <>
          <h1 className="text-h4 text-brand-950">{t.cabinet.nav.products}</h1>
          <ProductsList lang={lang} items={items} t={t.cabinet} />
          <LimitModal
            title={t.cabinet.products.limitModalTitle}
            text={t.cabinet.products.limitModalText}
            ctaLabel={t.cabinet.products.limitModalCta}
            ctaHref={cabinetPath("tariffs", lang)}
            closeLabel={t.cabinet.products.close}
          />
        </>,
      );
    }
    return shell(
      <>
        <h1 className="text-h4 text-brand-950">{t.cabinet.products.new}</h1>
        <ProductForm lang={lang} productId={null} initial={{ name: "", description: "", status: "published" }} images={[]} t={t.cabinet} />
      </>,
    );
  }

  if (formParam === "redakte" && PRODUCT_ID.test(idParam)) {
    const productId = Number(idParam);
    const found2 = await getProductForEdit(factoryId, productId);
    if (!found2) redirect(cabinetPath("products", lang));
    const images = await listProductGallery(productId);
    return shell(
      <>
        <h1 className="text-h4 text-brand-950">{t.cabinet.products.edit}</h1>
        <ProductForm lang={lang} productId={productId} initial={{ name: found2.name, description: found2.description, status: found2.status }} images={images} saved={sp.saved === "1"} t={t.cabinet} />
      </>,
    );
  }

  const items = await listProductsAdmin(factoryId);
  return shell(
    <>
      <h1 className="text-h4 text-brand-950">{t.cabinet.nav.products}</h1>
      {sp.deleted === "1" && <p role="status" className="text-body-sm text-green-600">{t.cabinet.products.deleted}</p>}
      <nav aria-label={t.cabinet.nav.products} className="flex gap-2 border-b border-gray-200">
        {TABS.map((t2) => (
          <a key={t2} href={tabHref(t2)} className={tabClass(t2 === tab)}>
            {t2 === "products" ? t.cabinet.products.tabProducts : t.cabinet.products.tabInquiries}
          </a>
        ))}
      </nav>
      <ProductsList lang={lang} items={items} t={t.cabinet} />
    </>,
  );
}
