import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";
import {
  copyText,
  formatBytes,
  getSignedUrl,
  shareStoredFile,
} from "../services/attachmentService";
import { lostStyles } from "../styles/lostStyles";
import { LostItem } from "../types/lost";
import { formatCoordinates } from "../utils/format";
import { buildReportSummary } from "../utils/summary";

const box = {
  marginTop: 10,
  borderWidth: 1,
  borderColor: "#E2E8F0",
  borderRadius: 8,
  padding: 10,
  backgroundColor: "#F8FAFC",
} as const;
const label = { fontSize: 10, fontWeight: "bold", color: "#64748B" } as const;
const link = { color: "#2563EB", fontWeight: "bold", fontSize: 12 } as const;

// Tambahan di halaman detail: foto bukti, dokumen, salin, dan bagikan.
export default function ReportDetailExtras({ item }: { item: LostItem }) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoLoading, setPhotoLoading] = useState(!!item.photo_path);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!item.photo_path) return;
    let alive = true;
    setPhotoLoading(true);
    getSignedUrl(item.photo_path)
      .then((u) => alive && setPhotoUrl(u))
      .catch(() => alive && setPhotoUrl(null))
      .finally(() => alive && setPhotoLoading(false));
    return () => {
      alive = false;
    };
  }, [item.photo_path]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const flash = (text: string, error = false) => {
    setNotice({ text, error });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(null), 3000);
  };

  // Jalankan aksi; pesan sukses dari hasil fungsi, pesan gagal dari error.
  const run = async (fn: () => Promise<string | void>) => {
    try {
      const msg = await fn();
      if (msg) flash(msg);
    } catch (e: any) {
      flash(e?.message ?? "Aksi gagal.", true);
    }
  };

  const hasGps = item.latitude != null && item.longitude != null;
  const coordText = hasGps
    ? formatCoordinates(item.latitude!, item.longitude!) +
      (item.location_accuracy != null
        ? ` (±${Math.round(item.location_accuracy)} m)`
        : "")
    : "";

  return (
    <View>
      {hasGps && (
        <View style={box}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={label}>LOKASI GPS PERANGKAT</Text>
            <Pressable
              onPress={() =>
                run(async () => {
                  await copyText(coordText);
                  return "Koordinat disalin ke clipboard.";
                })
              }
            >
              <Text style={link}>Salin Koordinat</Text>
            </Pressable>
          </View>
          <Text style={[lostStyles.infoText, { marginTop: 4 }]}>{coordText}</Text>
        </View>
      )}

      {!!item.photo_path && (
        <View style={box}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={label}>FOTO BUKTI KAMERA</Text>
            <Pressable
              onPress={() =>
                run(async () => {
                  await shareStoredFile(item.photo_path!, "foto-bukti.jpg", "image/jpeg");
                })
              }
            >
              <Text style={link}>Bagikan Foto</Text>
            </Pressable>
          </View>
          {photoLoading ? (
            <ActivityIndicator style={{ marginVertical: 24 }} color="#2563EB" />
          ) : photoUrl ? (
            <Image
              source={{ uri: photoUrl }}
              style={{ width: "100%", height: 200, borderRadius: 6, marginTop: 6 }}
              resizeMode="cover"
            />
          ) : (
            <Text style={[lostStyles.infoText, { marginTop: 6 }]}>
              Foto tidak dapat dimuat.
            </Text>
          )}
        </View>
      )}

      {!!item.doc_path && (
        <View style={box}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={label}>DOKUMEN LAMPIRAN</Text>
            <Pressable
              onPress={() =>
                run(async () => {
                  await shareStoredFile(
                    item.doc_path!,
                    item.doc_name ?? "dokumen",
                    item.doc_mime ?? null,
                  );
                })
              }
            >
              <Text style={link}>Bagikan Dokumen</Text>
            </Pressable>
          </View>
          <Text style={[lostStyles.infoText, { marginTop: 4 }]}>
            {item.doc_name ?? "dokumen"}
          </Text>
          <Text style={lostStyles.infoText}>
            {formatBytes(item.doc_size)}
            {item.doc_mime ? ` · ${item.doc_mime}` : ""}
          </Text>
        </View>
      )}

      <Pressable
        style={lostStyles.deviceButton}
        onPress={() =>
          run(async () => {
            await copyText(buildReportSummary(item));
            return "Ringkasan laporan disalin ke clipboard.";
          })
        }
      >
        <Text style={lostStyles.deviceButtonText}>Salin Ringkasan Laporan</Text>
      </Pressable>
      {!!item.contact && (
        <Pressable
          style={lostStyles.deviceButton}
          onPress={() =>
            run(async () => {
              await copyText(item.contact);
              return "Kontak pelapor disalin ke clipboard.";
            })
          }
        >
          <Text style={lostStyles.deviceButtonText}>Salin Kontak Pelapor</Text>
        </Pressable>
      )}

      {notice && (
        <Text
          style={{
            marginTop: 10,
            padding: 8,
            borderRadius: 8,
            fontSize: 12,
            textAlign: "center",
            backgroundColor: notice.error ? "#FEE2E2" : "#DCFCE7",
            color: notice.error ? "#B91C1C" : "#166534",
          }}
        >
          {notice.text}
        </Text>
      )}
    </View>
  );
}
