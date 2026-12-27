import { useRouter } from "expo-router";
import * as Notifications from "expo-notifications";
import { useEffect, useRef } from "react";
import {
  registerForPush,
  resolveScreen,
  savePushToken,
  setupAndroidChannel,
} from "../services/notificationService";

// Dipasang SEKALI di layout area login. Menangani tiga keadaan aplikasi:
//   Foreground : addNotificationReceivedListener
//   Background : addNotificationResponseReceivedListener (notifikasi diketuk)
//   Cold start : getLastNotificationResponseAsync (aplikasi mati, dibuka notifikasi)
export function useNotificationRouting(userId: string | undefined) {
  const router = useRouter();
  const handled = useRef<Set<string>>(new Set());

  useEffect(() => {
    const openFrom = (response: Notifications.NotificationResponse) => {
      // cold start dan listener bisa memberi respons yang sama: cegah ganda
      const { request, date } = response.notification;
      const key = `${request.identifier}:${date}`;
      if (handled.current.has(key)) return;
      handled.current.add(key);

      const data = response.notification.request.content.data;
      console.log("[notif] diketuk, payload:", data);
      try {
        router.push(resolveScreen(data) as any);
      } catch (e) {
        console.log("[notif] gagal berpindah layar:", e);
      }
    };

    // 1) Cold start
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) openFrom(response);
    });

    // 2) Foreground: hanya mencatat, banner ditampilkan oleh handler
    const receivedSub = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log("[notif] diterima di foreground:", notification.request.content);
      },
    );

    // 3) Notifikasi diketuk (background / foreground)
    const responseSub =
      Notifications.addNotificationResponseReceivedListener(openFrom);

    // wajib dibersihkan agar tidak ada listener ganda
    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [router]);

  // Daftarkan token otomatis setelah login (diam-diam, tanpa alert)
  useEffect(() => {
    if (!userId) return;
    (async () => {
      try {
        await setupAndroidChannel();
        const { token, reason } = await registerForPush();
        if (!token) {
          console.log("[notif] token tidak didaftarkan:", reason);
          return;
        }
        await savePushToken(userId, token);
      } catch (e) {
        console.log("[notif] pendaftaran token gagal:", e);
      }
    })();
  }, [userId]);
}
