import { Stack } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { useNotificationRouting } from "../../hooks/useNotificationRouting";

export default function AppLayout() {
  const { user } = useAuth();
  useNotificationRouting(user?.id);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#2563EB" },
        headerTintColor: "#FFFFFF",
      }}
    >
      <Stack.Screen name="index" options={{ title: "Laporan Kehilangan" }} />
      <Stack.Screen
        name="lost/[id]"
        options={{ title: "Detail Laporan Kehilangan" }}
      />
      <Stack.Screen name="lab" options={{ title: "Lab Modul 4" }} />
      <Stack.Screen name="notifications" options={{ title: "Notifikasi" }} />
    </Stack>
  );
}
