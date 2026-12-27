import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { secureStorage } from "../lib/secureStorage";
import { supabase } from "../lib/supabase";
import { LostItem } from "../types/lost";

// =====================================================================
// 1. HANDLER FOREGROUND
// Tanpa ini, notifikasi yang tiba saat aplikasi terbuka tidak ditampilkan.
// (shouldShowAlert sudah deprecated, diganti Banner + List)
// =====================================================================
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// =====================================================================
// 2. SALURAN ANDROID + IZIN
// =====================================================================
export const CHANNEL_ID = "default";

// true hanya jika saluran benar-benar berhasil dibuat
let channelReady = false;

// Dipakai di semua trigger: channelId hanya disertakan kalau salurannya ada.
export const channelOption = (): { channelId?: string } =>
  channelReady ? { channelId: CHANNEL_ID } : {};

export const setupAndroidChannel = async (): Promise<void> => {
  if (Platform.OS !== "android") return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Laporan Barang Hilang",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#2563EB",
    });
    channelReady = true;
  } catch (e) {
    // Expo Go di Android tidak punya pengelola saluran. Lanjut tanpa saluran.
    channelReady = false;
    console.log("[notif] saluran tidak bisa dibuat (normal di Expo Go):", e);
  }
};

// Android 13+: saluran harus dibuat SEBELUM meminta izin.
export const ensurePermission = async (): Promise<boolean> => {
  await setupAndroidChannel();
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === "granted") return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
};

// Expo Go di Android (SDK 53+) tidak mendukung push jarak jauh.
export const isAndroidExpoGo = (): boolean =>
  Platform.OS === "android" &&
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// =====================================================================
// 3. NOTIFIKASI LOKAL: instan dan terjadwal
// =====================================================================
export type NotificationData = { screen?: string; reportId?: string };

// Instan. Tidak pernah melempar error: notifikasi hanyalah pelengkap.
export const notifyNow = async (
  title: string,
  body: string,
  data: NotificationData = {},
): Promise<boolean> => {
  try {
    if (Platform.OS === "web") return false;
    if (!(await ensurePermission())) return false;
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data, sound: true },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 1,
        ...channelOption(),
      },
    });
    return true;
  } catch (e) {
    console.log("[notif] notifyNow gagal:", e);
    return false;
  }
};

// ID notifikasi terjadwal disimpan per laporan agar bisa dibatalkan
// satu per satu, bahkan setelah aplikasi ditutup.
const REMINDER_KEY = "lostfound_reminders";
type ReminderMap = Record<string, string>; // reportId -> notificationId

export const loadReminders = async (): Promise<ReminderMap> => {
  try {
    const raw = await secureStorage.getItem(REMINDER_KEY);
    return raw ? (JSON.parse(raw) as ReminderMap) : {};
  } catch {
    return {};
  }
};

const saveReminders = async (map: ReminderMap): Promise<void> => {
  await secureStorage.setItem(REMINDER_KEY, JSON.stringify(map));
};

export type ReminderKind =
  | { type: "interval"; seconds: number }
  | { type: "daily"; hour: number; minute: number };

export const scheduleReportReminder = async (
  item: LostItem,
  kind: ReminderKind,
): Promise<string> => {
  if (!(await ensurePermission())) {
    throw new Error("Izin notifikasi ditolak. Aktifkan lewat Pengaturan.");
  }

  // satu laporan = satu pengingat; yang lama dibatalkan dulu
  await cancelReportReminder(item.id);

  const trigger: Notifications.NotificationTriggerInput =
    kind.type === "interval"
      ? {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: kind.seconds,
          ...channelOption(),
        }
      : {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: kind.hour,
          minute: kind.minute,
          ...channelOption(),
        };

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: `Sudah ketemu? ${item.title}`,
      body: `Cek lagi laporan kehilangan di ${item.location}.`,
      data: { screen: `/lost/${item.id}`, reportId: item.id },
      sound: true,
    },
    trigger,
  });

  const map = await loadReminders();
  map[item.id] = notificationId;
  await saveReminders(map);
  return notificationId;
};

// Batalkan HANYA pengingat milik satu laporan (bukan semuanya).
export const cancelReportReminder = async (
  reportId: string,
): Promise<boolean> => {
  const map = await loadReminders();
  const notificationId = map[reportId];
  if (!notificationId) return false;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (e) {
    console.log("[notif] cancel gagal:", e);
  }
  delete map[reportId];
  await saveReminders(map);
  return true;
};

export const clearAllReminders = async (): Promise<void> => {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
  await saveReminders({});
};

// =====================================================================
// 4. TOKEN PUSH (jarak jauh)
// =====================================================================
export type PushResult = { token: string | null; reason?: string };

export const registerForPush = async (): Promise<PushResult> => {
  if (Platform.OS === "web") {
    return { token: null, reason: "Push tidak tersedia di web." };
  }
  if (!Device.isDevice) {
    return {
      token: null,
      reason: "Push butuh perangkat fisik, bukan emulator.",
    };
  }
  if (isAndroidExpoGo()) {
    return {
      token: null,
      reason:
        "Expo Go di Android (SDK 53+) tidak mendukung push jarak jauh. Pakai development build.",
    };
  }
  if (!(await ensurePermission())) {
    return { token: null, reason: "Izin notifikasi ditolak." };
  }
  try {
    const projectId: string | undefined =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;
    const { data } = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );
    return { token: data };
  } catch (e: any) {
    return { token: null, reason: `Gagal mengambil token: ${e?.message ?? e}` };
  }
};

// Simpan token ke Supabase supaya backend tahu "alamat" perangkat ini.
export const savePushToken = async (
  userId: string,
  token: string,
): Promise<void> => {
  const { error } = await supabase.from("push_tokens").upsert(
    {
      user_id: userId,
      token,
      platform: Platform.OS,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,token" },
  );
  if (error) throw new Error(error.message);
};

// =====================================================================
// 5. KIRIM PUSH JARAK JAUH (HTTP POST ke Expo Push Service)
// Di aplikasi sungguhan ini dilakukan server backend, bukan aplikasi.
// =====================================================================
export const sendPush = async (
  token: string,
  title: string,
  body: string,
  data: NotificationData = {},
): Promise<void> => {
  const response = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      to: token,
      title,
      body,
      sound: "default",
      ...channelOption(),
      data,
    }),
  });
  const json = await response.json();
  const result = Array.isArray(json?.data) ? json.data[0] : json?.data;
  if (!response.ok || result?.status === "error") {
    throw new Error(result?.message ?? `Push gagal (HTTP ${response.status})`);
  }
};

// =====================================================================
// 6. PERUTEAN: payload notifikasi -> layar tujuan
// Hanya rute yang dikenal yang diizinkan; selain itu kembali ke beranda.
// =====================================================================
const ALLOWED_ROUTE = /^\/(lost\/[\w-]+|notifications|lab)?$/;

export const resolveScreen = (data: unknown): string => {
  const screen = (data as { screen?: unknown } | null | undefined)?.screen;
  if (typeof screen === "string" && ALLOWED_ROUTE.test(screen)) return screen;
  return "/";
};
