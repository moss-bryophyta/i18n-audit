import * as cheerio from "cheerio";
import { fetchPage } from "./utils/fetch.js";
import { checkHtmlLang } from "./checks/htmlLang.js";
import { checkHreflang, getHreflangTags } from "./checks/hreflang.js";
import { checkHtmlDir } from "./checks/htmlDir.js";
import { checkOgLocale } from "./checks/ogLocale.js";
import { checkCanonical } from "./checks/canonical.js";
import {
  parseSitemap,
  checkSitemapAlternates,
  checkSitemapHtmlConsistency,
  type SitemapAlternate,
} from "./checks/sitemap.js";
import { checkLocaleConsistency } from "./checks/localeConsistency.js";
import type { AuditReport, PageAudit, CheckResult } from "./types.js";

export interface AuditOptions {
  maxPages?: number;
  followSitemap?: boolean;
}

export async function auditPage(url: string, html: string): Promise<PageAudit> {
  const $ = cheerio.load(html);
  const results: CheckResult[] = [
    checkHtmlLang($),
    ...checkHreflang($),
    checkHtmlDir($),
    ...checkOgLocale($),
    ...checkCanonical($, url),
  ];
  return { url, results };
}

export async function audit(targetUrl: string, options: AuditOptions = {}): Promise<AuditReport> {
  const { maxPages = 10, followSitemap = true } = options;
  const pages: PageAudit[] = [];
  const pageLocales = new Map<string, Set<string>>();
  let sitemapEntries: SitemapAlternate[] = [];

  // Discover pages from sitemap
  const urls: string[] = [targetUrl];

  if (followSitemap) {
    try {
      const base = new URL(targetUrl);
      const sitemapUrl = `${base.origin}/sitemap.xml`;
      sitemapEntries = await parseSitemap(sitemapUrl);
      for (const entry of sitemapEntries) {
        if (!urls.includes(entry.loc) && urls.length < maxPages) {
          urls.push(entry.loc);
        }
      }
    } catch {
      // sitemap not available, that's fine
    }
  }

  // Audit each page
  for (const url of urls.slice(0, maxPages)) {
    try {
      const html = await fetchPage(url);
      const pageAudit = await auditPage(url, html);
      pages.push(pageAudit);

      // Collect hreflang sets for cross-page checks
      const $ = cheerio.load(html);
      const hreflangs = getHreflangTags($);
      pageLocales.set(url, new Set(hreflangs.map((h) => h.hreflang)));
    } catch (err) {
      pages.push({
        url,
        results: [
          {
            check: "fetch",
            severity: "fail",
            message: `Failed to fetch: ${err instanceof Error ? err.message : String(err)}`,
          },
        ],
      });
    }
  }

  // Cross-page checks
  const crossResults: CheckResult[] = [];

  if (sitemapEntries.length > 0) {
    crossResults.push(...checkSitemapAlternates(sitemapEntries));
    crossResults.push(...checkSitemapHtmlConsistency(sitemapEntries, pageLocales));
  }

  crossResults.push(...checkLocaleConsistency(pageLocales));

  if (crossResults.length > 0) {
    pages.push({ url: "(cross-page)", results: crossResults });
  }

  // Summary
  const allResults = pages.flatMap((p) => p.results);
  const summary = {
    pass: allResults.filter((r) => r.severity === "pass").length,
    warn: allResults.filter((r) => r.severity === "warn").length,
    fail: allResults.filter((r) => r.severity === "fail").length,
  };

  return { target: targetUrl, pages, summary };
}
