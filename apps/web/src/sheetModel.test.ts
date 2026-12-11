import { expect,it } from "vitest";
import { paise,type MonthlyObservation } from "@wealth/domain";
import { historicalView,pasteRectangle,latestObservations } from "./sheetModel";
const row=(id:string,value:number,extra:Partial<MonthlyObservation>={}):MonthlyObservation=>({id,version:1,createdAt:"2026-12-11T00:00:00Z",updatedAt:"2026-12-11T00:00:00Z",month:"2026-11",subjectKey:"asset:a",name:"Savings",kind:"asset",classKey:"cash",value:paise(value),...extra});
it("historical revision replaces prior value and category override never adds twice",()=>{
 const a=row("a",100),b=row("b",200,{supersedesId:"a"}),c=row("c",300,{kind:"category",subjectKey:"category:cash"});
 expect(latestObservations([a,b],"2026-11").get("asset:a")?.value).toBe(200);
 expect(historicalView(undefined,[a,b,c],"2026-11").netWorth).toBe(300);
 expect(historicalView(undefined,[a,b],"2026-10").hasAssets).toBe(false);
});
it("rejects conflicting revision tips and malformed rectangular paste",()=>{
 expect(()=>latestObservations([row("a",1),row("b",2)],"2026-11")).toThrow();
 expect(pasteRectangle("100\t200\r\n0\t300")).toEqual([["100","200"],["0","300"]]);
 expect(()=>pasteRectangle("1\t2\n3")).toThrow();
});
