import ExcelJS from "exceljs";
import JSZip from "jszip";

const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const PART = /^xl\/(?:workbook|styles|sharedStrings|worksheets\/sheet\d+)\.xml$/;

/** Normalize a root-declared SpreadsheetML prefix for ExcelJS's QName-based parser.
 * Only the spreadsheet namespace is rewritten; relationships and text values are retained.
 * Complex namespace rebinding is deliberately not supported by this compatibility fallback.
 */
export function normalizeSpreadsheetPart(xml:string):string{
 const root=/<([A-Za-z_][\w.-]*):[A-Za-z_][\w.-]*\b[^>]*>/.exec(xml);
 const prefix=root?.[1];
 if(!prefix||!root)return xml;
 const escaped=prefix.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
 const declaration=new RegExp("xmlns:"+escaped+"\\s*=\\s*([\\x22\\x27])"+MAIN.replace(/\./g,"\\.")+"\\1");
 if(!declaration.test(root[0])||/\bxmlns\s*=/.test(root[0]))return xml;
 // Reject nested prefix rebinding, default-namespace changes and prefixed attributes;
 // unprefixing attributes would change their namespace, not just their spelling.
 const body=xml.slice(root.index+root[0].length);
 if(new RegExp("\\bxmlns:"+escaped+"\\s*=").test(body)||/\bxmlns\s*=/.test(body)||new RegExp("\\s"+escaped+":[\\w.-]+\\s*=").test(xml))return xml;
 const tags=new RegExp("(<\\/?)"+escaped+":(?=[A-Za-z_])","g");
 // Skip comments, processing instructions and CDATA so their payload remains unchanged.
 return xml.replace(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<[^>]+>/g,token=>{
  if(token.startsWith("<!")||token.startsWith("<?"))return token;
  return token.replace(tags,"$1").replace(declaration,(_match:string,quote:string)=>"xmlns="+quote+MAIN+quote);
 });
}

/** First try the native parser. Retry a fresh workbook only for recognized namespace variants. */
export async function loadWorkbook(bytes:Uint8Array):Promise<ExcelJS.Workbook>{
 if(bytes.byteLength>20*1024*1024)throw new Error("Workbook exceeds the 20 MB import limit.");
 const buffer=Uint8Array.from(bytes).buffer;
 const first=new ExcelJS.Workbook();
 try{await first.xlsx.load(buffer);return first;}catch(original){
  try{
   const zip=await JSZip.loadAsync(buffer);
   let changed=false,total=0;
   for(const entry of Object.values(zip.files)){
    if(entry.dir||!PART.test(entry.name))continue;
    const xml=await entry.async("string");total+=xml.length;
    if(total>80*1024*1024)throw new Error("Workbook XML exceeds the compatibility limit.");
    const normalized=normalizeSpreadsheetPart(xml);
    if(normalized!==xml){zip.file(entry.name,normalized);changed=true;}
   }
   if(!changed)throw original;
   const retry=new ExcelJS.Workbook();
   await retry.xlsx.load(await zip.generateAsync({type:"arraybuffer"}));
   return retry;
  }catch(cause){throw new Error("Unable to parse XLSX workbook. Save as an Excel Workbook (.xlsx) and retry.",{cause});}
 }
}
