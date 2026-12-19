import type { Paise } from "@wealth/domain";
import type { cashFlowMonth } from "@wealth/engine";

type Month=ReturnType<typeof cashFlowMonth>;
type Next={target:"registry"|"monthly_budget"|"financial_planning"|"actual_transactions"|"update_balances"|"explore";label:string;description:string};
type Input={profile:boolean;incomplete:boolean;stale:boolean;cashStale:boolean;staleLinked?:boolean;cash:Paise|null;debt:Paise;plan:Month|null;planError:boolean;monthly:Month|null;monthlyError:boolean;flowsLoaded:boolean};

/** Read-only presentation over canonical wealth lines and existing monthly aggregates.
 * Coverage is an illustrative ratio of liquid cash to recorded planned outgo, not
 * a guarantee of access or a complete emergency-fund assessment. */
export function homeInsights(i:Input) {
  const has=(m:Month|null,k:string)=>m?.rows.some(r=>r.kind===k)??false;
  let coverage:number|null=null;
  let coverageReason="";
  if(i.profile)coverageReason="Monthly budgets are household-wide; coverage is not calculated for an individual ownership share.";
  else if(i.incomplete)coverageReason="Review missing or excluded balances before comparing cash with spending.";
  else if(i.cash===null)coverageReason="Record cash or bank savings marked liquid to see spending coverage.";
  else if(i.cashStale||i.stale)coverageReason="Update older recorded balances before estimating spending coverage.";
  else if(!i.flowsLoaded)coverageReason="Opening your monthly records…";
  else if(i.planError)coverageReason="Your monthly budget could not be calculated. Review its entries.";
  else if(!i.plan||!has(i.plan,"expense")||i.plan.outgo<=0)coverageReason="Add a monthly spending budget to estimate coverage. Actual transactions so far this month are not a monthly budget.";
  else if(i.debt>0&&!has(i.plan,"debt_payment"))coverageReason="Your records include debt. Add planned loan payments using Monthly budget → Add budget item → Debt payment (if applicable).";
  else coverage=i.cash/i.plan.outgo;
  const m=i.monthly;
  const operating=!i.profile&&!i.monthlyError&&m&&["income","expense","tax","debt_payment"].every(k=>has(m,k))
    ?{mode:m.mode,value:m.operatingSurplus}:null;
  let next:Next;
  if(i.incomplete)next={target:"registry",label:"Review records",description:"Check missing or excluded balances before relying on your recorded financial picture."};
  else if(i.stale||i.cashStale)next=i.profile||i.staleLinked
    ?{target:"registry",label:"Review older records",description:"Check the dates and sources of older balances before making decisions."}
    :{target:"update_balances",label:"Update balances",description:"Some balances are older than 90 days. Update changed amounts, or use the monthly wealth book to confirm unchanged older balances."};
  else if(i.profile)next={target:"explore",label:"Explore a decision",description:"Household budgets are not assigned to this owner. Explore a question using your own assumptions."};
  else if(i.cash===null)next={target:"registry",label:"Review records",description:"Record or review cash and bank savings marked liquid to understand spending coverage."};
  else if(!i.flowsLoaded)next={target:"financial_planning",label:"View income & spending",description:"Opening your monthly records…"};
  else if(coverage===null)next={target:"monthly_budget",label:"Review monthly budget",description:i.planError?"Check the entries in your monthly budget.":i.debt>0&&has(i.plan,"expense")&&!has(i.plan,"debt_payment")?"Add planned loan payments as Debt payment in Monthly budget, if applicable.":"Add recurring spending to estimate how long your cash could last."};
  else if(i.monthlyError)next={target:"actual_transactions",label:"Review income & spending",description:"Review the recorded transactions that could not be calculated."};
  else next={target:"explore",label:"Explore a decision",description:"Explore a deposit, home or retirement question with editable assumptions."};
  return {coverage,coverageReason,operating,next};
}
