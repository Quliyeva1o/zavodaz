import { z } from "zod";

/**
 * Shared by every visitor-facing form that collects a name/email/phone (contact, vacancy application,
 * product inquiry): identical limits and error-message keys everywhere, so the dictionary need not repeat
 * them per form. Names/phone are single-line (no CR/LF — they go into notification emails verbatim).
 */
export const nameLine = (max: number) => z.string().trim().min(1, "required").max(max, "tooLong").regex(/^[^\r\n]*$/, "invalid");
export const emailField = z.string().trim().min(1, "required").max(200, "tooLong").pipe(z.email("email"));
export const phoneField = z.string().trim().min(1, "required").regex(/^\+?[\d ()-]{9,20}$/, "phone"); // plain spaces only: no CR/LF/tabs
