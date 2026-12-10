import type { Ownership } from "./entities";

export interface OwnershipIssue {
  subjectId: string;
  role: "legal" | "economic" | "tax";
  totalBps: number;
}

/** Each (subject, role) must total exactly 10000 bps. Subjects with no rows are not reported here. */
export function validateOwnership(rows: Ownership[]): OwnershipIssue[] {
  const totals = new Map<string, { legal: number; economic: number; tax: number }>();
  for (const r of rows) {
    if (r.deletedAt) continue;
    const t = totals.get(r.subjectId) ?? { legal: 0, economic: 0, tax: 0 };
    t.legal += r.legalBps;
    t.economic += r.economicBps;
    t.tax += r.taxBps;
    totals.set(r.subjectId, t);
  }
  const issues: OwnershipIssue[] = [];
  for (const [subjectId, t] of totals) {
    for (const role of ["legal", "economic", "tax"] as const) {
      if (t[role] !== 10000) issues.push({ subjectId, role, totalBps: t[role] });
    }
  }
  return issues;
}
