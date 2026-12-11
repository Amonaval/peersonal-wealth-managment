import { expect,it } from "vitest";
import { paise } from "@wealth/domain";
import { prepareExpenseBreakdown } from "./monthlyBook";
const parts=[{category:"Food",raw:"20"},{category:"Travel",raw:"10"}];
it("requires reconciled totals and never replaces detailed expenses",()=>{
 expect(prepareExpenseBreakdown(parts,{rows:[],value:paise(3000),editable:true})).toEqual([{category:"Food",amount:2000},{category:"Travel",amount:1000}]);
 expect(()=>prepareExpenseBreakdown(parts,{rows:[],value:paise(4000),editable:true})).toThrow(/add up/);
 expect(()=>prepareExpenseBreakdown(parts,{rows:[],value:paise(3000),editable:false})).toThrow(/Detailed/);
 expect(()=>prepareExpenseBreakdown([...parts,{category:"food",raw:"0"}],{rows:[],value:null,editable:true})).toThrow(/distinct/);
});
