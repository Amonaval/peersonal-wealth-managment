import { useState } from "react";
import { AppShell,Burger,Group,Button,NavLink,Text,Title,Stack,ActionIcon,useMantineColorScheme,Tooltip } from "@mantine/core";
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
import { Ownerships } from "./screens/Ownerships";
type Tab="overview"|"registry"|"investments"|"portfolio"|"history"|"ownership"|"backup"|"guide"|"asset_intelligence"|"financial_planning"|"settings"|"retirement";
const nav=[{key:"overview",label:"Overview",Icon:LayoutDashboard},{key:"registry",label:"Assets & liabilities",Icon:Wallet},{key:"investments",label:"Investments",Icon:ChartNoAxesCombined},{key:"portfolio",label:"Portfolio intelligence",Icon:ChartPie},{key:"history",label:"Wealth history",Icon:HistoryIcon},{key:"asset_intelligence",label:"Asset intelligence",Icon:Building2},{key:"financial_planning",label:"Financial planning",Icon:CalendarRange},{key:"retirement",label:"Retirement & FIRE",Icon:Flag},{key:"ownership",label:"Ownership",Icon:Users},{key:"backup",label:"Backup & export",Icon:Database},{key:"settings",label:"Settings",Icon:SettingsIcon},{key:"guide",label:"Guide & What's new",Icon:BookOpen}] as const;
export function App(){
 const [tab,setTab]=useState<Tab>("overview"),[opened,setOpened]=useState(false),[privateMode,setPrivateMode]=useState(false);
 const {colorScheme,toggleColorScheme}=useMantineColorScheme();
 const go=(t:Tab)=>{if(privateMode&&!["overview","history","guide","settings"].includes(t))return;setTab(t);setOpened(false);};
 const navItem=(n:typeof nav[number])=><NavLink key={n.key} component="button" type="button" label={n.label} leftSection={<n.Icon size={18} strokeWidth={1.65}/>} active={tab===n.key} aria-current={tab===n.key?"page":undefined} disabled={privateMode&&!["overview","history","guide","settings"].includes(n.key)} onClick={()=>go(n.key)} className="workspace-link"/>;
 return <ScenarioPreferences><AppShell header={{height:64}} navbar={{width:248,breakpoint:"sm",collapsed:{mobile:!opened}}} padding={{base:"md",lg:"xl"}}>
 <AppShell.Header className="workspace-header"><Group h="100%" px="lg" justify="space-between" wrap="nowrap">
 <Group gap="sm" wrap="nowrap"><Burger opened={opened} onClick={()=>setOpened(v=>!v)} hiddenFrom="sm" size="sm" aria-label="Toggle navigation"/><div className="brand-mark"><ChartNoAxesCombined size={22}/></div><Title order={1} size="h3" className="brand-word" aria-label="Wealth OS">wealth<span>.</span></Title><Text visibleFrom="md" size="sm" c="dimmed" ml="md">Workspace / {nav.find(n=>n.key===tab)?.label}</Text></Group>
 <Group gap="xs" wrap="nowrap"><Text visibleFrom="md" size="xs" c="teal" className="local-status"><ShieldCheck size={14}/> Private & local</Text><Button variant="subtle" size="compact-sm" leftSection={privateMode?<Eye size={16}/>:<EyeOff size={16}/>} aria-pressed={privateMode} onClick={()=>{setPrivateMode(v=>!v);if(!privateMode){setTab("overview");setOpened(false);}}}>{privateMode?"Show balances":"Hide balances"}</Button><Tooltip label="Switch appearance"><ActionIcon variant="subtle" size="lg" aria-label="Switch appearance" onClick={()=>toggleColorScheme()}>{colorScheme==="dark"?<Sun size={19}/>:<Moon size={19}/>}</ActionIcon></Tooltip></Group>
 </Group></AppShell.Header>
 <AppShell.Navbar p="md" className="workspace-nav"><Stack gap={5}><Text className="nav-label">WORKSPACE</Text>{nav.slice(0,8).map(navItem)}<Text className="nav-label" mt="xl">MANAGE</Text>{nav.slice(8).map(navItem)}</Stack><div className="sidebar-bottom"><ShieldCheck size={18}/><div><strong>Local workspace</strong><Text size="xs" c="dimmed">Your data stays on this device</Text></div></div></AppShell.Navbar>
 <MoneyPrivacy.Provider value={privateMode}><AppShell.Main className="workspace-main"><div className="workspace-content">
 {privateMode&&<p role="status" className="muted">Balance masking is on. This is not an app lock.</p>}
 {tab==="overview"&&<Overview onNavigate={go}/>}
 {tab==="registry"&&<Registry/>}{tab==="investments"&&<Investments/>}{tab==="portfolio"&&<Portfolio/>}{tab==="history"&&<History/>}{tab==="asset_intelligence"&&<AssetIntelligence/>}{tab==="financial_planning"&&<FinancialPlanning/>}{tab==="retirement"&&<Retirement/>}{tab==="settings"&&<Settings/>}{tab==="ownership"&&<Ownerships/>}{tab==="backup"&&<Backup/>}
 {tab==="guide"&&<section className="card"><h2>Getting started</h2><p>Import a synthetic Excel profile in Backup & export, or add your own assets. Record prices and transactions in Investments and Portfolio intelligence. Capture dated wealth snapshots, and export JSON backups regularly.</p><h2>What's new — M06</h2><p>Light-first design, Mantine workspace shell, ECharts allocation, history and portfolio visualisations. Asset intelligence adds real estate, prepayment, precious-metal and fixed-income scenario comparisons. Financial planning adds cash-flow records, monthly budgets, tax scenarios and protection records. Settings controls slider/numeric entry preferences. Retirement & FIRE models phased income, locked capital, obligations, sequence stress and reproducible risk simulations.</p></section>}
 <footer className="disclaimer">Local record-keeping and educational analysis. Not investment, tax or legal advice. Back up regularly.</footer>
 </div></AppShell.Main></MoneyPrivacy.Provider></AppShell></ScenarioPreferences>;
}
