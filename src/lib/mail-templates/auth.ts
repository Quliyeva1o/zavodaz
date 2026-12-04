import type { Locale } from "@/i18n/config";
import { href } from "@/i18n/routes";
import { siteUrl } from "@/lib/env";

const T: Record<Locale, { credentialsSubject: string; credentialsBody: (username: string, password: string, loginUrl: string) => string; codeSubject: string; codeBody: (code: string) => string }> = {
  az: {
    credentialsSubject: "Zavod.az — hesabınız yaradıldı",
    credentialsBody: (username, password, loginUrl) =>
      `Müraciətiniz qeydə alındı və hesabınız yaradıldı.\n\nİstifadəçi adı: ${username}\nMüvəqqəti şifrə: ${password}\n\nDaxil olun: ${loginUrl}\nİlk girişdə şifrənizi dəyişməyiniz xahiş olunur.`,
    codeSubject: "Zavod.az — şifrə bərpa kodu",
    codeBody: (code) => `Şifrənizi bərpa etmək üçün kod: ${code}\n\nKod 10 dəqiqə etibarlıdır. Bu müraciəti siz etməmisinizsə, bu e-poçtu nəzərə almayın.`,
  },
  en: {
    credentialsSubject: "Zavod.az — your account is ready",
    credentialsBody: (username, password, loginUrl) =>
      `Your application was received and your account was created.\n\nUsername: ${username}\nTemporary password: ${password}\n\nSign in: ${loginUrl}\nYou will be asked to set a new password the first time you sign in.`,
    codeSubject: "Zavod.az — password reset code",
    codeBody: (code) => `Your password reset code: ${code}\n\nValid for 10 minutes. If you did not request this, ignore this email.`,
  },
  ru: {
    credentialsSubject: "Zavod.az — ваш аккаунт создан",
    credentialsBody: (username, password, loginUrl) =>
      `Ваша заявка получена, аккаунт создан.\n\nИмя пользователя: ${username}\nВременный пароль: ${password}\n\nВойти: ${loginUrl}\nПри первом входе нужно будет задать новый пароль.`,
    codeSubject: "Zavod.az — код восстановления пароля",
    codeBody: (code) => `Код восстановления пароля: ${code}\n\nДействителен 10 минут. Если вы не делали этот запрос, проигнорируйте письмо.`,
  },
};

/** Sent once, right after a registration is submitted (step 6, R2 — no admin approval gate). */
export function credentialsEmail(lang: Locale, username: string, password: string) {
  const t = T[lang];
  return { subject: t.credentialsSubject, text: t.credentialsBody(username, password, siteUrl + href("login", lang)) };
}

/** "Şifrəni unutmuşam" flow — the 4-digit code (spec §9.1 bənd 4). */
export function resetCodeEmail(lang: Locale, code: string) {
  const t = T[lang];
  return { subject: t.codeSubject, text: t.codeBody(code) };
}

/**
 * Informational only (R2): admin no longer approves/rejects, so this is not an action request —
 * just a heads-up, kept in AZ like the contact-form admin notice (internal, not user-facing).
 */
export function registrationAdminNotice(d: { factoryType: string; factoryName: string; firstName: string; lastName: string; phone: string; email: string }) {
  return {
    subject: `Zavod.az — yeni qeydiyyat: ${d.factoryName}`,
    text: [
      `Tip: ${d.factoryType}`,
      `Zavodun adı: ${d.factoryName}`,
      `Müraciət edən: ${d.firstName} ${d.lastName}`,
      `Telefon: ${d.phone}`,
      `E-mail: ${d.email}`,
      "",
      "Hesab dərhal yaradıldı, giriş məlumatları müraciət edənə göndərildi (admin təsdiqi tələb olunmur).",
    ].join("\n"),
  };
}
