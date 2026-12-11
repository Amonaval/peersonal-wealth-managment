import ExcelJS from "exceljs";
import JSZip from "jszip";

// JSZip documents browser streams, but its bundled types omit this method.
declare module "jszip" {
  interface JSZipObject {
    internalStream(type: "uint8array"): JSZip.JSZipStreamHelper<Uint8Array>;
  }
}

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

export const MAX_WORKBOOK_SIZE = 20 * 1024 * 1024;
const MAX_EXPANDED_SIZE = 64 * 1024 * 1024;
const MAX_PART_SIZE = 24 * 1024 * 1024;
const MAX_ENTRIES = 1000;

/** Validate decompressed sizes before either path hands the archive to ExcelJS. */
async function verifyWorkbookSize(zip: JSZip): Promise<void> {
  const entries = Object.values(zip.files);
  if (entries.length > MAX_ENTRIES) throw new Error("Workbook contains too many archive entries.");
  let total = 0;
  for (const entry of entries) {
    if (entry.dir) continue;
    let partSize = 0;
    await new Promise<void>((resolve, reject) => {
      const stream = entry.internalStream("uint8array");
      stream.on("data", chunk => {
        partSize += chunk.byteLength;
        total += chunk.byteLength;
        if (partSize > MAX_PART_SIZE || total > MAX_EXPANDED_SIZE) {
          stream.pause();
          reject(new Error("Workbook exceeds the expanded archive size limit."));
        }
      }).on("error", reject).on("end", resolve).resume();
    });
  }
}

export async function openWorkbookArchive(buffer: ArrayBuffer | Uint8Array): Promise<JSZip> {
  if (buffer.byteLength > MAX_WORKBOOK_SIZE) throw new Error("Workbook exceeds the 20 MB import limit.");
  let zip: JSZip;
  try { zip = await JSZip.loadAsync(buffer); }
  catch (cause) { throw new Error("Unable to open XLSX archive. Choose a valid Excel Workbook (.xlsx).", { cause }); }
  await verifyWorkbookSize(zip);
  return zip;
}

/** First try the native parser. Retry a fresh workbook for recognized namespace variants. */
export async function loadWorkbook(bytes: Uint8Array): Promise<ExcelJS.Workbook> {
  const zip = await openWorkbookArchive(bytes);
  const buffer = Uint8Array.from(bytes).buffer;
  const first = new ExcelJS.Workbook();
  try {
    await first.xlsx.load(buffer);
    if (!first.worksheets.length) throw new Error("Workbook has no worksheets.");
    return first;
  } catch (original) {
    try {
      let changed = false;
      for (const entry of Object.values(zip.files)) {
        if (entry.dir || !PART.test(entry.name)) continue;
        const xml = await entry.async("string");
        const normalized = normalizeSpreadsheetPart(xml);
        if (normalized === xml) continue;
        zip.file(entry.name, normalized);
        changed = true;
      }
      if (!changed) throw original;
      const retry = new ExcelJS.Workbook();
      await retry.xlsx.load(await zip.generateAsync({ type: "arraybuffer" }));
      if (!retry.worksheets.length) throw original;
      return retry;
    } catch (cause) {
      throw new Error("Unable to parse XLSX workbook. Save as an Excel Workbook (.xlsx) and retry.", { cause });
    }
  }
}
