import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import {
  deleteAuthToken,
  getAuthToken,
  saveAuthToken,
  storageLabel,
} from "../lib/secureStorage";
import { authStyles as s } from "../styles/authStyles";

export default function SecureVaultDemo() {
  const [token, setToken] = useState("");
  const [vaultValue, setVaultValue] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  const handleSave = async () => {
    const clean = token.trim();
    if (!clean) {
      setStatus("Token tidak boleh kosong.");
      return;
    }
    try {
      await saveAuthToken(clean); // SecureStore.setItemAsync
      setToken("");
      setVaultValue(null);
      setStatus("Token tersimpan dengan aman.");
    } catch (e: any) {
      setStatus(`Gagal menyimpan: ${e?.message ?? e}`);
    }
  };

  const handleLoad = async () => {
    try {
      const stored = await getAuthToken(); // SecureStore.getItemAsync
      setVaultValue(stored);
      setStatus(stored ? "Token berhasil dimuat." : "Tidak ada token di penyimpanan.");
    } catch (e: any) {
      setStatus(`Gagal memuat: ${e?.message ?? e}`);
    }
  };

  const handleWipe = async () => {
    try {
      await deleteAuthToken(); // SecureStore.deleteItemAsync
      setVaultValue(null);
      setStatus("Token dihapus dari penyimpanan.");
    } catch (e: any) {
      setStatus(`Gagal menghapus: ${e?.message ?? e}`);
    }
  };

  return (
    <View style={s.card}>
      <Text style={s.eyebrow}>CODELAB 1</Text>
      <Text style={s.title}>Brankas Terenkripsi</Text>
      <Text style={[s.message, s.messageInfo, { marginTop: 0 }]}>
        Platform: {storageLabel}
      </Text>

      <TextInput
        style={[s.input, { marginTop: 12 }]}
        value={token}
        onChangeText={setToken}
        placeholder="Masukkan token lisensi..."
        autoCapitalize="none"
        autoCorrect={false}
      />

      <Pressable style={s.button} onPress={handleSave}>
        <Text style={s.buttonText}>Simpan Token</Text>
      </Pressable>
      <Pressable style={[s.button, s.buttonSecondary, { marginTop: 8 }]} onPress={handleLoad}>
        <Text style={[s.buttonText, s.buttonTextSecondary]}>Muat Token</Text>
      </Pressable>
      <Pressable style={[s.button, s.buttonSecondary, { marginTop: 8 }]} onPress={handleWipe}>
        <Text style={[s.buttonText, s.buttonTextSecondary]}>Hapus Token</Text>
      </Pressable>

      {!!status && <Text style={[s.message, s.messageInfo]}>{status}</Text>}

      {vaultValue !== null && (
        <View style={s.valueBox}>
          <Text style={s.valueLabel}>ISI BRANKAS</Text>
          <Text style={s.valueText}>{vaultValue}</Text>
        </View>
      )}
    </View>
  );
}
