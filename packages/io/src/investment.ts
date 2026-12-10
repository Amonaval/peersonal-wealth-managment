import { loadWorkbook, MAX_WORKBOOK_SIZE } from "./workbook";
import { parseCsv, toCsv } from "./csv";
import { parseUnits, parseRupeesString, paise, isInvestmentDate, type InvestmentEventKind } from "@wealth/domain";
import type { EventDraft } from "@wealth/data";

export const INVESTMENT_HEADERS=["externalId","date","kind","quantity","gross","charges","sequence"] as const;
export type InvestmentColumn=typeof INVESTMENT_HEADERS[number];
export type ColumnMapping=Record<InvestmentColumn,string>;
export const DEFAULT_MAPPING:ColumnMapping=Object.fromEntries(INVESTMENT_HEADERS.map(h=>[h,h])) as ColumnMapping;
export function investmentTemplate(){return toCsv([ [...INVESTMENT_HEADERS],["demo-buy","2026-01-01","buy","10","1000","5","1"],["demo-sell","2026-02-01","sell","2","240","1","1"] ]);}
export async function readInvestmentFile(fileName:string,bytes:Uint8Array):Promise<string[][]>{
  if(bytes.length>MAX_WORKBOOK_SIZE)throw new Error("Investment file exceeds the 20 MB import limit.");
  if(fileName.toLowerCase().endsWith(".csv"))return parseCsv(new TextDecoder().decode(bytes));
  if(!fileName.toLowerCase().endsWith(".xlsx"))throw new Error("Choose CSV or XLSX.");
  const wb=await loadWorkbook(bytes);
  const sheet=wb.worksheets[0];if(!sheet)throw new Error("Workbook has no sheets.");
  const rows:string[][]=[];
  sheet.eachRow({includeEmpty:false},row=>{
    const cells:string[]=[];
    for(let i=1;i<=row.cellCount;i++){
      const v=row.getCell(i).value;
      if(v instanceof Date)cells.push(v.toISOString().slice(0,10));
      else if(v===null||v===undefined)cells.push("");
      else if(typeof v==="string"||typeof v==="number")cells.push(String(v));
      else throw new Error("Use plain values, not formulas or rich cells, in the investment sheet.");
    }
    rows.push(cells);
  });
  return rows;
}
export function previewInvestmentRows(rows:string[][],mapping:ColumnMapping,accountId:string,instrumentId:string,source:string){
  const header=rows[0]?.map(h=>h.trim())??[];
  if(header.some(h=>!h)||new Set(header).size!==header.length)throw new Error("Blank or duplicate column headers.");
  if(new Set(Object.values(mapping)).size!==INVESTMENT_HEADERS.length)throw new Error("Map each field to a distinct column.");
  for(const h of INVESTMENT_HEADERS)if(!header.includes(mapping[h]))throw new Error("Missing mapped column: "+h);
  const drafts:EventDraft[]=[],errors:string[]=[];
  const ids=new Set<string>();
  for(const [i,row] of rows.slice(1).entries()){
    if(row.every(c=>!c.trim()))continue;
    try{
      const get=(h:InvestmentColumn)=>(row[header.indexOf(mapping[h])]??"").trim();
      const kind=get("kind").toLowerCase() as InvestmentEventKind;
      if(!["buy","sell","opening","dividend","fee"].includes(kind))throw new Error("Unsupported import kind. Record corporate actions/transfers manually.");
      const externalId=get("externalId"),date=get("date");
      if(!externalId||ids.has(externalId)||!isInvestmentDate(date))throw new Error("Missing/duplicate ID or invalid date.");
      ids.add(externalId);
      const gross=parseRupeesString(get("gross")),charges=parseRupeesString(get("charges")||"0");
      const sequence=Number(get("sequence"));
      if(gross===null||gross<0||charges===null||charges<0||!get("sequence")||!Number.isSafeInteger(sequence)||sequence<0)throw new Error("Invalid gross, charges or sequence.");
      drafts.push({accountId,instrumentId,externalId,date,kind,units:parseUnits(get("quantity")||"0"),gross:paise(gross),charges:paise(charges),sequence,source});
    }catch(e){errors.push("Data row "+(i+2)+": "+(e as Error).message);}
  }
  return {drafts,errors};
}
