import { useState,useRef,type KeyboardEvent,type ClipboardEvent } from "react";
import { Button,Group,Text } from "@mantine/core";
import { Pencil } from "lucide-react";
import { Money } from "@wealth/ui";
import type { Paise } from "@wealth/domain";
import { parseSheetAmount,pasteRectangle,type CellEdit } from "../sheetModel";
export type GridCell={month:string;key:string;value:Paise|null;editable:boolean;label:string};
export type GridRow={id:string;label:string;note?:string;cells:GridCell[]};
export function SheetGrid({headers,rows,onEdit,dirty,onError,disabled=false}:{headers:string[];rows:GridRow[];onEdit:(edits:CellEdit[])=>void;dirty:Set<string>;onError:(message:string)=>void;disabled?:boolean}){
 const [active,setActive]=useState<string|null>(null),[raw,setRaw]=useState("");
 const root=useRef<HTMLDivElement>(null);
 const id=(c:GridCell)=>c.month+"|"+c.key;
 function start(c:GridCell){if(!c.editable||disabled)return;if(active&&active!==id(c)){onError("Apply or cancel the active cell first.");return;}setActive(id(c));setRaw(c.value===null?"":String(c.value/100));onError("");}
 function commit(c:GridCell){try{if(raw.trim()&&parseSheetAmount(raw)!==c.value)onEdit([{month:c.month,key:c.key,raw}]);setActive(null);onError("");return true;}catch(e){onError((e as Error).message);return false;}}
 function focus(r:number,k:number){root.current?.querySelector<HTMLButtonElement>('[data-cell="'+r+':'+k+'"]')?.focus();}
 function next(r:number,k:number,back:boolean){const width=headers.length;let pos=r*width+k+(back?-1:1);while(pos>=0&&pos<rows.length*width){const rr=Math.floor(pos/width),cc=pos%width;if(rows[rr]?.cells[cc]?.editable){requestAnimationFrame(()=>focus(rr,cc));return;}pos+=back?-1:1;}}
 function paste(e:ClipboardEvent,c:GridCell,r:number,k:number){
  if(disabled||!c.editable)return;
  if(active&&active!==id(c)){e.preventDefault();onError("Apply or cancel the active cell first.");return;}
  const text=e.clipboardData.getData("text/plain");if(!text.includes("\t")&&!text.includes("\n")&&active===id(c))return;
  e.preventDefault();
  try{const matrix=pasteRectangle(text),changes:CellEdit[]=[];
   matrix.forEach((row,ri)=>row.forEach((v,ci)=>{const target=rows[r+ri]?.cells[k+ci];if(!target)throw new Error("Paste extends outside the visible sheet.");if(!v.trim())return;if(!target.editable)throw new Error("Paste includes a read-only cell: "+target.label);if(parseSheetAmount(v)!==target.value)changes.push({month:target.month,key:target.key,raw:v});}));
   if(changes.length)onEdit(changes);setActive(null);onError("");
  }catch(err){onError((err as Error).message);}
 }
 function keyboard(e:KeyboardEvent<HTMLButtonElement>,c:GridCell,r:number,k:number){
  if(e.key==="Enter"||e.key==="F2"){e.preventDefault();start(c);}
  const direction:{[key:string]:[number,number]}={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]};
  if(direction[e.key]){e.preventDefault();const [dr,dk]=direction[e.key]!;focus(r+dr,k+dk);}
 }
 return <div ref={root} className="table-scroll monthly-sheet"><table><thead><tr><th scope="col"> </th>{headers.map((h,i)=><th key={i} scope="col">{h}</th>)}</tr></thead><tbody>
 {rows.map((row,r)=><tr key={row.id}><th scope="row">{row.label}{row.note&&<Text size="xs" c="dimmed">{row.note}</Text>}</th>{row.cells.map((c,k)=><td key={id(c)} className={dirty.has(id(c))?"sheet-dirty":undefined}>
 {active===id(c)&&c.editable?<Group gap={3} wrap="nowrap"><input autoFocus aria-label={"Edit "+c.label} className="sheet-input" inputMode="decimal" value={raw} onFocus={e=>e.currentTarget.select()} onChange={e=>setRaw(e.currentTarget.value)} onPaste={e=>paste(e,c,r,k)} onKeyDown={e=>{
 if(e.key==="Escape"){e.preventDefault();setActive(null);requestAnimationFrame(()=>focus(r,k));}
 if(e.key==="Enter"||e.key==="Tab"){e.preventDefault();if(commit(c)){if(e.key==="Tab")next(r,k,e.shiftKey);else requestAnimationFrame(()=>focus(r,k));}}
 }}/><Button size="compact-xs" onClick={()=>{if(commit(c))requestAnimationFrame(()=>focus(r,k));}}>Apply</Button><Button variant="subtle" size="compact-xs" onClick={()=>{setActive(null);requestAnimationFrame(()=>focus(r,k));}}>Cancel</Button></Group>:
 <button type="button" data-cell={r+":"+k} className="sheet-cell" aria-label={c.label+(c.editable?", editable":", read only")} aria-disabled={disabled||!c.editable} onDoubleClick={()=>start(c)} onClick={()=>{if(window.matchMedia("(pointer: coarse)").matches)start(c);}} onKeyDown={e=>keyboard(e,c,r,k)} onPaste={e=>paste(e,c,r,k)}>{c.value===null?"—":<Money value={c.value}/>}</button>}
 {c.editable&&active!==id(c)&&<button className="sheet-pencil" type="button" disabled={disabled} aria-label={"Edit "+c.label} onClick={()=>start(c)}><Pencil size={13}/></button>}
 </td>)}</tr>)}
 </tbody></table></div>;
}
