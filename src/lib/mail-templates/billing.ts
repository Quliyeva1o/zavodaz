import type { Locale } from "@/i18n/config";

const T: Record<
  Locale,
  {
    activatedSubject: string;
    activatedBody: (planName: string, until: string) => string;
    cancelledSubject: string;
    cancelledBody: (planName: string, note: string) => string;
    expiringSubject: (days: number) => string;
    expiringBody: (planName: string, until: string) => string;
    expiredSubject: string;
    expiredBody: (planName: string) => string;
  }
> = {
  az: {
    activatedSubject: "Zavod.az — tarifiniz aktivləşdi",
    activatedBody: (planName, until) => `${planName} tarifi hesabınızda aktivləşdirildi.\n\nBitmə tarixi: ${until}\n\nKabinetdə baxın: Tariflər bölməsi.`,
    cancelledSubject: "Zavod.az — ödənişiniz ləğv edildi",
    cancelledBody: (planName, note) =>
      `${planName} tarifinə ödənişiniz ləğv edildi, hesabınız Standart tarifə qaytarıldı.${note ? `\n\nSəbəb: ${note}` : ""}\n\nSualınız varsa, bizimlə əlaqə saxlayın.`,
    expiringSubject: (days) => `Zavod.az — tarifinizin bitməsinə ${days} gün qalıb`,
    expiringBody: (planName, until) => `${planName} tarifinizin bitmə tarixi: ${until}.\n\nYenidən qoşulmaq üçün kabinetdə Tariflər bölməsinə keçin.`,
    expiredSubject: "Zavod.az — tarifiniz bitdi",
    expiredBody: (planName) =>
      `${planName} tarifinizin müddəti bitdi, hesabınız Standart tarifə keçdi.\n\nLimitdən artıq məhsul/vakansiyalarınız silinməyib, yalnız gizlədilib — yenidən ödəyəndə avtomatik geri qayıdacaq.`,
  },
  en: {
    activatedSubject: "Zavod.az — your plan is active",
    activatedBody: (planName, until) => `The ${planName} plan is now active on your account.\n\nValid until: ${until}\n\nSee the Tariffs section of your account.`,
    cancelledSubject: "Zavod.az — your payment was cancelled",
    cancelledBody: (planName, note) =>
      `Your payment for the ${planName} plan was cancelled and your account moved back to the Standard plan.${note ? `\n\nReason: ${note}` : ""}\n\nContact us with any questions.`,
    expiringSubject: (days) => `Zavod.az — your plan ends in ${days} day(s)`,
    expiringBody: (planName, until) => `Your ${planName} plan ends on ${until}.\n\nRenew from the Tariffs section of your account.`,
    expiredSubject: "Zavod.az — your plan has ended",
    expiredBody: (planName) =>
      `Your ${planName} plan has ended; your account moved to the Standard plan.\n\nListings over the new limit were not deleted, only hidden — they return automatically once you pay again.`,
  },
  ru: {
    activatedSubject: "Zavod.az — ваш тариф активирован",
    activatedBody: (planName, until) => `Тариф «${planName}» активирован на вашем аккаунте.\n\nДействует до: ${until}\n\nСмотрите раздел «Тарифы» в кабинете.`,
    cancelledSubject: "Zavod.az — платёж отменён",
    cancelledBody: (planName, note) =>
      `Ваш платёж за тариф «${planName}» отменён, аккаунт возвращён на тариф «Стандарт».${note ? `\n\nПричина: ${note}` : ""}\n\nПо вопросам свяжитесь с нами.`,
    expiringSubject: (days) => `Zavod.az — тариф заканчивается через ${days} дн.`,
    expiringBody: (planName, until) => `Ваш тариф «${planName}» действует до ${until}.\n\nПродлите его в разделе «Тарифы» в кабинете.`,
    expiredSubject: "Zavod.az — срок тарифа истёк",
    expiredBody: (planName) =>
      `Срок тарифа «${planName}» истёк, аккаунт переведён на тариф «Стандарт».\n\nОбъявления сверх нового лимита не удалены, а только скрыты — они вернутся автоматически после следующей оплаты.`,
  },
};

export function tariffActivatedEmail(lang: Locale, planName: string, until: string) {
  const t = T[lang];
  return { subject: t.activatedSubject, text: t.activatedBody(planName, until) };
}

export function tariffCancelledEmail(lang: Locale, planName: string, note: string) {
  const t = T[lang];
  return { subject: t.cancelledSubject, text: t.cancelledBody(planName, note) };
}

export function tariffExpiringEmail(lang: Locale, days: number, planName: string, until: string) {
  const t = T[lang];
  return { subject: t.expiringSubject(days), text: t.expiringBody(planName, until) };
}

export function tariffExpiredEmail(lang: Locale, planName: string) {
  const t = T[lang];
  return { subject: t.expiredSubject, text: t.expiredBody(planName) };
}

/** Informational only (docs/13 R8) — admin always reads AZ, like registrationAdminNotice. */
export function tariffActivatedAdminNotice(d: { factoryName: string; planName: string; period: string; amountQ: number; reference: string }) {
  return {
    subject: `Zavod.az — tarif özüaktivləşdi: ${d.factoryName}`,
    text: [
      `Zavod: ${d.factoryName}`,
      `Tarif: ${d.planName} (${d.period === "year" ? "illik" : "aylıq"})`,
      `Məbləğ: ${(d.amountQ / 100).toFixed(2)} ₼`,
      `Referans: ${d.reference}`,
      "",
      "Zavod bank köçürməsini öz bəyan edib, tarif dərhal aktivləşdi (admin təsdiqi yoxdur). Bank hesabınızda bu məbləği tapmasanız, admin paneldən (Ödənişlər) ləğv edə bilərsiniz.",
    ].join("\n"),
  };
}
