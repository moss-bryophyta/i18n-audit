#!/usr/bin/env node
import { Command } from "commander";
import chalk from "chalk";
import { audit } from "./auditor.js";
import { generatePrompt } from "./prompt.js";
import type { Severity, PageAudit } from "./types.js";

const ICONS: Record<Severity, string> = {
  pass: chalk.green("✔ PASS"),
  warn: chalk.yellow("⚠ WARN"),
  fail: chalk.red("✖ FAIL"),
};

function printPage(page: PageAudit) {
  console.log(chalk.bold.underline(`\n${page.url}`));
  for (const r of page.results) {
    const icon = ICONS[r.severity];
    console.log(`  ${icon}  ${chalk.dim(`[${r.check}]`)} ${r.message}`);
    if (r.details) {
      for (const line of r.details.split("\n")) {
        console.log(`         ${chalk.dim(line)}`);
      }
    }
  }
}

const program = new Command()
  .name("i18n-audit")
  .description("Audit websites for internationalization SEO best practices")
  .version("1.0.0")
  .argument("<url>", "URL to audit")
  .option("-p, --max-pages <n>", "Maximum pages to audit", "10")
  .option("--no-sitemap", "Skip sitemap crawling")
  .option("--prompt", "Generate an LLM prompt based on audit findings")
  .option("--json", "Output raw JSON report")
  .action(async (url: string, opts: { maxPages: string; sitemap: boolean; prompt: boolean; json: boolean }) => {
    if (!/^https?:\/\//.test(url)) url = `https://${url}`;

    console.log(chalk.bold(`\n🌐 i18n SEO Audit: ${url}\n`) + chalk.dim("─".repeat(60)));

    try {
      const report = await audit(url, {
        maxPages: parseInt(opts.maxPages, 10),
        followSitemap: opts.sitemap,
      });

      if (opts.json) {
        console.log(JSON.stringify(report, null, 2));
      } else if (opts.prompt) {
        const prompt = generatePrompt(report);
        console.log(prompt);
      } else {
        for (const page of report.pages) {
          printPage(page);
        }

        console.log(chalk.dim("\n" + "─".repeat(60)));
        console.log(
          chalk.bold("Summary: ") +
            chalk.green(`${report.summary.pass} passed`) +
            chalk.dim(" · ") +
            chalk.yellow(`${report.summary.warn} warnings`) +
            chalk.dim(" · ") +
            chalk.red(`${report.summary.fail} failed`)
        );
        console.log();
      }

      process.exit(report.summary.fail > 0 ? 1 : 0);
    } catch (err) {
      console.error(chalk.red(`\nError: ${err instanceof Error ? err.message : String(err)}`));
      process.exit(2);
    }
  });

program.parse();
