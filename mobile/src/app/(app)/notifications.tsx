import * as Clipboard from "expo-clipboard";
import * as Notifications from "expo-notifications";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useAuth } from "../../context/AuthContext";
import {
  channelOption,
  clearAllReminders,
  isAndroidExpoGo,
  notifyNow,
  registerForPush,
  savePushToken,
  sendPush,
} from "../../services/notificationService";
import { lostStyles } from "../../styles/lostStyles";

export default function NotificationsScreen() {
  const { user } = useAuth();
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState("Belum didaftarkan");
  const [loading, setLoading] = useState(false);
  const [lastScheduledId, setLastScheduledId] = useState<string | null>(null);

  // ---- Token push ----
  const handleRegister = async () => {
    setLoading(true);
    const result = await registerForPush();
    setToken(result.token);
    if (!result.token) {
      setStatus(result.reason ?? "Gagal mendaftar.");
      setLoading(false);
      return;
    }
    try {
      if (user) await savePushToken(user.id, result.token);
      setStatus("Terdaftar dan tersimpan di Supabase");
    } catch (e: any) {
      setStatus(`Token didapat, tapi gagal disimpan: ${e?.message ?? e}`);
    }
    setLoading(false);
  };

  const handleCopy = async () => {
    if (!token) return;
    await Clipboard.setStringAsync(token);
    Alert.alert("Tersalin", "Token disalin ke clipboard.");
  };

  // ---- Lokal ----
  const handleInstant = async () => {
    const ok = await notifyNow("Tes notifikasi", "Notifikasi lokal instan.", {
      screen: "/notifications",
    });
    if (!ok) Alert.alert("Gagal", "Izin notifikasi belum diberikan.");
  };

  // Codelab 2: simpan ID, lalu batalkan notifikasi tertentu saja
  const handleSchedule = async () => {
    const id = await Notifications.scheduleNotificationAsync({
      content: { title: "Terjadwal", body: "Muncul 10 detik setelah dijadwalkan." },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 10,
        ...channelOption(),
      },
    });
    setLastScheduledId(id);
    Alert.alert("Dijadwalkan", "Muncul dalam 10 detik. Bisa dibatalkan.");
  };

  const handleCancelLast = async () => {
    if (!lastScheduledId) {
      Alert.alert("Kosong", "Belum ada notifikasi terjadwal.");
      return;
    }
    await Notifications.cancelScheduledNotificationAsync(lastScheduledId);
    setLastScheduledId(null);
    Alert.alert("Dibatalkan", "Notifikasi terjadwal terakhir dibatalkan.");
  };

  const handleClearAll = async () => {
    await clearAllReminders();
    setLastScheduledId(null);
    Alert.alert("Bersih", "Semua pengingat dibatalkan.");
  };

  // ---- Push jarak jauh ----
  const handleRemotePush = async () => {
    if (!token) {
      Alert.alert("Belum ada token", "Daftarkan perangkat dulu.");
      return;
    }
    try {
      await sendPush(token, "Barang ditemukan!", "Ketuk untuk melihat laporan.", {
        screen: "/",
      });
      Alert.alert("Terkirim", "Permintaan diterima Expo Push Service.");
    } catch (e: any) {
      Alert.alert("Gagal", e?.message ?? String(e));
    }
  };

  const Button = ({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) => (
    <Pressable
      style={[lostStyles.detailButton, danger && { backgroundColor: "#EF4444" }]}
      onPress={onPress}
    >
      <Text style={lostStyles.detailButtonText}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#F8FAFC" }}
      contentContainerStyle={{ padding: 16 }}
    >
      {isAndroidExpoGo() && (
        <View style={[lostStyles.card, { borderColor: "#F59E0B" }]}>
          <Text style={lostStyles.itemDesc}>
            Kamu memakai Expo Go di Android. Notifikasi lokal dan terjadwal
            berfungsi, tetapi push jarak jauh butuh development build.
          </Text>
        </View>
      )}

      <View style={lostStyles.card}>
        <Text style={lostStyles.itemTitle}>1. Token Push</Text>
        <Text style={[lostStyles.infoText, { marginTop: 6 }]}>Status: {status}</Text>
        {!!token && (
          <Text selectable style={[lostStyles.itemDesc, { marginTop: 8 }]}>
            {token}
          </Text>
        )}
        <Button label={loading ? "Mendaftarkan..." : "Daftarkan Perangkat"} onPress={handleRegister} />
        {!!token && <Button label="Salin Token" onPress={handleCopy} />}
      </View>

      <View style={lostStyles.card}>
        <Text style={lostStyles.itemTitle}>2. Notifikasi Lokal</Text>
        <Button label="Notifikasi Instan" onPress={handleInstant} />
        <Button label="Jadwalkan 10 Detik" onPress={handleSchedule} />
        <Button label="Batalkan Jadwal Terakhir" onPress={handleCancelLast} danger />
        <Button label="Batalkan Semua Pengingat" onPress={handleClearAll} danger />
      </View>

      <View style={lostStyles.card}>
        <Text style={lostStyles.itemTitle}>3. Push Jarak Jauh</Text>
        <Text style={[lostStyles.infoText, { marginTop: 6 }]}>
          Mengirim lewat Expo Push Service ke token di atas. Bisa juga diuji dari
          expo.dev/notifications.
        </Text>
        <Button label="Kirim Push ke Perangkat Ini" onPress={handleRemotePush} />
      </View>
    </ScrollView>
  );
}
