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
