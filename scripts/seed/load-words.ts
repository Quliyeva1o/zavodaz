// Yük seed-i üçün axtarıla bilən söz siyahıları (Azərbaycan hərfləri daxil). DB-siz, deterministik RNG ilə istifadə olunur.
// Zavod mətnlərində sözlər qeyri-bərabər seçilir (rnd² ilə): siyahının əvvəlindəkilər çox, sondakılar az rast gəlinir — real
// axtarışdakı kimi həm geniş ("çay", "bakı"), həm nadir (uydurma adlar) sözlər olur. Məhsul adları bərabər paylanır
// (hər sektor sözü ~2% məhsulda): 255 min məhsulda 2%-lik söz də "geniş" sayılır.

export const PLACES = [
  "Bakı", "Gəncə", "Sumqayıt", "Şəki", "Lənkəran", "Mingəçevir", "Şirvan", "Naxçıvan", "Quba", "Qəbələ", "Şamaxı", "Ağdaş",
  "Ağsu", "Göyçay", "Xaçmaz", "Zaqatala", "Balakən", "Qax", "İsmayıllı", "Ucar", "Bərdə", "Tovuz", "Şəmkir", "Masallı",
  "Astara", "Lerik", "Yardımlı", "Cəlilabad", "Salyan", "Neftçala", "Biləsuvar", "Saatlı", "Sabirabad", "Hacıqabul", "Kürdəmir", "Ağstafa",
  "Gədəbəy", "Daşkəsən", "Goranboy", "Füzuli",
];

export const SECTORS = [
  "çay", "süd", "meyvə", "tərəvəz", "tekstil", "ipək", "pambıq", "şərab", "çörək", "konserv", "gön", "metal", "plastik", "kağız",
  "şüşə", "taxta", "mebel", "dəmir", "kimya", "tikinti", "qida", "içki", "şirniyyat", "yağ", "ət", "balıq", "fındıq", "nar",
  "zeytun", "bal", "çiçək", "dərman", "kabel", "boru", "gübrə", "taxıl", "un", "makaron", "pendir", "qənd",
  "xalça", "keramika", "kərpic", "sement", "alüminium", "polad", "elektrik", "avtomobil", "qablaşdırma", "əczaçılıq",
];

export const TYPE_WORDS = ["zavodu", "fabriki", "sexi", "emalatxanası", "kombinatı", "aqroparkı", "istehsalatı", "birliyi", "təsərrüfatı"];
export const BRANDS = ["Agro", "Trade", "Supply", "Eko", "Premium", "Qızıl", "Gümüş", "Yaşıl", "Mavi", "Şərq", "Qərb", "Mərkəz", "Nur", "Dəniz", "Dağ"];
const SYLLABLES = ["za", "ri", "mə", "şa", "ko", "lü", "ğa", "ve", "dü", "ça", "nı", "ör", "kə", "sa", "ti", "ba", "gö", "lən", "xa", "pi"];
const VERBS = ["istehsal edir", "emal edir", "ixrac edir", "satır", "təchiz edir"];
const MODIFIERS = ["yüksək keyfiyyətli", "təbii", "yerli", "ənənəvi", "orqanik", "sənaye", "ekoloji", "premium", "ixrac", "toplu"];
const PRODUCT_KINDS = ["qutu", "paket", "şüşə", "kisə", "çəllək", "rulon", "dəst", "ədəd", "ton", "litr"];

type Rnd = () => number;
const skewed = <T,>(rnd: Rnd, list: readonly T[]): T => list[Math.floor(rnd() * rnd() * list.length)];
const uniform = <T,>(rnd: Rnd, list: readonly T[]): T => list[Math.floor(rnd() * list.length)];
const cap = (s: string) => s.charAt(0).toLocaleUpperCase("az") + s.slice(1);

/** Uydurma ad (3 hecadan, ~8000 variant): 20 000 zavodda hər biri bir neçə dəfə rast gəlir — "nadir söz". */
export function coinedName(rnd: Rnd): string {
  return cap(uniform(rnd, SYLLABLES) + uniform(rnd, SYLLABLES) + uniform(rnd, SYLLABLES));
}

export function factoryName(rnd: Rnd): string {
  const r = rnd();
  const sector = skewed(rnd, SECTORS);
  const type = uniform(rnd, TYPE_WORDS);
  if (r < 0.4) return `${coinedName(rnd)} ${sector} ${type}`;
  if (r < 0.8) return `${skewed(rnd, PLACES)} ${sector} ${type}`;
  return `${uniform(rnd, BRANDS)} ${uniform(rnd, BRANDS)} ${cap(sector)}`;
}

export function factoryAbout(rnd: Rnd): string {
  const place = skewed(rnd, PLACES);
  const a = skewed(rnd, SECTORS);
  const b = skewed(rnd, SECTORS);
  return `Müəssisə ${place} bölgəsində yerləşir, ${a} və ${b} məhsulları ${uniform(rnd, VERBS)}. Müştərilərə ${uniform(rnd, MODIFIERS)} məhsul təklif olunur.`;
}

export function productName(rnd: Rnd, k: number): string {
  return `${cap(uniform(rnd, SECTORS))} ${uniform(rnd, MODIFIERS)} ${uniform(rnd, PRODUCT_KINDS)} ${k}`;
}

export function productDescription(rnd: Rnd): string {
  return `${cap(uniform(rnd, MODIFIERS))} ${uniform(rnd, SECTORS)} məhsulu. ${cap(uniform(rnd, PLACES))} istehsalı.`.repeat(1 + Math.floor(rnd() * 3));
}

const NEWS_VERBS = ["açıldı", "istehsala başladı", "genişləndi", "investisiya cəlb etdi", "yeni bazarlara çıxdı", "modernləşdirildi", "ixracını artırdı"];

/** Xəbər başlığı: bəzən uydurma ad (`coinedName`) daxil olur — axtarışda "nadir söz" testi üçün. */
export function newsTitle(rnd: Rnd): string {
  const sector = skewed(rnd, SECTORS);
  const place = skewed(rnd, PLACES);
  const verb = uniform(rnd, NEWS_VERBS);
  const r = rnd();
  if (r < 0.4) return `${cap(place)}da yeni ${sector} müəssisəsi ${verb}`;
  if (r < 0.8) return `${cap(coinedName(rnd))} şirkəti ${sector} istehsalını ${verb}`;
  return `${cap(sector)} sektorunda ${uniform(rnd, MODIFIERS)} inkişaf: ${cap(place)} nümunəsi`;
}

export function newsExcerpt(rnd: Rnd): string {
  const sector = skewed(rnd, SECTORS);
  const place = skewed(rnd, PLACES);
  return `${cap(place)} bölgəsində ${sector} sahəsində fəaliyyət göstərən müəssisə üçün mühüm addım atıldı.`;
}

export function newsBody(rnd: Rnd): string {
  const a = skewed(rnd, SECTORS);
  const b = skewed(rnd, SECTORS);
  const place = skewed(rnd, PLACES);
  return `${cap(place)} bölgəsində yerləşən müəssisə ${a} və ${b} istiqamətlərində fəaliyyətini davam etdirir. Yeni xəbərə əsasən, şirkət istehsal gücünü artırıb və işçi heyətini genişləndirib.\n\nMütəxəssislərin fikrincə, bu addım regionun iqtisadi inkişafına töhfə verəcək.`;
}
