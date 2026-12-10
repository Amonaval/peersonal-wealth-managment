import type { RecordMeta } from "./entities";
import type { Paise } from "./money";
export const FLOW_KINDS=["income","expense","tax","debt_payment","investment","withdrawal","transfer"] as const;
export type FlowKind=typeof FLOW_KINDS[number];
/** Actual dated entries or separate monthly budget assumptions. Amount is unsigned. */
export interface CashFlowRecord extends RecordMeta{
 name:string;kind:FlowKind;amount:Paise;category:string;date:string;mode:"actual"|"monthly_plan";endDate?:string|null;essential:boolean;source:string;
}
export const POLICY_KINDS=["term_life","health","disability","other"] as const;
export type PolicyKind=typeof POLICY_KINDS[number];
export interface ProtectionPolicy extends RecordMeta{
 name:string;kind:PolicyKind;provider:string;cover:Paise;annualPremium:Paise;startDate:string;endDate:string;insured:string;notes:string;
}
