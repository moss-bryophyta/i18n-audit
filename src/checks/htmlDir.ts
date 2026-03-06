import type { CheerioAPI } from "cheerio";
import { isRtlLang } from "../utils/bcp47.js";
import type { CheckResult } from "../types.js";

export function checkHtmlDir($: CheerioAPI): CheckResult {
  const lang = $("html").attr("lang");
  const dir = $("html").attr("dir");

  if (!lang) {
    return { check: "html-dir", severity: "warn", message: "Cannot check dir without lang attribute" };
  }

  const needsRtl = isRtlLang(lang);

  if (!dir) {
    if (needsRtl) {
      return { check: "html-dir", severity: "fail", message: `RTL language "${lang}" but no dir attribute set` };
    }
    return { check: "html-dir", severity: "warn", message: "No dir attribute (recommended to set explicitly)" };
  }

  if (needsRtl && dir !== "rtl") {
    return { check: "html-dir", severity: "fail", message: `RTL language "${lang}" but dir="${dir}"` };
  }
  if (!needsRtl && dir === "rtl") {
    return { check: "html-dir", severity: "fail", message: `LTR language "${lang}" but dir="rtl"` };
  }

  return { check: "html-dir", severity: "pass", message: `dir="${dir}" correct for lang="${lang}" ✓` };
}
