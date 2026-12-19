import { describe, expect, it } from "vitest";
import { paise, type CashFlowRecord } from "@wealth/domain";
import { cashFlowMonth } from "@wealth/engine";
import { homeInsights } from "./homeInsights";

const rec=(kind:CashFlowRecord["kind"],amount:number,mode:CashFlowRecord["mode"]="monthly_plan"):CashFlowRecord=>({
  id:kind,version:1,createdAt:"2026-12-01T00:00:00Z",updatedAt:"2026-12-01T00:00:00Z",name:kind,category:kind,
  kind,amount:paise(amount),date:"2026-12-01",mode,endDate:null,essential:false,source:"Manual",
});
const plan=cashFlowMonth([rec("expense",4000000),rec("debt_payment",1000000)],"2026-12","monthly_plan");
const base={profile:false,incomplete:false,stale:false,cashStale:false,cash:paise(30000000),debt:paise(5000000),plan,planError:false,monthly:null,monthlyError:false,flowsLoaded:true};
describe("Home insight presentation gates",()=>{
  it("uses planned outgo, never month-to-date actual as monthly spending",()=>{
    expect(homeInsights(base).coverage).toBe(6);
    const actual=cashFlowMonth([rec("expense",1000000,"actual")],"2026-12","actual");
    expect(homeInsights({...base,monthly:actual}).coverage).toBe(6);
    expect(homeInsights({...base,plan:null,monthly:actual}).coverage).toBeNull();
    expect(homeInsights({...base,cash:paise(0)}).coverage).toBe(0);
  });
  it("withholds coverage for profile, incomplete, stale cash, missing budget or missing loan payment",()=>{
    const expenseOnly=cashFlowMonth([rec("expense",4000000)],"2026-12","monthly_plan");
    for(const changes of [{profile:true},{incomplete:true},{stale:true},{cashStale:true},{cash:null},{planError:true},{flowsLoaded:false},{plan:expenseOnly}]){
      const result=homeInsights({...base,...changes});
      expect(result.coverage).toBeNull();
      expect(result.coverageReason.length).toBeGreaterThan(0);
    }
    expect(homeInsights({...base,plan:expenseOnly,debt:paise(0)}).coverage).toBe(7.5);
    expect(homeInsights({...base,plan:expenseOnly}).next.description).toContain("Debt payment");
    expect(homeInsights({...base,plan:expenseOnly,debt:paise(0)}).next.description).not.toContain("Debt payment");
  });
  it("requires all four operating inputs, preserves signed amounts and scope",()=>{
    const actual=cashFlowMonth([rec("income",3000000,"actual"),rec("expense",4000000,"actual"),rec("tax",500000,"actual"),rec("debt_payment",1000000,"actual")],"2026-12","actual");
    expect(homeInsights({...base,monthly:actual}).operating).toEqual({mode:"actual",value:paise(-2500000)});
    expect(homeInsights({...base,monthly:plan}).operating).toBeNull();
    expect(homeInsights({...base,monthly:actual,profile:true}).operating).toBeNull();
    expect(homeInsights({...base,monthly:actual,monthlyError:true}).operating).toBeNull();
    expect(homeInsights({...base,incomplete:true}).next.target).toBe("registry");
    expect(homeInsights({...base,plan:null}).next.target).toBe("monthly_budget");
    expect(homeInsights(base).next.target).toBe("explore");
  });
  it("prioritizes a real data gap, not an inferred persona or a generic planning screen",()=>{
    expect(homeInsights({...base,incomplete:true,stale:true}).next.target).toBe("registry");
    expect(homeInsights({...base,stale:true}).next.target).toBe("update_balances");
    expect(homeInsights({...base,stale:true,staleLinked:true}).next.target).toBe("registry");
    expect(homeInsights({...base,profile:true,cash:null}).next.target).toBe("explore");
    expect(homeInsights({...base,profile:true,stale:true}).next.target).toBe("registry");
    expect(homeInsights({...base,cash:null}).next.target).toBe("registry");
    expect(homeInsights({...base,planError:true}).next.target).toBe("monthly_budget");
    expect(homeInsights({...base,monthlyError:true}).next.target).toBe("actual_transactions");
    expect(homeInsights({...base,flowsLoaded:false}).next.target).toBe("financial_planning");
  });
});
