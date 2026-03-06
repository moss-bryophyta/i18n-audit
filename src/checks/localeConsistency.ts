import type { CheckResult } from "../types.js";

export function checkLocaleConsistency(pageLocales: Map<string, Set<string>>): CheckResult[] {
  const results: CheckResult[] = [];
  const entries = [...pageLocales.entries()].filter(([, langs]) => langs.size > 0);

  if (entries.length < 2) {
    results.push({
      check: "locale-consistency",
      severity: "pass",
      message: "Not enough pages with hreflang to compare consistency",
    });
    return results;
  }

  // Use the first page's locale set as reference
  const [refUrl, refLangs] = entries[0];
  let inconsistent = false;

  for (let i = 1; i < entries.length; i++) {
    const [url, langs] = entries[i];
    const missing = [...refLangs].filter((l) => !langs.has(l));
    const extra = [...langs].filter((l) => !refLangs.has(l));

    if (missing.length > 0 || extra.length > 0) {
      inconsistent = true;
      const parts: string[] = [];
      if (missing.length) parts.push(`missing: ${missing.join(", ")}`);
      if (extra.length) parts.push(`extra: ${extra.join(", ")}`);
      results.push({
        check: "locale-consistency",
        severity: "warn",
        message: `Locale set differs on ${url}`,
        details: `vs ${refUrl} — ${parts.join("; ")}`,
      });
    }
  }

  if (!inconsistent) {
    results.push({
      check: "locale-consistency",
      severity: "pass",
      message: `All ${entries.length} pages declare the same ${refLangs.size} locale(s) ✓`,
    });
  }

  return results;
}
