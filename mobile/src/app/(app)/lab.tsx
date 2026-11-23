import { ScrollView, View } from "react-native";
import SecureVaultDemo from "../../components/SecureVaultDemo";
import SupabaseHealthCheck from "../../components/SupabaseHealthCheck";

export default function LabScreen() {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#F8FAFC" }}
      contentContainerStyle={{ padding: 16, gap: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <SecureVaultDemo />
      <SupabaseHealthCheck />
      <View style={{ height: 24 }} />
    </ScrollView>
  );
}
