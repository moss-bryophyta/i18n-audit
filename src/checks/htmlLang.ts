import type { CheerioAPI } from "cheerio";
import { isValidBcp47 } from "../utils/bcp47.js";
import type { CheckResult } from "../types.js";

export function checkHtmlLang($: CheerioAPI): CheckResult {
  const lang = $("html").attr("lang");
  if (!lang) {
    return { check: "html-lang", severity: "fail", message: "<html lang> attribute is missing" };
  }
  if (!isValidBcp47(lang)) {
    return { check: "html-lang", severity: "fail", message: `<html lang="${lang}"> is not a valid BCP 47 tag` };
  }
  return { check: "html-lang", severity: "pass", message: `<html lang="${lang}"> ✓` };
}
