import type { Page } from "@playwright/test";

const direct:Record<string,string> = {
  "Assets & liabilities":"registry","Investments":"investments","Financial planning":"financial_planning","Wealth history":"history","Monthly Wealth Book":"monthly_book",
  "Asset intelligence":"asset_intelligence","Retirement & FIRE":"retirement","Portfolio intelligence":"portfolio",
  "Ownership":"ownership","Backup & export":"backup","Settings":"settings","Guide & What's new":"guide",
};
const parents:Record<string,string> = {
  "Assets & liabilities":"My Money","Investments":"My Money","Financial planning":"My Money","Wealth history":"My Money","Monthly Wealth Book":"My Money",
  "Asset intelligence":"Explore","Retirement & FIRE":"Explore","Portfolio intelligence":"Explore",
  "Ownership":"More","Backup & export":"More","Settings":"More","Guide & What's new":"More",
};

/** Exercise the same four destinations as a real user, not a hidden test route. */
export async function navigate(page:Page,name:string) {
  const primary=page.getByRole("navigation",{name:"Primary navigation"});
  if(name==="Overview"||name==="Home"){await primary.getByRole("button",{name:"Home",exact:true}).click();return;}
  const shortcut=primary.getByTestId("direct-"+direct[name]);
  if(await shortcut.isVisible()){await shortcut.click();return;}
  const parent=parents[name];
  if(!parent)throw new Error("Unknown destination: "+name);
  const disclosure=primary.getByRole("button",{name:"Expand "+parent,exact:true});
  if(await disclosure.isVisible()){await disclosure.click();await shortcut.click();return;}
  await primary.getByRole("button",{name:parent,exact:true}).click();
  await page.getByRole("button",{name,exact:true}).click();
}
export async function openGroup(page:Page,name:"Home"|"My Money"|"Explore"|"More") {
  await page.getByRole("navigation",{name:"Primary navigation"}).getByRole("button",{name,exact:true}).click();
}

/** Legacy analytical journeys run for a user who previously opted in; the
 * dedicated settings test exercises the real opt-in and opt-out actions. */
export async function optedInTools(page:Page){
 await page.addInitScript(()=>{
   const key="wealthos.advanced-tools"+(new URLSearchParams(location.search).get("playground")==="1"?".playground":"");
   if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify({master:true}));
 });
}
