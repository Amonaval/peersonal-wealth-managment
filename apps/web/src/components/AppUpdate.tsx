import { Alert, Button, Group, Text } from "@mantine/core";
import { useRegisterSW } from "virtual:pwa-register/react";

export function AppUpdate() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    immediate: true,
  });
  if (!needRefresh) return null;
  return <Alert title="Wealth OS update available" role="status" mb="md">
    <Text size="sm">Save any open work before reloading. Export scenarios you want to keep.</Text>
    <Group mt="sm">
      <Button size="xs" onClick={() => void updateServiceWorker()}>Reload to update</Button>
      <Button size="xs" variant="subtle" onClick={() => setNeedRefresh(false)}>Later</Button>
    </Group>
  </Alert>;
}
