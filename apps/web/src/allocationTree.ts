import { paise, type Asset, type AssetClassDef, type Paise } from "@wealth/domain";
import type { AssetLine, WealthContribution } from "@wealth/engine";

export interface AllocationNode {
  id: string;
  name: string;
  value: Paise;
  kind: "class" | "asset";
  children: AllocationNode[];
  hasNegative: boolean;
  date?: string;
  stale?: boolean;
  source?: string;
}
interface MutableNode {
  id: string;
  name: string;
  kind: AllocationNode["kind"];
  value: bigint;
  children: Map<string, MutableNode>;
  hasNegative: boolean;
  date?: string;
  stale?: boolean;
  source?: string;
}

/** Presentation-only hierarchy of the exact counted lines. Never replay or read manual marks here. */
export function allocationTree(
  lines: readonly AssetLine[],
  classes: readonly AssetClassDef[],
  assets: readonly Asset[],
  contributions: readonly WealthContribution[],
  expectedTotal: Paise,
): AllocationNode[] {
  const defs = new Map(classes.map(c=>[c.key,c]));
  const records = new Map(assets.map(a=>[a.id,a]));
  const evidence = new Map(contributions.filter(c=>c.subjectType==="asset"&&c.status==="included").map(c=>[c.subjectId,c]));
  const roots = new Map<string,MutableNode>();
  const seen = new Set<string>();
  let total = 0n;
  for (const line of lines) {
    if(seen.has(line.assetId))throw new Error("Duplicate counted asset");
    seen.add(line.assetId);
    const record=records.get(line.assetId);
    if(!record)throw new Error("Missing counted asset");
    const path:AssetClassDef[]=[];
    const visited=new Set<string>();
    let key:string|null|undefined=line.classKey;
    while(key) {
      const cls=defs.get(key);
      if(!cls||cls.deletedAt||!cls.countsTowardsNetWorth||visited.has(key))throw new Error("Invalid counted class hierarchy");
      path.unshift(cls);visited.add(key);key=cls.parentKey;
    }
    if(!path.length||path[0]!.key!==line.rootClassKey)throw new Error("Class root differs from wealth calculation");
    const value=BigInt(line.value);
    total+=value;
    let level=roots;
    for(const cls of path) {
      const id="class:"+cls.key;
      let node=level.get(id);
      if(!node){node={id,name:cls.name,kind:"class",value:0n,children:new Map(),hasNegative:false};level.set(id,node);}
      node.value+=value;
      node.hasNegative ||= value<0n;
      level=node.children;
    }
    const id="asset:"+line.assetId;
    level.set(id,{id,name:record.name,kind:"asset",value,children:new Map(),hasNegative:value<0n,
      date:line.valuationAsOf,stale:line.stale,source:evidence.get(line.assetId)?.source});
  }
  if(total!==BigInt(expectedTotal))throw new Error("Allocation total differs from recorded assets");
  function finish(nodes:Map<string,MutableNode>):AllocationNode[] {
    return [...nodes.values()].map(n=>({...n,value:paise(Number(n.value)),children:finish(n.children)}))
      .sort((a,b)=>a.value===b.value?a.name.localeCompare(b.name)||a.id.localeCompare(b.id):a.value>b.value?-1:1);
  }
  return finish(roots);
}

export function allocationLevel(roots:AllocationNode[],path:readonly string[]) {
  let nodes=roots;
  const trail:AllocationNode[]=[];
  for(const id of path){
    const node=nodes.find(n=>n.id===id&&n.kind==="class");
    if(!node)break;
    trail.push(node);nodes=node.children;
  }
  const total=paise(Number(nodes.reduce((sum,n)=>sum+BigInt(n.value),0n)));
  const sharesValid=total>0&&!nodes.some(n=>n.hasNegative);
  return {nodes,trail,total,sharesValid};
}
