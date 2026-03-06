// Simple BCP 47 validation — covers the practical cases for SEO
const BCP47_RE = /^(?:x-default|[a-zA-Z]{2,3}(?:-[a-zA-Z]{4})?(?:-(?:[a-zA-Z]{2}|[0-9]{3}))?)$/;

const RTL_LANGS = new Set([
  "ar", "he", "fa", "ur", "ps", "sd", "yi", "ku", "ug", "dv", "ha", "ks", "pa-arab", "syr",
]);

export function isValidBcp47(tag: string): boolean {
  return BCP47_RE.test(tag);
}

export function isRtlLang(tag: string): boolean {
  const primary = tag.toLowerCase().split("-")[0];
  return RTL_LANGS.has(primary) || RTL_LANGS.has(tag.toLowerCase());
}
