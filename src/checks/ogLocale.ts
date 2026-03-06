import type { CheerioAPI } from "cheerio";
import type { CheckResult } from "../types.js";

export function checkOgLocale($: CheerioAPI): CheckResult[] {
  const results: CheckResult[] = [];
  const ogLocale = $('meta[property="og:locale"]').attr("content");
  const alts = $('meta[property="og:locale:alternate"]')
    .map((_, el) => $(el).attr("content"))
    .get();

  if (!ogLocale) {
    results.push({ check: "og:locale", severity: "warn", message: "No og:locale meta tag found" });
  } else {
    results.push({ check: "og:locale", severity: "pass", message: `og:locale="${ogLocale}" ✓` });
  }

  if (alts.length > 0) {
    results.push({
      check: "og:locale:alternate",
      severity: "pass",
      message: `${alts.length} og:locale:alternate tag(s) found ✓`,
      details: alts.join(", "),
    });
  }

  return results;
}
