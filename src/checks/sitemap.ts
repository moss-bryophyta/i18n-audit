import * as cheerio from "cheerio";
import { fetchSitemap } from "../utils/fetch.js";
import { isValidBcp47 } from "../utils/bcp47.js";
import type { CheckResult } from "../types.js";

export interface SitemapAlternate {
  loc: string;
  alternates: { hreflang: string; href: string }[];
}

export async function parseSitemap(sitemapUrl: string): Promise<SitemapAlternate[]> {
  const xml = await fetchSitemap(sitemapUrl);
  const $ = cheerio.load(xml, { xml: true });
  const entries: SitemapAlternate[] = [];

  $("url").each((_, urlEl) => {
    const loc = $(urlEl).find("loc").first().text().trim();
    const alternates: { hreflang: string; href: string }[] = [];
    $(urlEl)
      .find('xhtml\\:link[rel="alternate"], link[rel="alternate"]')
      .each((_, linkEl) => {
        const hreflang = $(linkEl).attr("hreflang") ?? "";
        const href = $(linkEl).attr("href") ?? "";
        if (hreflang) alternates.push({ hreflang, href });
      });
    entries.push({ loc, alternates });
  });

  return entries;
}

export function checkSitemapAlternates(entries: SitemapAlternate[]): CheckResult[] {
  const results: CheckResult[] = [];
  const withAlts = entries.filter((e) => e.alternates.length > 0);

  if (withAlts.length === 0) {
    results.push({
      check: "sitemap-alternates",
      severity: "warn",
      message: "No xhtml:link alternate entries found in sitemap",
    });
    return results;
  }

  let invalidCount = 0;
  for (const entry of withAlts) {
    for (const alt of entry.alternates) {
      if (alt.hreflang !== "x-default" && !isValidBcp47(alt.hreflang)) {
        invalidCount++;
        results.push({
          check: "sitemap-hreflang-valid",
          severity: "fail",
          message: `Invalid sitemap hreflang "${alt.hreflang}"`,
          details: `In entry for ${entry.loc}`,
        });
      }
    }
  }

  if (invalidCount === 0) {
    results.push({
      check: "sitemap-alternates",
      severity: "pass",
      message: `${withAlts.length} sitemap entries with valid alternates ✓`,
    });
  }

  return results;
}

export function checkSitemapHtmlConsistency(
  sitemapEntries: SitemapAlternate[],
  htmlHreflangs: Map<string, Set<string>>
): CheckResult[] {
  const results: CheckResult[] = [];
  let mismatches = 0;

  for (const entry of sitemapEntries) {
    if (entry.alternates.length === 0) continue;
    const sitemapLangs = new Set(entry.alternates.map((a) => a.hreflang));
    const htmlLangs = htmlHreflangs.get(entry.loc);

    if (!htmlLangs) continue; // page not crawled

    const onlyInSitemap = [...sitemapLangs].filter((l) => !htmlLangs.has(l));
    const onlyInHtml = [...htmlLangs].filter((l) => !sitemapLangs.has(l));

    if (onlyInSitemap.length > 0 || onlyInHtml.length > 0) {
      mismatches++;
      const parts: string[] = [];
      if (onlyInSitemap.length) parts.push(`only in sitemap: ${onlyInSitemap.join(", ")}`);
      if (onlyInHtml.length) parts.push(`only in HTML: ${onlyInHtml.join(", ")}`);
      results.push({
        check: "sitemap-html-consistency",
        severity: "warn",
        message: `Hreflang mismatch for ${entry.loc}`,
        details: parts.join("; "),
      });
    }
  }

  if (mismatches === 0 && sitemapEntries.some((e) => e.alternates.length > 0)) {
    results.push({
      check: "sitemap-html-consistency",
      severity: "pass",
      message: "Sitemap and HTML hreflang tags are consistent ✓",
    });
  }

  return results;
}
