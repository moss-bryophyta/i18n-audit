import type { AuditReport, PageAudit, CheckResult } from "./types.js";

/**
 * Programmatically generates an LLM prompt based on audit findings.
 * The prompt is structured so an LLM can provide actionable fix recommendations.
 */
export function generatePrompt(report: AuditReport): string {
  const sections: string[] = [];

  // Header with context
  sections.push(
    `You are an internationalization (i18n) SEO expert. A website has been audited for i18n SEO best practices. Review the findings below and provide specific, actionable recommendations to fix the issues found.`
  );

  sections.push(`\n## Audit target: ${report.target}`);
  sections.push(
    `Pages audited: ${report.pages.length} | ${report.summary.pass} passed · ${report.summary.warn} warnings · ${report.summary.fail} failures`
  );

  // Separate issues by severity
  const failures = collectBySeverity(report, "fail");
  const warnings = collectBySeverity(report, "warn");
  const passes = collectBySeverity(report, "pass");

  if (failures.length > 0) {
    sections.push(`\n## Critical issues (FAIL)`);
    sections.push(formatIssues(failures));
  }

  if (warnings.length > 0) {
    sections.push(`\n## Warnings`);
    sections.push(formatIssues(warnings));
  }

  // Include passing checks as context (condensed)
  if (passes.length > 0) {
    const checkNames = [...new Set(passes.map((p) => p.check))];
    sections.push(`\n## Passing checks: ${checkNames.join(", ")}`);
  }

  // Tailored instructions based on what was found
  sections.push(`\n## Instructions`);
  const instructions: string[] = [];

  if (failures.length > 0 || warnings.length > 0) {
    instructions.push(
      `For each issue, provide:\n1. What the problem is and why it matters for SEO\n2. The specific fix (with code snippets if applicable)\n3. Priority (critical / high / medium / low)`
    );
  }

  if (hasCheckType(report, "html-lang")) {
    instructions.push(
      `For html lang issues: ensure the lang attribute uses a valid BCP 47 locale code (e.g., "zh-Hant" not "cn").`
    );
  }

  if (hasCheckType(report, "hreflang")) {
    instructions.push(
      `For hreflang issues: ensure all alternate pages use valid BCP 47 codes, include x-default, and that all referenced URLs are reachable. Hreflang tags must be reciprocal — if page A links to page B, page B must link back to page A.`
    );
  }

  if (hasCheckType(report, "canonical")) {
    instructions.push(
      `For canonical issues: ensure each page has a self-referencing canonical URL. For localized pages, the canonical should point to the page's own URL (not the default locale version).`
    );
  }

  if (hasCheckType(report, "sitemap")) {
    instructions.push(
      `For sitemap issues: ensure the sitemap includes xhtml:link alternates for each locale variant. Each URL entry should reference all its locale variants including itself.`
    );
  }

  if (hasCheckType(report, "locale-consistency")) {
    instructions.push(
      `For locale consistency issues: ensure all pages declare the same set of supported locales via hreflang tags.`
    );
  }

  sections.push(instructions.join("\n\n"));

  if (failures.length === 0 && warnings.length === 0) {
    sections.push(
      `\nAll checks passed. Provide a brief summary confirming the site's i18n SEO is in good shape, and suggest any further optimizations that could be made.`
    );
  }

  return sections.join("\n");
}

interface FlatIssue {
  url: string;
  check: string;
  severity: string;
  message: string;
  details?: string;
}

function collectBySeverity(report: AuditReport, severity: string): FlatIssue[] {
  const issues: FlatIssue[] = [];
  for (const page of report.pages) {
    for (const result of page.results) {
      if (result.severity === severity) {
        issues.push({
          url: page.url,
          check: result.check,
          severity: result.severity,
          message: result.message,
          details: result.details,
        });
      }
    }
  }
  return issues;
}

function formatIssues(issues: FlatIssue[]): string {
  // Group by check type for readability
  const grouped = new Map<string, FlatIssue[]>();
  for (const issue of issues) {
    const key = issue.check;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(issue);
  }

  const lines: string[] = [];
  for (const [check, items] of grouped) {
    lines.push(`\n### ${check} (${items.length} issue${items.length > 1 ? "s" : ""})`);
    for (const item of items) {
      lines.push(`- **${item.url}**: ${item.message}`);
      if (item.details) {
        for (const line of item.details.split("\n")) {
          lines.push(`  ${line}`);
        }
      }
    }
  }
  return lines.join("\n");
}

function hasCheckType(report: AuditReport, checkPrefix: string): boolean {
  return report.pages.some((p) =>
    p.results.some(
      (r) => r.severity !== "pass" && r.check.startsWith(checkPrefix)
    )
  );
}
