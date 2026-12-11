import { expect, it } from "vitest";
import { paise, type SnapshotScope } from "@wealth/domain";
import { comparableChange } from "./integrityReview";

const scope = (value: number, id = "bank"): SnapshotScope => ({
  accounts: [{ id, kind: "asset", classKey: "cash", name: id, value: paise(value) }],
  totalAssets: paise(value), totalLiabilities: paise(0), netWorth: paise(value), byClass: { cash: paise(value) },
});
it("compares only matching known account coverage, including explicit zero", () => {
  expect(comparableChange(scope(120), scope(100), true, true)).toBe(20);
  expect(comparableChange(scope(0), scope(100), true, true)).toBe(-100);
  expect(comparableChange(scope(120, "another"), scope(100), true, true)).toBeNull();
  expect(comparableChange(scope(120), scope(100), false, true)).toBeNull();
  expect(comparableChange(scope(120), undefined, true, false)).toBeNull();
});
