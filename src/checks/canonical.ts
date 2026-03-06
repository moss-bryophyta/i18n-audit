import type { CheerioAPI } from "cheerio";
import type { CheckResult } from "../types.js";

export function checkCanonical($: CheerioAPI, pageUrl: string): CheckResult[] {
  const results: CheckResult[] = [];
  const canonical = $('link[rel="canonical"]').attr("href");

  if (!canonical) {
    results.push({ check: "canonical", severity: "warn", message: "No canonical link tag found" });
    return results;
  }

  // Normalize for comparison
  const norm = (u: string) => {
    try {
      const parsed = new URL(u);
      return parsed.origin + parsed.pathname.replace(/\/+$/, "");
    } catch {
      return u.replace(/\/+$/, "");
    }
  };

  if (norm(canonical) === norm(pageUrl)) {
    results.push({ check: "canonical", severity: "pass", message: "Self-referencing canonical ✓" });
  } else {
    results.push({
      check: "canonical",
      severity: "warn",
      message: `Canonical points to different URL`,
      details: `Page: ${pageUrl}\nCanonical: ${canonical}`,
    });
  }

  return results;
}
