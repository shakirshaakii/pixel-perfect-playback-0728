/**
 * Interface-language scaffolding. A language appears in Settings only when it has a real
 * translation file registered here. Interface language never translates published wedding content.
 */
import { en, type MessageKey } from "./en";

export type Language = { code: string; name: string; nativeName: string; messages: Partial<Record<MessageKey, string>> };

/** Add a language by adding its file and one entry here. */
export const LANGUAGES: readonly Language[] = [{ code: "en", name: "English", nativeName: "English", messages: en }];

/** Right-to-left scripts the layout already supports (ready for Arabic and Urdu files). */
export const RTL_LANGUAGES = ["ar", "ur", "fa", "he"] as const;

export function directionOf(code: string): "rtl" | "ltr" {
  return (RTL_LANGUAGES as readonly string[]).includes(code.split("-")[0] ?? "") ? "rtl" : "ltr";
}

export function translate(code: string, key: MessageKey): string {
  return LANGUAGES.find((l) => l.code === code)?.messages[key] ?? en[key];
}

export const supportedCodes = LANGUAGES.map((l) => l.code);
