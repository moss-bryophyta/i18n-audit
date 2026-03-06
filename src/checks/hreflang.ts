import type { CheerioAPI } from "cheerio";
import { isValidBcp47 } from "../utils/bcp47.js";
import type { CheckResult } from "../types.js";

export interface HreflangEntry {
  hreflang: string;
  href: string;
}

export function getHreflangTags($: CheerioAPI): HreflangEntry[] {
  const entries: HreflangEntry[] = [];
  $('link[rel="alternate"][hreflang]').each((_, el) => {
    const hreflang = $(el).attr("hreflang") ?? "";
    const href = $(el).attr("href") ?? "";
    entries.push({ hreflang, href });
  });
  return entries;
}

export function checkHreflang($: CheerioAPI): CheckResult[] {
  const entries = getHreflangTags($);
  const results: CheckResult[] = [];

  if (entries.length === 0) {
    results.push({ check: "hreflang", severity: "warn", message: "No hreflang link tags found" });
    return results;
  }

  const hasXDefault = entries.some((e) => e.hreflang === "x-default");
  if (!hasXDefault) {
    results.push({ check: "hreflang-x-default", severity: "warn", message: 'Missing hreflang="x-default" tag' });
  } else {
    results.push({ check: "hreflang-x-default", severity: "pass", message: "x-default hreflang present ✓" });
  }

  for (const entry of entries) {
    if (entry.hreflang === "x-default") continue;
    if (!isValidBcp47(entry.hreflang)) {
      results.push({
        check: "hreflang-valid",
        severity: "fail",
        message: `Invalid hreflang value: "${entry.hreflang}"`,
        details: entry.href,
      });
    }
  }

  if (!results.some((r) => r.check === "hreflang-valid")) {
    results.push({
      check: "hreflang-valid",
      severity: "pass",
      message: `${entries.length} hreflang tags, all valid ✓`,
    });
  }

  return results;
}
