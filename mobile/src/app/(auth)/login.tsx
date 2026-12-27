import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { supabase } from "../../lib/supabase";
import { authStyles as s } from "../../styles/authStyles";

type Feedback = { type: "error" | "ok" | "info"; text: string } | null;

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [callsign, setCallsign] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const handleAuth = async () => {
    if (loading) return; // cegah multiple submission

    // Bersihkan input (spasi tak terlihat dari autocomplete keyboard)
    const cleanEmail = email.trim();
    const cleanCallsign = callsign.trim();

    if (!cleanEmail || !password) {
      setFeedback({ type: "error", text: "Email dan kata sandi wajib diisi." });
      return;
    }
    if (isRegistering && !cleanCallsign) {
      setFeedback({ type: "error", text: "Nama panggilan wajib diisi." });
      return;
    }
    if (password.length < 6) {
      setFeedback({ type: "error", text: "Kata sandi minimal 6 karakter." });
      return;
    }

    setLoading(true);
    setFeedback(null);

    try {
      if (isRegistering) {
        // MODE DAFTAR: callsign dikirim sebagai metadata user
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { callsign: cleanCallsign, role: "citizen" } },
        });
        if (error) throw error;

        if (data.session) {
          // Konfirmasi email nonaktif -> langsung login, guard akan redirect
          setFeedback({
            type: "ok",
            text: "Pendaftaran berhasil! Memasuki aplikasi...",
          });
        } else {
          setFeedback({
            type: "ok",
            text: "Pendaftaran berhasil! Cek email untuk konfirmasi, lalu masuk.",
          });
          setIsRegistering(false);
        }
      } else {
        // MODE MASUK
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        // Redirect ditangani route guard di app/_layout.tsx
      }
    } catch (e: any) {
      setFeedback({
        type: "error",
        text: e?.message ?? "Terjadi kesalahan. Coba lagi.",
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsRegistering((v) => !v);
    setFeedback(null);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: "#F8FAFC" }}
        contentContainerStyle={[s.screen, { flexGrow: 1 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.card}>
          <Text style={s.eyebrow}>LOST &amp; FOUND UMM</Text>
          <Text style={s.title}>
            {isRegistering ? "Buat Akun Baru" : "Masuk ke Akun"}
          </Text>

          {isRegistering && (
            <>
              <Text style={s.label}>NAMA PANGGILAN</Text>
              <TextInput
                style={s.input}
                value={callsign}
                onChangeText={setCallsign}
                placeholder="mis. Nama Panggilan"
                placeholderTextColor="#94A3B8"
                autoCapitalize="words"
                editable={!loading}
              />
            </>
          )}

          <Text style={s.label}>EMAIL</Text>
          <TextInput
            style={s.input}
            value={email}
            onChangeText={setEmail}
            placeholder="nama@email.com"
            placeholderTextColor="#94A3B8"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
          />

          <Text style={s.label}>KATA SANDI</Text>
          <TextInput
            style={s.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Min. 6 karakter"
            placeholderTextColor="#94A3B8"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
          />

          <Pressable
            style={[s.button, loading && s.buttonDisabled]}
            onPress={handleAuth}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={s.buttonText}>
                {isRegistering ? "Daftar" : "Masuk"}
              </Text>
            )}
          </Pressable>

          {feedback && (
            <Text
              style={[
                s.message,
                feedback.type === "error"
                  ? s.messageError
                  : feedback.type === "ok"
                    ? s.messageOk
                    : s.messageInfo,
              ]}
            >
              {feedback.text}
            </Text>
          )}

          <Pressable onPress={toggleMode} disabled={loading}>
            <Text style={s.link}>
              {isRegistering
                ? "Sudah punya akun? Masuk di sini"
                : "Belum punya akun? Daftar di sini"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
