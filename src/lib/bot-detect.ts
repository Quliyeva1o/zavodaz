// Spec §6.4: "Botlar (User-Agent) sayılmır" — statistics only. A deliberately loose, fast regex (no
// external list/service): false negatives (an unusual bot slipping through) just slightly inflate a
// view count, which is the acceptable failure mode for approximate analytics; this is never used for
// anything security-sensitive.
const BOT_UA = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegrambot|pingdom|uptimerobot|headlesschrome|phantomjs|curl|wget|python-requests|go-http-client|node-fetch/i;

export function isBotUserAgent(ua: string | null): boolean {
  if (!ua) return true; // no UA at all is itself a strong bot/script signal
  return BOT_UA.test(ua);
}
