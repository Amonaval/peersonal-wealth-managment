import type { Page } from "@playwright/test";

const parents:Record<string,string> = {
  "Assets & liabilities":"My Money","Investments":"My Money","Financial planning":"My Money","Wealth history":"My Money",
  "Asset intelligence":"Explore","Retirement & FIRE":"Explore","Portfolio intelligence":"Explore",
  "Ownership":"More","Backup & export":"More","Settings":"More","Guide & What's new":"More",
};

/** Exercise the same four destinations as a real user, not a hidden test route. */
export async function navigate(page:Page,name:string) {
  const primary=page.getByRole("navigation",{name:"Primary navigation"});
  if(name==="Overview"||name==="Home"){await primary.getByRole("button",{name:"Home",exact:true}).click();return;}
  const parent=parents[name];
  if(!parent)throw new Error("Unknown destination: "+name);
  await primary.getByRole("button",{name:parent,exact:true}).click();
  await page.getByRole("button",{name,exact:true}).click();
}
export async function openGroup(page:Page,name:"Home"|"My Money"|"Explore"|"More") {
  await page.getByRole("navigation",{name:"Primary navigation"}).getByRole("button",{name,exact:true}).click();
}
