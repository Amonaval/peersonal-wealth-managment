import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { FirstValue } from "./screens/FirstValue";
import { firstRunState, readWelcomeDismissed, writeWelcomeDismissed } from "./firstRun";
import { AppShell,Burger,Group,Button,NavLink,Text,Title,Stack,ActionIcon,useMantineColorScheme,Tooltip,ScrollArea } from "@mantine/core";
import { LayoutDashboard,Wallet,ChartNoAxesCombined,ChartPie,History as HistoryIcon,Users,Database,BookOpen,Sun,Moon,ShieldCheck,Eye,EyeOff,Building2,Settings as SettingsIcon,CalendarRange,Flag } from "lucide-react";
import { Retirement } from "./screens/Retirement";
import { FinancialPlanning } from "./screens/FinancialPlanning";
import { ScenarioPreferences,Settings } from "./components/ScenarioControls";
import { AssetIntelligence } from "./screens/AssetIntelligence";
import { MoneyPrivacy } from "@wealth/ui";
import { Registry } from "./screens/Registry";
import { Backup } from "./screens/Backup";
import { Overview } from "./screens/Overview";
import { History } from "./screens/History";
import { Portfolio } from "./screens/Portfolio";
import { Investments } from "./screens/Investments";
import { AppUpdate } from "./components/AppUpdate";
import { Ownerships } from "./screens/Ownerships";
type Tab="overview"|"registry"|"investments"|"portfolio"|"history"|"ownership"|"backup"|"guide"|"asset_intelligence"|"financial_planning"|"settings"|"retirement";
const nav=[{key:"overview",label:"Overview",Icon:LayoutDashboard},{key:"registry",label:"Assets & liabilities",Icon:Wallet},{key:"investments",label:"Investments",Icon:ChartNoAxesCombined},{key:"portfolio",label:"Portfolio intelligence",Icon:ChartPie},{key:"history",label:"Wealth history",Icon:HistoryIcon},{key:"asset_intelligence",label:"Asset intelligence",Icon:Building2},{key:"financial_planning",label:"Financial planning",Icon:CalendarRange},{key:"retirement",label:"Retirement & FIRE",Icon:Flag},{key:"ownership",label:"Ownership",Icon:Users},{key:"backup",label:"Backup & export",Icon:Database},{key:"settings",label:"Settings",Icon:SettingsIcon},{key:"guide",label:"Guide & What's new",Icon:BookOpen}] as const;
export function App() {
  const state = useLiveQuery(firstRunState);
  const [dismissed, setDismissed] = useState(readWelcomeDismissed);
  function finish() {
    writeWelcomeDismissed(true);
    setDismissed(true);
  }
  function reopen() {
    writeWelcomeDismissed(false);
    setDismissed(false);
  }
  if (!state) return <Text role="status" p="xl">Opening your private workspace…</Text>;
  if (state.empty && !dismissed) {
    return <main className="first-run-page">
      <FirstValue classes={state.classes} onExit={finish}/>
    </main>;
  }
  return <Workspace canStart={state.empty} onStart={reopen}/>;
}

function Workspace({canStart,onStart}:{canStart:boolean;onStart:()=>void}){
 const [tab,setTab]=useState<Tab>("overview"),[opened,setOpened]=useState(false),[privateMode,setPrivateMode]=useState(false);
 const {colorScheme,toggleColorScheme}=useMantineColorScheme();
 const blocked = (target:Tab) => privateMode && !["overview","history","guide","settings"].includes(target);
 const go=(t:Tab)=>{if(blocked(t))return;setTab(t);setOpened(false);};
 const navItem=(n:typeof nav[number])=><NavLink key={n.key} component="button" type="button" label={n.label} leftSection={<n.Icon size={18} strokeWidth={1.65}/>} active={tab===n.key} aria-current={tab===n.key?"page":undefined} disabled={blocked(n.key)} aria-disabled={blocked(n.key) || undefined} tabIndex={blocked(n.key) ? -1 : undefined} onClick={()=>go(n.key)} className="workspace-link"/>;
 return <ScenarioPreferences><AppShell header={{height:64}} navbar={{width:248,breakpoint:"sm",collapsed:{mobile:!opened}}} padding={{base:"md",lg:"xl"}}>
 <AppShell.Header className="workspace-header"><Group h="100%" px="lg" justify="space-between" wrap="nowrap">
 <Group gap="sm" wrap="nowrap"><Burger opened={opened} onClick={()=>setOpened(v=>!v)} hiddenFrom="sm" size="sm" aria-label="Toggle navigation" aria-expanded={opened} aria-controls="workspace-navigation"/><div className="brand-mark"><ChartNoAxesCombined size={22}/></div><Title order={1} size="h3" className="brand-word" aria-label="Wealth OS">wealth<span>.</span></Title><Text visibleFrom="md" size="sm" c="dimmed" ml="md">Workspace / {nav.find(n=>n.key===tab)?.label}</Text></Group>
 <Group gap="xs" wrap="nowrap"><Text visibleFrom="md" size="xs" c="teal" className="local-status"><ShieldCheck size={14}/> Private & local</Text><Button variant="subtle" size="compact-sm" leftSection={privateMode?<Eye size={16}/>:<EyeOff size={16}/>} aria-pressed={privateMode} onClick={()=>{setPrivateMode(v=>!v);if(!privateMode){setTab("overview");setOpened(false);}}}>{privateMode?"Show balances":"Hide balances"}</Button><Tooltip label="Switch appearance"><ActionIcon variant="subtle" size="lg" aria-label="Switch appearance" onClick={()=>toggleColorScheme()}>{colorScheme==="dark"?<Sun size={19}/>:<Moon size={19}/>}</ActionIcon></Tooltip></Group>
 </Group></AppShell.Header>
 <AppShell.Navbar p="md" id="workspace-navigation" className="workspace-nav" aria-label="Workspace navigation"><AppShell.Section grow component={ScrollArea} type="auto"><Stack gap={5}><Text className="nav-label">WORKSPACE</Text>{nav.slice(0,8).map(navItem)}<Text className="nav-label" mt="xl">MANAGE</Text>{nav.slice(8).map(navItem)}</Stack></AppShell.Section><div className="sidebar-bottom"><ShieldCheck size={18}/><div><strong>Local workspace</strong><Text size="xs" c="dimmed">Your data stays on this device</Text></div></div></AppShell.Navbar>
 <MoneyPrivacy.Provider value={privateMode}><AppShell.Main className="workspace-main"><div className="workspace-content"><AppUpdate/>
 {privateMode&&<p role="status" className="muted">Balance masking is on. This is not an app lock.</p>}
 {tab==="overview"&&<Overview onNavigate={go} onStart={canStart&&!privateMode?onStart:undefined}/>}
 {tab==="registry"&&<Registry/>}{tab==="investments"&&<Investments/>}{tab==="portfolio"&&<Portfolio/>}{tab==="history"&&<History/>}{tab==="asset_intelligence"&&<AssetIntelligence/>}{tab==="financial_planning"&&<FinancialPlanning/>}{tab==="retirement"&&<Retirement/>}{tab==="settings"&&<Settings/>}{tab==="ownership"&&<Ownerships/>}{tab==="backup"&&<Backup/>}
 {tab==="guide"&&<section className="card"><h2>Getting started</h2>{canStart&&!privateMode&&<Button onClick={onStart} mb="md">Quick setup</Button>}<p>Add assets and liabilities or import a Wealth OS workbook in Backup & export. Record prices and transactions in Investments and Portfolio intelligence. Capture dated wealth snapshots, and export JSON backups regularly.</p><h2>What's new — M07A</h2><p>Open View calculation on Overview to inspect counted and excluded balances, dated sources, ownership shares and explicit portfolio replacements. Review unlinked positions before adding overlapping manual balances.</p><h3>QA02</h3><p>Backup restore validates registry records, their references and recorded snapshots. Workbook imports check file sizes and required headers. Balance masking hides allocation, named records and snapshot history. App updates wait for you to reload. Retirement & FIRE models phased income, locked capital and future obligations. Use Settings to choose sliders, numeric inputs or both.</p></section>}
 <footer className="disclaimer">Local record-keeping and educational analysis. Not investment, tax or legal advice. Back up regularly.</footer>
 </div></AppShell.Main></MoneyPrivacy.Provider></AppShell></ScenarioPreferences>;
}
