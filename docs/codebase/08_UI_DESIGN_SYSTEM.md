# UI design system

[Main](../../apps/web/src/main.tsx) owns the Mantine theme.
[App](../../apps/web/src/App.tsx) uses Mantine AppShell, NavLink and a
scrollable menu with Lucide icons. [Primitives](../../packages/ui/src/index.tsx)
and [tokens](../../packages/ui/src/tokens.css) bridge earlier forms and tables.

[Scenario controls](../../apps/web/src/components/ScenarioControls.tsx) own
Both, Sliders and Numbers. The preference is device-local. Numbers allow
decimal entry. Sliders can disclose exact entry and keep practical bounds.
Both controls share the same value. Engine validation remains authoritative.

[Charts](../../apps/web/src/components/Charts.tsx) lazy-loads
[CanvasChart](../../apps/web/src/components/CanvasChart.tsx). It uses canvas
tooltips, observes container resizing and disposes on unmount. Keep an accessible
figure name and underlying results. Masking hides overview details and snapshot
history and disables navigation to sensitive screens.

See [UX01](../missions/UX01_PREMIUM_EXPERIENCE.md), [QA02](../audits/QA02_ENGINEERING_AUDIT.md)
and [user guide](../USER_GUIDE.md). Prefer Mantine for new controls, preserve
labels and keyboard focus, and review populated narrow layouts. Full AT and
cross-browser accessibility testing remains open.

M07A uses a Mantine Drawer and existing Money formatting for Overview calculation evidence. Masking removes the entry point and drawer from the rendered tree; populated responsive and keyboard validation remains pending.

UX02C: desktop sidebar has four primary groups with direct child links; mobile
has four bottom destinations plus All pages drawer. Hub screens remain optional
entry points. All routes share one privacy gate. [AllocationExplorer](../../apps/web/src/components/AllocationExplorer.tsx)
uses [allocationTree](../../apps/web/src/allocationTree.ts) to group only counted
asset lines by actual class ancestry; direct parent records are leaves. One
chart instance switches donut/bar/treemap and drill path; chart clicks and the
accessible list share state. Signed contributions disable proportional views.
No changes to wealth calculation or linked replacement rules.

UX03 uses a single expanded navigation group with a separate chevron, shared
between desktop sidebar and mobile drawer. [QuickBalances](../../apps/web/src/components/QuickBalances.tsx)
uses the existing Money formatter, responsive grid, review state and explicit
save. Blank entries mean unchanged; zero is explicit. Masking unmounts entry
points. No per-keystroke writes. Linked holdings are edited in portfolio tools.

GROW01A: [FirstValue](../../apps/web/src/screens/FirstValue.tsx) owns the
responsive welcome and static illustrative allocation preview. It has no
chart dependency or database writes. Personal setup is unchanged; direct
question entry initializes the existing Explore hub through PersonalWorkspace,
using the existing welcome dismissal preference. Keep the example label and
browser-local backup disclosure visible; existing records bypass welcome.

GROW01B retains the first-run draft only in component state while moving
between welcome and setup. The review displays known starting balances;
monthly preview inputs are not persisted. Welcome sample entry adds
view=overview to the existing playground=1 URL; isolation still depends only
on playground=1. Guide entry retains the activity hub. No new database or
financial calculation path.
