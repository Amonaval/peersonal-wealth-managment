import { Alert, Button, Group, Paper, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { CalendarRange, Users } from "lucide-react";

export type Activity = "ownership" | "monthly";
const activities = [
  { key: "ownership", title: "See what the family owns", description: "Compare the household’s wealth with one owner’s share.", Icon: Users },
  { key: "monthly", title: "Update a monthly balance", description: "Correct a past balance and see how the Wealth Book records it.", Icon: CalendarRange },
] as const;

export function Playground({ onStart, onExplore }: { onStart: (activity: Activity) => void; onExplore: () => void }) {
  return <Stack gap="lg">
    <div>
      <Title order={2}>Meet the Rao family</Title>
      <Text c="dimmed" mt={4}>Practice with fictional accounts, investments, loans and monthly balances.</Text>
    </div>
    <SimpleGrid cols={{ base: 1, md: 2 }}>
      {activities.map(({ key, title, description, Icon }) => <Paper key={key} withBorder p="md" radius="lg">
        <Stack gap="sm" align="start">
          <Icon size={22} aria-hidden="true" />
          <Button variant="light" onClick={() => onStart(key)}>{title}</Button>
          <Text size="sm" c="dimmed">{description}</Text>
        </Stack>
      </Paper>)}
    </SimpleGrid>
    <Group><Button onClick={onExplore}>Explore freely</Button></Group>
  </Stack>;
}

export function PlaygroundHint({ activity, complete }: { activity: Activity; complete: boolean }) {
  const title = activities.find(item => item.key === activity)?.title;
  return <Alert color={complete ? "teal" : "blue"} title={title} mb="md">
    <div role="status">
      {activity === "ownership"
        ? complete ? "Home now shows the selected owner’s economic share. Choose All household records to see the whole family again."
          : "Open Economic ownership and choose Meera Rao or Rao Family HUF. Compare that share with All household records."
        : complete ? "November cash balance updated. Historical corrections are kept separate from current balances."
          : "Find November 2026 and edit Cash & bank. Try ₹3,01,234.56, then choose Review & save and confirm."}
    </div>
  </Alert>;
}
