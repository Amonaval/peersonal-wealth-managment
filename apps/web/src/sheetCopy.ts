import type { GridRow } from "./components/SheetGrid";
import type { CellEdit } from "./sheetModel";
import { formatRupeesDecimal } from "@wealth/domain";

/** Same-key, same-scope copy only. Never copy computed values or cash flows. */
export function copyMonthCells(rows:GridRow[],from:string,to:string,overwrite=false):CellEdit[]{
 if(from===to)return [];
 const source=rows.find(r=>r.id===from),target=rows.find(r=>r.id===to);
 if(!source||!target)return [];
 const byKey=new Map(source.cells.map(c=>[c.key,c]));
 return target.cells.flatMap(c=>{
  const s=byKey.get(c.key);
  if(!c.editable||c.key.startsWith("total:")||c.key.startsWith("flow:")||s?.value==null||s.value===c.value||(!overwrite&&c.value!==null))return [];
  return [{month:to,key:c.key,raw:formatRupeesDecimal(s.value)}];
 });
}
