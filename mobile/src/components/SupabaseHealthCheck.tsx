import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SUPABASE_URL, supabase } from "../lib/supabase";
import { authStyles as s } from "../styles/authStyles";

export default function SupabaseHealthCheck() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  const testBridge = async () => {
    setLoading(true);
    setResult("");
    try {
      const { error } = await supabase
        .from("lost_reports")
        .select("id", { count: "exact", head: true });

      if (!error) {
        setResult("Terhubung ke Supabase! Tabel 'lost_reports' tersedia.");
      } else if (
        error.code === "PGRST205" ||
        error.code === "42P01" ||
        /could not find the table|does not exist/i.test(error.message)
      ) {
        setResult(
          "Terhubung ke Supabase! (Catatan: tabel 'lost_reports' belum dibuat. Jalankan supabase/lost_reports.sql di SQL Editor.)",
        );
      } else {
        setResult(`Database Error: ${error.message}`);
      }
    } catch (e: any) {
      setResult(`Database Error: ${e?.message ?? e}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={s.card}>
      <Text style={s.eyebrow}>CODELAB 2</Text>
      <Text style={s.title}>Supabase Health Check</Text>

      <View style={s.valueBox}>
        <Text style={s.valueLabel}>TARGET URL</Text>
        <Text style={s.valueText}>{SUPABASE_URL || "(EXPO_PUBLIC_SUPABASE_URL kosong)"}</Text>
      </View>

      <Pressable
        style={[s.button, loading && s.buttonDisabled]}
        onPress={testBridge}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={s.buttonText}>Test Cloud Bridge</Text>
        )}
      </Pressable>

      {!!result && (
        <Text
          style={[
            s.message,
            result.startsWith("Database Error") ? s.messageError : s.messageOk,
          ]}
        >
          {result}
        </Text>
      )}
    </View>
  );
}
