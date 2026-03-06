export type Severity = "pass" | "warn" | "fail";

export interface CheckResult {
  check: string;
  severity: Severity;
  message: string;
  details?: string;
}

export interface PageAudit {
  url: string;
  results: CheckResult[];
}

export interface AuditReport {
  target: string;
  pages: PageAudit[];
  summary: { pass: number; warn: number; fail: number };
}
