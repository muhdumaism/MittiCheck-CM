import "server-only";
import { LOCALES, loadMessages } from "./locales";

/** { en: "English", hi: "हिन्दी", … } read from each message file's meta.languageName. */
export async function getLanguageNames(): Promise<Record<string, string>> {
  const entries = await Promise.all(
    LOCALES.map(async (l) => {
      const m = (await loadMessages(l)) as { meta?: { languageName?: string } };
      return [l, m.meta?.languageName ?? l] as const;
    }),
  );
  return Object.fromEntries(entries);
}
