import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ActionIcon, Alert, AppShell, Button, Drawer, Group, Modal, NavLink, Paper, ScrollArea, SimpleGrid, Stack, Text, Title, Tooltip, UnstyledButton, useMantineColorScheme } from "@mantine/core";
import { ArrowLeft, ChevronRight, ChevronDown, Home, Wallet, Compass, Menu, ChartNoAxesCombined, ChartPie, History as HistoryIcon, Users, Database, BookOpen, Sun, Moon, ShieldCheck, Eye, EyeOff, Building2, Settings as SettingsIcon, CalendarRange, Flag } from "lucide-react";
import { FirstValue } from "./screens/FirstValue";
import { firstRunState, readWelcomeDismissed, writeWelcomeDismissed } from "./firstRun";
import { ScenarioPreferences,useToolVisibility } from "./components/ScenarioControls";
import type { AssetClassDef } from "@wealth/domain";
import { MoneyPrivacy } from "@wealth/ui";
import { Overview } from "./screens/Overview";
import type { AssetScenario } from "./screens/AssetIntelligence";
import type { CashFlowView,PlanningTab } from "./screens/FinancialPlanning";
import { today } from "./wealth";
import { AppUpdate } from "./components/AppUpdate";
import { resetExample } from "./db";
import { exampleMonth, isPlayground, personalUrl, personalWelcomeUrl, playgroundUrl, playgroundStartsAtHome } from "./playground";
import { Playground, PlaygroundHint, type Activity } from "./components/Playground";
import "./workspace.css";

const Registry = lazy(()=>import("./screens/Registry").then(m=>({default:m.Registry})));
const Investments = lazy(()=>import("./screens/Investments").then(m=>({default:m.Investments})));
const Portfolio = lazy(()=>import("./screens/Portfolio").then(m=>({default:m.Portfolio})));
const MonthlyBook = lazy(()=>import("./screens/MonthlyBook").then(m=>({default:m.MonthlyBook})));
const History = lazy(()=>import("./screens/History").then(m=>({default:m.History})));
const AssetIntelligence = lazy(()=>import("./screens/AssetIntelligence").then(m=>({default:m.AssetIntelligence})));
const FinancialPlanning = lazy(()=>import("./screens/FinancialPlanning").then(m=>({default:m.FinancialPlanning})));
const Retirement = lazy(()=>import("./screens/Retirement").then(m=>({default:m.Retirement})));
const Ownerships = lazy(()=>import("./screens/Ownerships").then(m=>({default:m.Ownerships})));
const Backup = lazy(()=>import("./screens/Backup").then(m=>({default:m.Backup})));
const Settings = lazy(()=>import("./components/ScenarioControls").then(m=>({default:m.Settings})));

const primary = [
  {key:"overview",label:"Home",Icon:Home},
  {key:"money",label:"My Money",Icon:Wallet},
  {key:"explore",label:"Explore",Icon:Compass},
  {key:"more",label:"More",Icon:Menu},
] as const;
const destinations = [
  {key:"registry",parent:"money",label:"Assets & liabilities",title:"What I own and owe",description:"Bank balances, deposits, property and loans.",Icon:Wallet},
  {key:"investments",parent:"money",label:"Investments",title:"My investment records",description:"Accounts, holdings and transactions.",Icon:ChartNoAxesCombined},
  {key:"financial_planning",parent:"money",label:"Financial planning",title:"Income, spending and budget",description:"Record money in and out, budgets and insurance policies.",Icon:CalendarRange},
  {key:"monthly_book",parent:"money",label:"Monthly Wealth Book",title:"Review my month",description:"Update balances, income and expenses in one sheet.",Icon:CalendarRange},
  {key:"history",parent:"money",label:"Wealth history",title:"How my money changes",description:"Save dated balances and see progress.",Icon:HistoryIcon},
  {key:"asset_intelligence",parent:"explore",label:"Asset intelligence",title:"Should I buy, rent or invest in property?",description:"Compare home, loan, deposit and gold scenarios.",Icon:Building2},
  {key:"retirement",parent:"explore",label:"Retirement & FIRE",title:"When could I stop working?",description:"Explore retirement and phased financial freedom.",Icon:Flag},
  {key:"portfolio",parent:"explore",label:"Portfolio intelligence",title:"Understand my investments in detail",description:"Review returns, prices and linked holdings.",Icon:ChartPie},
  {key:"ownership",parent:"more",label:"Ownership",title:"Family and ownership",description:"Manage whose money and property is recorded.",Icon:Users},
  {key:"backup",parent:"more",label:"Backup & export",title:"Keep a copy of my data",description:"Export, import or restore local financial records.",Icon:Database},
  {key:"settings",parent:"more",label:"Settings",title:"Make Swadhan yours",description:"Manage optional tools and preferences.",Icon:SettingsIcon},
  {key:"guide",parent:"more",label:"Guide & What's new",title:"Help and updates",description:"Learn how the app works.",Icon:BookOpen},
] as const;
type Primary = typeof primary[number]["key"];
type Destination = typeof destinations[number]["key"];
type Tab = Primary | Destination | "playground" | "welcome";
type NavigationTarget = Tab | "monthly_budget" | "actual_transactions" | "monthly_review" | "resilience";
const headings = {money:"My Money",explore:"Explore your possibilities",more:"More"} as const;
const introductions = {
  money:"Keep your financial picture up to date, in one place.",
  explore:"Start with a question. Explore possibilities without changing your records.",
  more:"Manage your data, preferences and help.",
} as const;

export function App() {
  return <ScenarioPreferences>{isPlayground ? <Workspace canStart={false}/> : <PersonalWorkspace/>}</ScenarioPreferences>;
}

function PersonalWorkspace() {
  const state = useLiveQuery(firstRunState);
  const [dismissed,setDismissed] = useState(readWelcomeDismissed);
  const [entry,setEntry]=useState<"overview"|"explore"|"welcome">(()=>new URLSearchParams(window.location.search).get("view")==="welcome"?"welcome":"overview");
  const [setupMode,setSetupMode]=useState<"welcome"|"personal">("welcome");
  useEffect(()=>{
    const url=new URL(window.location.href);
    if(url.searchParams.get("view")==="welcome"){url.searchParams.delete("view");window.history.replaceState(window.history.state,"",url);}
  },[]);
  function finish(){setEntry("overview");writeWelcomeDismissed(true);setDismissed(true);}
  function explore(){setEntry("explore");writeWelcomeDismissed(true);setDismissed(true);window.scrollTo(0,0);}
  function reopen(personal=false){setSetupMode(personal?"personal":"welcome");writeWelcomeDismissed(false);setDismissed(false);}
  if(!state)return <Text role="status" p="xl">Opening your private workspace…</Text>;
  if(state.empty&&!dismissed)return <main className="first-run-page"><FirstValue classes={state.classes} initialMode={setupMode} onExit={finish} onExplore={explore}/></main>;
  return <Workspace canStart={state.empty} classes={state.classes} onStart={()=>reopen()} onStartPersonal={()=>reopen(true)} initialTab={entry}/>;
}

function Workspace({canStart,classes=[],onStart,onStartPersonal,initialTab="overview"}:{canStart:boolean;classes?:AssetClassDef[];onStart?:()=>void;onStartPersonal?:()=>void;initialTab?:"overview"|"explore"|"welcome"}){
  const [tab,setTab]=useState<Tab>(isPlayground?(playgroundStartsAtHome?"overview":"playground"):initialTab);
  const [reviewOnEntry,setReviewOnEntry]=useState(false);
  const [scenario,setScenario]=useState<AssetScenario>("property");
  const [planningTab,setPlanningTab]=useState<PlanningTab>("cashflow");
  const [cashFlowView,setCashFlowView]=useState<CashFlowView>({month:today().slice(0,7)});
  const [privateMode,setPrivateMode]=useState(initialTab==="welcome");
  const [menuOpened,setMenuOpened]=useState(false);
  const [expandedGroup,setExpandedGroup]=useState<Exclude<Primary,"overview">|null>(initialTab==="explore"?"explore":"money");
  const confirmLeaveBook = useRef<(() => boolean) | null>(null);
  const [activity,setActivity]=useState<Activity>();
  const [complete,setComplete]=useState(false);
  const [resetOpen,setResetOpen]=useState(false);
  const [resetting,setResetting]=useState(false);
  const [resetError,setResetError]=useState("");
  const resetInProgress=useRef(false);
  const {enabled,assetScenarios,explore:advanced}=useToolVisibility();
  const visibleDestination=(key:Destination)=>key==="asset_intelligence"?assetScenarios.length>0:key==="retirement"?enabled("retirement"):key==="portfolio"?enabled("portfolio"):true;
  const availablePrimary=primary.filter(item=>advanced||item.key!=="explore");
  const availableDestinations=destinations.filter(item=>(!isPlayground||item.key!=="backup")&&visibleDestination(item.key));
  function startActivity(next:Activity){
    if(!go(next==="ownership"?"overview":"monthly_book"))return;
    setActivity(next);
    setComplete(false);
  }
  async function reset(){
    if(resetInProgress.current)return;
    resetInProgress.current=true;
    setResetting(true);
    setResetError("");
    try {
      await resetExample();
      setActivity(undefined);
      setComplete(false);
      setCashFlowView({month:today().slice(0,7)});
      setTab("playground");
      setResetOpen(false);
    } catch {
      setResetError("Could not reset the sample. Close other sample tabs and try again.");
    } finally {
      resetInProgress.current=false;
      setResetting(false);
    }
  }
  const {colorScheme,toggleColorScheme}=useMantineColorScheme();
  const destination=destinations.find(n=>n.key===tab);
  const active=destination?.parent??tab;
  const blocked=(target:Tab)=>((target==="explore"&&!advanced)||destinations.some(n=>n.key===target&&!visibleDestination(n.key)))||(isPlayground&&(target==="backup"||target==="welcome"))||privateMode&&destinations.some(n=>n.key===target)&&!["history","guide","settings"].includes(target);
  function go(target:NavigationTarget,context:{scenario?:AssetScenario;month?:string}={}){
    const t:Tab=target==="monthly_budget"||target==="actual_transactions"||target==="resilience"?"financial_planning":target==="monthly_review"?"monthly_book":target;
    if((target==="resilience"&&!enabled("resilience"))||blocked(t)||tab==="monthly_book"&&t!==tab&&confirmLeaveBook.current?.()===false)return false;
    setReviewOnEntry(target==="monthly_review");
    if(t==="financial_planning")setPlanningTab(target==="resilience"?"protection":"cashflow");
    if(t==="asset_intelligence")setScenario(context.scenario&&assetScenarios.includes(context.scenario)?context.scenario:assetScenarios[0]??"property");
    if(target==="monthly_budget"||target==="actual_transactions")setCashFlowView({mode:target==="monthly_budget"?"monthly_plan":"actual",month:context.month??today().slice(0,7)});
    if(t!==tab){setActivity(undefined);setComplete(false);}
    const group=destinations.find(d=>d.key===t)?.parent??t;
    if(group==="money"||group==="explore"||group==="more")setExpandedGroup(group);
    setMenuOpened(false);setTab(t);window.scrollTo(0,0);
    return true;
  }
  function navItem(n:typeof primary[number]){
    return <NavLink key={n.key} component="button" type="button" label={n.label}
      leftSection={<n.Icon size={20} strokeWidth={1.8}/>} active={active===n.key}
      aria-current={tab===n.key?"page":undefined} data-primary="true" onClick={()=>go(n.key)} className="workspace-link primary-link"/>;
  }
  function directItem(n:typeof destinations[number]){
    const label=n.key==="financial_planning"?"Income & spending":n.key==="asset_intelligence"?assetScenarios.length===4?"Home, loans & deposits":"Asset comparisons":n.key==="retirement"?"Retirement":n.label;
    return <NavLink key={n.key} component="button" type="button" label={label}
      aria-label={"Open "+label+(label!==n.label?" ("+n.label+")":"")}
      data-testid={"direct-"+n.key} leftSection={<n.Icon size={16} strokeWidth={1.7}/>}
      active={tab===n.key} aria-current={tab===n.key?"page":undefined}
      disabled={blocked(n.key)} aria-disabled={blocked(n.key)||undefined} onClick={()=>go(n.key)} className="workspace-link child-link"/>;
  }
  function groupedMenu(prefix:string){
    return <Stack gap={6}>{availablePrimary.map(n=>{
      const expanded=expandedGroup===n.key;
      const panelId=prefix+"-"+n.key;
      return <div key={n.key}>
        <Group gap={2} wrap="nowrap" className="menu-group-heading">
          <div style={{flex:1,minWidth:0}}>{navItem(n)}</div>
          {n.key!=="overview"&&<ActionIcon variant="subtle" color="gray" size="lg" className="menu-disclosure"
            aria-label={(expanded?"Collapse ":"Expand ")+n.label} aria-expanded={expanded} aria-controls={panelId}
            onClick={()=>setExpandedGroup(v=>v===n.key?null:n.key as Exclude<Primary,"overview">)}>
            {expanded?<ChevronDown size={18}/>:<ChevronRight size={18}/>}
          </ActionIcon>}
        </Group>
        {n.key!=="overview"&&<div id={panelId} hidden={!expanded}>
          {expanded&&<Stack gap={1} className="menu-children">{availableDestinations.filter(d=>d.parent===n.key).map(directItem)}</Stack>}
        </div>}
      </div>;
    })}</Stack>;
  }
  function hub(parent:Exclude<Primary,"overview">){
    return <Stack gap="lg" className="hub-page">
      <div><Title order={2}>{headings[parent]}</Title><Text c="dimmed" mt={4}>{introductions[parent]}</Text></div>
      {parent==="explore"&&(enabled("fixed")||enabled("prepay"))&&<Stack gap="sm">
        <Text fw={600} size="sm">Start with a question</Text>
        <SimpleGrid cols={{base:1,sm:2}} spacing="md">
          {enabled("fixed")&&<Paper withBorder radius="lg" p="md"><Stack gap="xs"><Wallet size={23} className="destination-icon" aria-hidden="true"/><Title order={3} size="h5">How much will my FD grow?</Title><Text c="dimmed" size="sm">See how interest, time and assumed taxes affect your savings.</Text><Button variant="light" disabled={blocked("asset_intelligence")} rightSection={<ChevronRight size={16}/>} onClick={()=>go("asset_intelligence",{scenario:"fixed"})}>Explore my deposit</Button></Stack></Paper>}
          {enabled("prepay")&&<Paper withBorder radius="lg" p="md"><Stack gap="xs"><Building2 size={23} className="destination-icon" aria-hidden="true"/><Title order={3} size="h5">Repay my loan or invest?</Title><Text c="dimmed" size="sm">Compare using the same extra money to reduce a loan or invest.</Text><Button variant="light" disabled={blocked("asset_intelligence")} rightSection={<ChevronRight size={16}/>} onClick={()=>go("asset_intelligence",{scenario:"prepay"})}>Compare my options</Button></Stack></Paper>}
        </SimpleGrid>
        <Text fw={600} size="sm" mt="sm">More ways to explore</Text>
      </Stack>}
      <SimpleGrid cols={{base:1,md:2}} spacing="md">
        {availableDestinations.filter(n=>n.parent===parent).map(n=><Paper key={n.key} withBorder radius="lg" p="md" className="destination-card">
          <Group align="start" wrap="nowrap"><n.Icon size={22} className="destination-icon" aria-hidden="true"/>
            <Stack gap={6} style={{flex:1,minWidth:0}}>
              <Text fw={650}>{n.key==="asset_intelligence"&&!enabled("property")?"Compare financial decisions":n.title}</Text><Text size="sm" c="dimmed">{n.key==="asset_intelligence"?"Use your enabled read-only comparison tools.":n.description}</Text>
              <Button variant="subtle" size="sm" justify="space-between" rightSection={<ChevronRight size={16}/>}
                disabled={blocked(n.key)} onClick={()=>go(n.key)}>{n.label}</Button>
            </Stack>
          </Group>
        </Paper>)}
      </SimpleGrid>
      {privateMode&&<Text size="sm" c="dimmed">Show balances to use tools that access financial records.</Text>}
    </Stack>;
  }
  return <AppShell header={{height:64}} navbar={{width:216,breakpoint:"sm",collapsed:{mobile:true}}} padding={{base:"md",lg:"xl"}} transitionDuration={0}>
      <AppShell.Header className="workspace-header"><Group h="100%" px={{base:"md",sm:"lg"}} justify="space-between" wrap="nowrap">
        <Group gap="sm" wrap="nowrap"><ActionIcon hiddenFrom="sm" variant="subtle" size="lg" aria-label="Open all pages" aria-expanded={menuOpened} onClick={()=>setMenuOpened(true)}><Menu size={22}/></ActionIcon>{isPlayground?<Group gap="xs" wrap="nowrap"><img src="/icon.svg" width={36} height={36} alt="" aria-hidden="true"/><Title order={1} size="h3" className="brand-word" aria-label="Swadhan">swadhan<span>.</span></Title></Group>:<Title order={1} size="h3" aria-label="Swadhan"><UnstyledButton className="welcome-brand-button" aria-label="Open Swadhan welcome" onClick={()=>go("welcome")}><Group component="span" gap="xs" wrap="nowrap"><img src="/icon.svg" width={36} height={36} alt="" aria-hidden="true"/><span className="welcome-brand-label"><span className="brand-word">swadhan<span>.</span></span><span className="welcome-brand-caption">Welcome</span></span></Group></UnstyledButton></Title>}
          <Text visibleFrom="md" size="sm" c="dimmed" ml="md">{primary.find(n=>n.key===active)?.label}{destination?" / "+destination.label:""}</Text>
        </Group>
        <Group gap="xs" wrap="nowrap"><Text visibleFrom="md" size="xs" c="teal" className="local-status"><ShieldCheck size={14}/> {isPlayground?"Sample workspace":"Private & local"}</Text>
          <Button variant="subtle" size="compact-sm" leftSection={privateMode?<Eye size={16}/>:<EyeOff size={16}/>} aria-pressed={privateMode}
            onClick={()=>{if(tab==="welcome"||privateMode||go("overview"))setPrivateMode(v=>!v);}}>{privateMode?"Show balances":"Hide balances"}</Button>
          <Tooltip label="Switch appearance"><ActionIcon variant="subtle" size="lg" aria-label="Switch appearance" onClick={()=>toggleColorScheme()}>{colorScheme==="dark"?<Sun size={19}/>:<Moon size={19}/>}</ActionIcon></Tooltip>
        </Group>
      </Group></AppShell.Header>
      <AppShell.Navbar p="md" className="workspace-nav" visibleFrom="sm">
        <AppShell.Section grow component={ScrollArea} type="auto"><nav aria-label="Primary navigation">{groupedMenu("sidebar")}</nav></AppShell.Section>
        <div className="sidebar-bottom"><ShieldCheck size={18}/><div><strong>Local workspace</strong><Text size="xs" c="dimmed">Your data stays on this device</Text></div></div>
      </AppShell.Navbar>
      <MoneyPrivacy.Provider value={privateMode}>
        <AppShell.Main className="workspace-main"><div className="workspace-content consumer-content"><AppUpdate canReload={()=>tab!=="monthly_book"||confirmLeaveBook.current?.()!==false}/>
          {isPlayground&&<Paper withBorder p="sm" mb="md">
            <Group justify="space-between" gap="xs">
              <div><Text fw={600} size="sm">Sample workspace</Text><Text size="xs" c="dimmed">Fictional Rao family · separate from your records</Text></div>
              <Group gap="xs">
                {tab!=="playground"&&<Button variant="subtle" size="compact-sm" onClick={()=>go("playground")}>Playground</Button>}
                <Button variant="subtle" size="compact-sm" onClick={()=>{
                  if(tab==="monthly_book"&&confirmLeaveBook.current?.()===false)return;
                  setResetError("");setResetOpen(true);
                }}>Reset example</Button>
                <Button component="a" href={personalWelcomeUrl} variant="subtle" size="compact-sm" onClick={e=>{if(tab==="monthly_book"&&confirmLeaveBook.current?.()===false)e.preventDefault();}}>Back to Welcome</Button>
                <Button component="a" href={personalUrl} variant="default" size="compact-sm">Exit playground</Button>
              </Group>
            </Group>
          </Paper>}
          {activity&&!privateMode&&<PlaygroundHint activity={activity} complete={complete}/>}
          {privateMode&&<Text role="status" c="dimmed" size="sm" mb="md">Balance masking is on. This is not an app lock.</Text>}
          {destination&&<Button variant="subtle" size="sm" mb="md" leftSection={<ArrowLeft size={16}/>} onClick={()=>go(destination.parent)}>Back to {primary.find(n=>n.key===destination.parent)?.label}</Button>}
          <Suspense fallback={<Text role="status">Opening screen…</Text>}>
            {tab==="playground"&&<Playground onStart={startActivity} onExplore={()=>go("overview")}/>}
            {tab==="welcome"&&<FirstValue classes={classes} embedded existing={!canStart} masked={privateMode} onStartPersonal={onStartPersonal} onExit={()=>go("overview")} onExplore={()=>go("explore")} onToggleMask={()=>setPrivateMode(v=>!v)} onReset={!privateMode&&!canStart?()=>go("backup"):undefined}/>}
            {tab==="overview"&&<Overview onNavigate={go} onStart={canStart&&!privateMode?onStart:undefined}
              onOwnershipChange={activity==="ownership"?(id)=>setComplete(Boolean(id)):undefined}/>}
            {tab==="money"&&hub("money")}{advanced&&tab==="explore"&&hub("explore")}{tab==="more"&&hub("more")}
            {tab==="registry"&&<Registry onImport={isPlayground?undefined:()=>go("backup")}/> }{tab==="investments"&&<Investments/>}{enabled("portfolio")&&tab==="portfolio"&&<Portfolio/>}
            {tab==="monthly_book"&&<MonthlyBook initialReview={reviewOnEntry} confirmLeave={confirmLeaveBook} onRecords={()=>go("registry")} onFlows={month=>go("actual_transactions",{month})}
              onSave={activity==="monthly"?edits=>{if(edits.some(edit=>edit.month===exampleMonth&&edit.key==="category:cash"))setComplete(true);}:undefined}/>}{tab==="history"&&<History/>}{assetScenarios.length>0&&tab==="asset_intelligence"&&<AssetIntelligence key={scenario} initialScenario={scenario} allowedScenarios={assetScenarios}/>}
            {tab==="financial_planning"&&<FinancialPlanning planningTab={planningTab} onPlanningTabChange={setPlanningTab} cashFlowView={cashFlowView} onCashFlowViewChange={setCashFlowView}/>}{enabled("retirement")&&tab==="retirement"&&<Retirement/>}
            {tab==="settings"&&<Settings/>}{tab==="ownership"&&<Ownerships/>}{tab==="backup"&&<Backup/>}
            {tab==="guide"&&<section className="card"><h2>Getting started</h2>
              {isPlayground?<Button mb="md" variant="light" onClick={()=>go("playground")}>Playground</Button>
                :!privateMode&&<Button component="a" href={playgroundUrl} mb="md" variant="light">Playground</Button>}
              {canStart&&!privateMode&&<Button onClick={onStart} mb="md">Quick setup</Button>}
              <p>Start at Home to understand your money. My Money contains records and history. Explore contains decision tools. More contains backup and settings.</p>
              <h2>About Swadhan</h2><p data-testid="release-identity">{__SWADHAN_BUILD__.channel} · v{__SWADHAN_BUILD__.version} · Build {__SWADHAN_BUILD__.revision}</p><p className="muted">{__SWADHAN_BUILD__.builtAt?"Built "+__SWADHAN_BUILD__.builtAt:"Development session"}</p><p>Your wealth records are stored in this browser, not synchronized across devices. The Playground uses a separate sample database. Masking is not a lock; ordinary exported backups are unencrypted. Choose encrypted backup to protect the exported file. Keep a backup somewhere safe before clearing browser data.</p><h2>What's new</h2><h3>SJ08 — Monthly review</h3><p>Review your month from Home, change only known balances and optional actual income or expenses, confirm the exact changes, and see comparable recorded wealth in the existing Monthly Wealth Book.</p><h3>SJ10 — Investment record corrections</h3><p>Correct account and instrument names, or archive and restore unused records. Financial history protects owner, symbol and type from unsafe changes.</p><h3>SJ09 — Household profile corrections</h3><p>Rename a family member, correct their relationship, or archive and restore an unused profile. Profiles with ownership or investment account references are protected; historical records and balances stay unchanged.</p><h3>RE01 — Property decisions</h3><p>Compare buying, renting, renting out or selling property with a few familiar inputs. See what changes the result, adjust loan and tax assumptions when needed, and enter values up to ₹20 crore with the slider or higher by typing.</p><h3>SJ03 — A more useful Home</h3><p>See the next relevant task earlier, open your monthly budget directly, and access the monthly wealth book without searching through history.</p><h3>SJ01 — Your local, private welcome</h3><p>Reopen Welcome using the Swadhan / Welcome button at the top. See your recorded household picture instead of an example when records exist. Continue to Home, explore a question or try the separate sample. Masking follows your workspace.</p><h3>WOW01 — Understand your financial picture</h3><p>Home explains recorded liquid money, cash and bank coverage against your monthly budget, and one useful next step. Missing or stale inputs and profile scope limit the insights; no financial score or forecast.</p><h3>GROW01B — First useful result</h3><p>See a live starting-balance preview, review exactly what will be saved, and open the sample household directly at its financial overview. Optional monthly inputs can be reviewed and saved as a recurring budget.</p><h3>GROW01A — A clearer welcome</h3><p>New visitors can see an illustrative financial overview, start with their own balances, try the sample household or explore a money question without setup.</p><h3>DEP01 + REL01 — Release readiness</h3><p>Build identity, explicit app update confirmation and deployment security configuration. Save drafts and export scenarios before updating.</p><h3>D01D — Easier monthly maintenance</h3><p>Remember your sheet layout, select balances to copy and undo the last unsaved edit, paste or copy. Review and save remains required.</p><h3>SEC01 — Financial integrity</h3><p>Review potential overlapping balances, reject stale edits, validate combined amounts and compare recorded account coverage.</p><h3>D01 — Monthly Wealth Book</h3><p>Monthly Wealth Book combines current balances, captured history and monthly income and expenses in a configurable sheet.</p><h3>UX04 — Explore</h3><p>Explore starts with everyday questions about deposits and loan repayment. Change a few familiar inputs, inspect additional assumptions, and open detailed projections when needed. Scenarios never change your recorded wealth.</p><h3>UX03 — Easier updates</h3><p>Update recorded balances together from Home or My Money. Review amounts before saving; earlier asset observations remain. Split an eligible starting balance without adding the same money twice. Menu groups expand one at a time; use the chevron without leaving your screen.</p>
              <h3>Earlier releases</h3><p>Backups validate references and snapshots. Masking hides balances and records. Retirement models phased income and obligations. Settings supports sliders, numbers or both.</p>
            </section>}
          </Suspense>
          <footer className="disclaimer">Local record-keeping and educational analysis. Not investment, tax or legal advice. Back up regularly.</footer>
        </div></AppShell.Main>
      </MoneyPrivacy.Provider>
      {isPlayground&&<Modal opened={resetOpen} onClose={()=>setResetOpen(false)} title="Reset the sample workspace?"
        closeOnClickOutside={!resetting} closeOnEscape={!resetting} withCloseButton={!resetting}>
        <Stack>
          <Text size="sm">Restore the Rao family’s starting records and clear your edits in this sample.</Text>
          {resetError&&<Alert color="red" role="alert">{resetError}</Alert>}
          <Group justify="end">
            <Button variant="default" disabled={resetting} onClick={()=>setResetOpen(false)}>Cancel</Button>
            <Button loading={resetting} onClick={()=>void reset()}>Reset sample</Button>
          </Group>
        </Stack>
      </Modal>}
      <Drawer opened={menuOpened} onClose={()=>setMenuOpened(false)} title="All pages" position="left" size="min(330px, 90vw)" padding="md"><nav aria-label="All pages navigation">{groupedMenu("drawer")}</nav></Drawer>
      <nav className="mobile-primary" style={{gridTemplateColumns:"repeat("+availablePrimary.length+",minmax(0,1fr))"}} aria-label="Primary navigation">
        {availablePrimary.map(n=><button key={n.key} type="button" data-primary="true" aria-current={active===n.key?"page":undefined} onClick={()=>go(n.key)}><n.Icon size={21} aria-hidden="true"/><span>{n.label}</span></button>)}
      </nav>
    </AppShell>;
}
