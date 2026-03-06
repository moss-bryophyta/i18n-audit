# i18n-audit

Audit websites for internationalization (i18n) SEO best practices. Checks hreflang tags, `<html lang>`, directionality, Open Graph locale tags, sitemap alternates, and cross-page consistency.

## Quick Start

```bash
npx i18n-audit https://example.com
```

## Installation

```bash
npm install -g i18n-audit
```

## Usage

### CLI

```bash
# Audit a site (auto-discovers pages from sitemap.xml)
i18n-audit https://example.com

# Limit number of pages
i18n-audit https://example.com --max-pages 5

# Skip sitemap crawling (audit only the given URL)
i18n-audit https://example.com --no-sitemap
```

### Programmatic

```typescript
import { audit } from "i18n-audit";

const report = await audit("https://example.com", { maxPages: 5 });

for (const page of report.pages) {
  for (const result of page.results) {
    console.log(`[${result.severity}] ${result.check}: ${result.message}`);
  }
}
```

## Checks

| Check | What it does |
|---|---|
| **html-lang** | `<html lang>` is present and a valid BCP 47 tag |
| **hreflang** | `<link rel="alternate" hreflang>` tags are present with valid language codes |
| **hreflang-x-default** | An `x-default` hreflang is declared |
| **html-dir** | `<html dir>` is present and correct for RTL languages |
| **og:locale** | `og:locale` and `og:locale:alternate` meta tags |
| **canonical** | Self-referencing canonical URL |
| **sitemap-alternates** | `<xhtml:link rel="alternate">` entries in sitemap.xml |
| **sitemap-html-consistency** | Sitemap hreflang matches HTML head hreflang |
| **locale-consistency** | Same set of locales declared across all pages |

## Output

Results are displayed as a colorized scorecard:

- **✔ PASS** — Check passed
- **⚠ WARN** — Non-critical issue or missing optional element
- **✖ FAIL** — Critical i18n SEO issue

The CLI exits with code `1` if any checks fail, `0` if all pass or only warnings.

## License

MIT
