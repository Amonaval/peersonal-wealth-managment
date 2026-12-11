import type { Paise } from "@wealth/domain";
import type { cashFlowMonth } from "@wealth/engine";

type Month=ReturnType<typeof cashFlowMonth>;
type Next={target:"registry"|"financial_planning"|"explore";label:string;description:string};
type Input={profile:boolean;incomplete:boolean;stale:boolean;cashStale:boolean;cash:Paise|null;debt:Paise;plan:Month|null;planError:boolean;monthly:Month|null;monthlyError:boolean;flowsLoaded:boolean};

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
  else if(i.debt>0&&!has(i.plan,"debt_payment"))coverageReason="Your records include debt. Add planned loan payments to estimate spending coverage.";
  else coverage=i.cash/i.plan.outgo;
  const m=i.monthly;
  const operating=!i.profile&&!i.monthlyError&&m&&["income","expense","tax","debt_payment"].every(k=>has(m,k))
    ?{mode:m.mode,value:m.operatingSurplus}:null;
  let next:Next;
  if(i.incomplete||i.stale||i.cash===null)next={target:"registry",label:"Review records",description:"Check missing, older or unrecorded balances to make this picture more useful."};
  else if(i.profile)next={target:"explore",label:"Explore a decision",description:"Use a scenario to explore your next money question. Household budgets are not assigned to this owner."};
  else if(i.flowsLoaded&&(coverage===null||i.monthlyError))next={target:"financial_planning",label:"Review monthly budget",description:"Open Income & spending, then choose Monthly budget to review planned spending and commitments."};
  else if(!i.flowsLoaded)next={target:"financial_planning",label:"View income & spending",description:"Review the money you expect to receive and spend each month."};
  else next={target:"explore",label:"Explore a decision",description:"Use your recorded picture as a starting point for a deposit, home or retirement scenario. Assumptions remain editable."};
  return {coverage,coverageReason,operating,next};
}
