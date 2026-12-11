import { expect,it } from "vitest";
import { paise } from "@wealth/domain";
import { emptyDraftState,stageDraftOperation,undoDraftOperation } from "./sheetDrafts";
const m="2026-11";
const original=(_month:string,key:string)=>key==="asset:a"?paise(100):null;
const a={month:m,key:"asset:a",raw:"2.00"}, b={month:m,key:"asset:b",raw:"0"}, c={month:m,key:"asset:c",raw:"3"};
it("undoes a whole copy/paste operation while preserving previous drafts and known zero",()=>{
 const first=stageDraftOperation(emptyDraftState(),[a],original);
 const second=stageDraftOperation(first,[b,c],original);
 expect(second.edits).toEqual([a,b,c]);
 expect(undoDraftOperation(second)).toEqual({edits:[a],previous:null});
 expect(undoDraftOperation(first)).toEqual(emptyDraftState());
});
it("does not overwrite the undo checkpoint on a no-op and can undo a revert to original",()=>{
 const first=stageDraftOperation(emptyDraftState(),[a],original);
 expect(stageDraftOperation(first,[{...a,raw:"2"}],original)).toBe(first);
 const reverted=stageDraftOperation(first,[{...a,raw:"1.00"}],original);
 expect(reverted.edits).toEqual([]);
 expect(undoDraftOperation(reverted).edits).toEqual([a]);
});
