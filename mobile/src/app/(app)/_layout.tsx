import { Stack } from "expo-router";

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#2563EB" },
        headerTintColor: "#FFFFFF",
      }}
    >
      <Stack.Screen name="index" options={{ title: "Laporan Kehilangan" }} />
      <Stack.Screen name="lost/[id]" options={{ title: "Detail Laporan Kehilangan" }} />
      <Stack.Screen name="lab" options={{ title: "Lab Modul 4" }} />
    </Stack>
  );
}
