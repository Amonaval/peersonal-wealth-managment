import { useState } from "react";
import { Alert, Button, Group, Text } from "@mantine/core";
import { useRegisterSW } from "virtual:pwa-register/react";

export function AppUpdate({canReload}:{canReload:()=>boolean}) {
  const [updating,setUpdating]=useState(false);
  const [error,setError]=useState("");
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({ immediate: true });
  if (!needRefresh) return null;
  async function reload() {
    if(updating||!canReload())return;
    if(!window.confirm("Reload Swadhan to update? Save any open edits and export unsaved scenarios first. Other open tabs may also reload; finish work there first."))return;
    setUpdating(true);setError("");
    try { await updateServiceWorker(true); }
    catch { setError("Could not activate the update. Keep your work, then retry when online.");setUpdating(false); }
  }
  return <Alert title="Swadhan update available" role="status" mb="md">
    <Text size="sm">Saved financial records stay in this browser. Save open work, finish work in other tabs and export scenarios before updating.</Text>
    {error&&<Text role="alert" size="sm" c="red">{error}</Text>}
    <Group mt="sm">
      <Button size="xs" loading={updating} onClick={() => void reload()}>Reload to update</Button>
      <Button size="xs" disabled={updating} variant="subtle" onClick={() => setNeedRefresh(false)}>Later</Button>
    </Group>
  </Alert>;
}
