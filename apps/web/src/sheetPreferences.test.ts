import { expect,it } from "vitest";
import { defaultSheetPreferences,parseSheetPreferences } from "./sheetPreferences";
it("restores independent detail layouts and rejects invalid or duplicate keys",()=>{
 const settings={detail:"accounts",orientation:"assets",showExtra:true,columns:{accounts:["asset:a","asset:a","category:cash","liability:captured-total"],category:["category:cash","asset:a"]}};
 expect(parseSheetPreferences(JSON.stringify(settings))).toEqual({detail:"accounts",orientation:"assets",showExtra:true,columns:{accounts:["asset:a"],category:["category:cash"]}});
 expect(parseSheetPreferences("{broken")).toEqual(defaultSheetPreferences());
 expect(parseSheetPreferences(JSON.stringify({detail:"invalid",orientation:"invalid",columns:{accounts:[]}}))).toEqual({...defaultSheetPreferences(),columns:{category:null,accounts:[]}});
});
