import {expect,it} from "vitest";
import {paise} from "@wealth/domain";
import {copyMonthCells} from "./sheetCopy";
import type {GridRow} from "./components/SheetGrid";
const row=(month:string,values:(number|null)[]):GridRow=>({id:month,label:month,cells:["asset:a","asset:b","flow:income","total:net","asset:linked","asset:zero"].map((key,i)=>({month,key,label:key,editable:i!==4,value:values[i]==null?null:paise(values[i]!)}))});
it("copies missing balances including explicit zero, not income, linked or computed cells",()=>{
 const rows=[row("2026-10",[100,200,300,400,500,0]),row("2026-11",[null,999,null,null,null,null])];
 expect(copyMonthCells(rows,"2026-10","2026-11")).toEqual([{month:"2026-11",key:"asset:a",raw:"1"},{month:"2026-11",key:"asset:zero",raw:"0"}]);
 expect(copyMonthCells(rows,"2026-10","2026-11",true)).toHaveLength(3);
});
it("copies large safely stored balances without rounding the editable rupee text",()=>{
 const rows=[row("2026-10",[Number.MAX_SAFE_INTEGER]),row("2026-11",[null])];
 expect(copyMonthCells(rows,"2026-10","2026-11")).toEqual([{month:"2026-11",key:"asset:a",raw:"90071992547409.91"}]);
});
