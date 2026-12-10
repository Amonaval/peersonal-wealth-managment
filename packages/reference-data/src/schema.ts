import { z } from "zod";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");

/** Where a data point comes from. Never blend these silently in the UI. */
export const Provenance = z.enum(["official", "licensed", "user", "estimate"]);

/** `unverified` entries are structural placeholders: they must not drive calculations without a warning. */
export const VerificationStatus = z.enum(["verified", "unverified"]);

export const RuleSchema = z.object({
  ruleId: z.string().min(1), // stable, e.g. "tax.ltcg.listed-equity"
  title: z.string(),
  provenance: Provenance,
  status: VerificationStatus,
  sourceUrl: z.string().url().nullable(),
  financialYear: z.string().regex(/^\d{4}-\d{2}$/).nullable(), // e.g. "2025-26"
  effectiveFrom: isoDate,
  effectiveUntil: isoDate.nullable(),
  lastVerified: isoDate.nullable(),
  schemaVersion: z.number().int().positive(),
  supersededBy: z.string().nullable(), // ruleId+effectiveFrom key of the replacing rule
  value: z.unknown(), // shape depends on ruleId family; validated by family-specific schemas
  notes: z.string().optional(),
});
export type Rule = z.infer<typeof RuleSchema>;

export const ReferenceDataSetSchema = z.object({
  datasetVersion: z.string(),
  generatedAt: isoDate,
  rules: z.array(RuleSchema),
});
export type ReferenceDataSet = z.infer<typeof ReferenceDataSetSchema>;
