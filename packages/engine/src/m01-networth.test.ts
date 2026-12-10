import { expect, it } from "vitest";
import { paise, roundPaise, type Asset, type Liability, type Valuation, type Ownership, type AssetClassDef } from "@wealth/domain";
import { allocation, netWorth } from "./networth";
const meta={version:1,createdAt:"2026-01-01T00:00:00Z",updatedAt:"2026-01-01T00:00:00Z"};
const classes:AssetClassDef[]=[{...meta,id:"cash",key:"cash",name:"Cash",builtIn:true,valuationMethod:"manual",countsTowardsNetWorth:true}];
const asset:Asset={...meta,id:"shared",name:"Cash",classKey:"cash",currency:"INR",liquidity:"liquid",tags:[]};
const liability:Liability={...meta,id:"shared",name:"Loan",kind:"other",outstanding:paise(500),asOf:"2026-01-01",source:"test"};
const val:Valuation={...meta,id:"v1",assetId:"shared",value:paise(1000),asOf:"2026-01-01",source:"test",kind:"manual"};
it("selects the newer same-day observation, independent of array order",()=>{
  const v2={...val,id:"v2",updatedAt:"2026-01-01T01:00:00Z",value:paise(1500)};
  const input={asOf:"2026-01-01",assets:[asset],liabilities:[],classes};
  expect(netWorth({...input,valuations:[v2,val]}).netWorth).toBe(1500);
  expect(netWorth({...input,valuations:[val,v2]}).netWorth).toBe(1500);
});
it("isolates ownership by subject type",()=>{
  const own:Ownership={...meta,id:"owner",subjectType:"asset",subjectId:"shared",profileId:"p",legalBps:10000,economicBps:10000,taxBps:10000};
  const r=netWorth({asOf:"2026-01-01",assets:[asset],valuations:[val],liabilities:[liability],classes,ownerships:[own],profileId:"p"});
  expect(r.netWorth).toBe(1000);expect(r.totalLiabilities).toBe(0);
});
it("rejects unsafe paise rounding",()=>expect(()=>roundPaise(Number.MAX_SAFE_INTEGER+1)).toThrow(RangeError));

it("excludes assets acquired after analysis date and flags unknown classes",()=>{
 const input={asOf:"2026-01-01",valuations:[val],liabilities:[],classes};
 expect(netWorth({...input,assets:[{...asset,acquisitionDate:"2026-02-01"}]}).netWorth).toBe(0);
 expect(netWorth({...input,assets:[{...asset,classKey:"unknown"}]}).completeness.unvalued).toEqual(["shared"]);
});
it("does not attribute incomplete ownership as reliable personal wealth",()=>{
 const own:Ownership={...meta,id:"owner",subjectType:"asset",subjectId:"shared",profileId:"p",legalBps:6000,economicBps:6000,taxBps:6000};
 const r=netWorth({asOf:"2026-01-01",assets:[asset],valuations:[val],liabilities:[],classes,ownerships:[own],profileId:"p"});
 expect(r.netWorth).toBe(0);expect(r.completeness.unowned).toContain("shared");
});

it("uses registered class ancestry, exact half-paise shares and dated debt freshness", () => {
  const custom: AssetClassDef = {
    ...classes[0]!, id: "reserve", key: "reserve", name: "Cash reserve", builtIn: false, parentKey: "cash",
  };
  const insurance: AssetClassDef = {
    ...custom, id: "insurance", key: "insurance_cover", parentKey: null, countsTowardsNetWorth: false,
  };
  const rider: AssetClassDef = { ...custom, id: "rider", key: "rider", parentKey: "insurance_cover" };
  const owners: Ownership[] = [];
  for (const subjectType of ["asset", "liability"] as const) {
    for (const profileId of ["a", "b"]) {
      owners.push({ ...meta, id: subjectType + profileId, subjectType, subjectId: "shared", profileId,
        legalBps: 5000, economicBps: 5000, taxBps: 5000 });
    }
  }
  const result = netWorth({
    profileId: "a", asOf: "2026-06-01", ownerships: owners, classes: [...classes, custom, insurance, rider],
    assets: [{ ...asset, classKey: custom.key }, { ...asset, id: "insured", classKey: rider.key }],
    valuations: [{ ...val, value: paise(15) }, { ...val, assetId: "insured", value: paise(100000) }],
    liabilities: [{ ...liability, outstanding: paise(5) }],
  });
  expect(result.totalAssets).toBe(8);
  expect(result.totalLiabilities).toBe(3);
  expect(result.netWorth).toBe(5);
  expect(result.completeness.staleLiabilities).toEqual(["shared"]);
  expect(allocation(result.lines, { rollUp: true })).toEqual([{ classKey: "cash", value: 8, share: 1 }]);
});
