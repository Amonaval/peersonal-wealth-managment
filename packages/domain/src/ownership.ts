import type { Ownership } from "./entities";

export interface OwnershipIssue {
  subjectId: string;
  subjectType: Ownership["subjectType"];
  role: "legal" | "economic" | "tax";
  totalBps: number;
}

/** Each (subject, role) must total exactly 10000 bps. Subjects with no rows are not reported here. */
export function validateOwnership(rows: Ownership[]): OwnershipIssue[] {
  const totals = new Map<string, Omit<OwnershipIssue, "role" | "totalBps"> & { legal: number; economic: number; tax: number }>();
  for (const r of rows) {
    if (r.deletedAt) continue;
    const key = JSON.stringify([r.subjectType, r.subjectId]);
    const t = totals.get(key) ?? { subjectId: r.subjectId, subjectType: r.subjectType, legal: 0, economic: 0, tax: 0 };
    t.legal += r.legalBps;
    t.economic += r.economicBps;
    t.tax += r.taxBps;
    totals.set(key, t);
  }
  const issues: OwnershipIssue[] = [];
  for (const t of totals.values()) {
    for (const role of ["legal", "economic", "tax"] as const) {
      if (t[role] !== 10000) issues.push({ subjectId: t.subjectId, subjectType: t.subjectType, role, totalBps: t[role] });
    }
  }
  return issues;
}
