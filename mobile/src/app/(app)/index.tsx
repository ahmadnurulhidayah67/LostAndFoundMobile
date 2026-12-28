import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import EvidenceBadges from "../../components/EvidenceBadges";
import EvidenceFields from "../../components/EvidenceFields";
import { useAuth } from "../../context/AuthContext";
import {
  DocAttachment,
  PhotoAttachment,
  UploadedAttachments,
  copyText,
  removeAttachments,
  uploadAttachments,
} from "../../services/attachmentService";
import {
  getCurrentCoordinates,
  pickContactNumber,
} from "../../services/deviceAccess";
import {
  createLostItem,
  deleteLostItem,
  fetchLostItems,
  updateLostItemStatus,
} from "../../services/lostService";
import {
  cancelReportReminder,
  loadReminders,
  notifyNow,
  scheduleReportReminder,
} from "../../services/notificationService";
import { authStyles as a } from "../../styles/authStyles";
import { lostStyles } from "../../styles/lostStyles";
import { Coordinates, LostItem, LostStatus } from "../../types/lost";
import { formatCoordinates, formatDate } from "../../utils/format";

export default function LostBoardScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();

  const [items, setItems] = useState<LostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // form laporan baru
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [contact, setContact] = useState("");

  // akses perangkat (Modul 5)
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);

  // foto bukti (kamera), dokumen lampiran, dan pesan singkat
  const [photo, setPhoto] = useState<PhotoAttachment | null>(null);
  const [doc, setDoc] = useState<DocAttachment | null>(null);
  const [notice, setNotice] = useState("");

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(""), 3000);
  };

  // pengingat terjadwal (Modul 6): reportId -> notificationId
  const [reminders, setReminders] = useState<Record<string, string>>({});

  const callsign: string =
    (user?.user_metadata?.callsign as string | undefined) ?? "Pelapor";

  const load = useCallback(async () => {
    setError("");
    try {
      setItems(await fetchLostItems());
    } catch (e: any) {
      setError(e?.message ?? "Gagal memuat laporan.");
    }
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
    loadReminders().then(setReminders);
  }, [load]);

  // PENGINGAT: pilih interval sekali jalan atau alarm harian
  const handleReminder = (item: LostItem) => {
    const schedule = async (
      kind: Parameters<typeof scheduleReportReminder>[1],
    ) => {
      try {
        await scheduleReportReminder(item, kind);
        setReminders(await loadReminders());
        Alert.alert("Pengingat dibuat", "Kami akan mengingatkan kamu.");
      } catch (e: any) {
        setError(e?.message ?? "Gagal membuat pengingat.");
      }
    };
    Alert.alert("Ingatkan saya", item.title, [
      {
        text: "30 menit lagi",
        onPress: () => schedule({ type: "interval", seconds: 30 * 60 }),
      },
      {
        text: "Setiap hari 09.00",
        onPress: () => schedule({ type: "daily", hour: 9, minute: 0 }),
      },
      { text: "Tutup", style: "cancel" },
    ]);
  };

  const handleCancelReminder = async (item: LostItem) => {
    await cancelReportReminder(item.id);
    setReminders(await loadReminders());
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  // LOKASI: ambil titik GPS untuk laporan yang sedang diisi
  const handleGetLocation = async () => {
    setError("");
    setLocating(true);
    try {
      const c = await getCurrentCoordinates();
      setCoords(c);
      if (c.location_accuracy != null) {
        flash(`Akurasi GPS ±${Math.round(c.location_accuracy)} m`);
      }
    } catch (e: any) {
      setError(e?.message ?? "Gagal mengambil lokasi.");
    } finally {
      setLocating(false);
    }
  };

  // SALIN: koordinat yang baru diambil ke clipboard
  const handleCopyCoords = async () => {
    if (!coords) return;
    try {
      await copyText(formatCoordinates(coords.latitude, coords.longitude));
      flash("Koordinat disalin ke clipboard.");
    } catch (e: any) {
      setError(e?.message ?? "Gagal menyalin koordinat.");
    }
  };

  // KONTAK: isi field kontak dari buku telepon
  const handlePickContact = async () => {
    setError("");
    try {
      const phone = await pickContactNumber();
      if (phone) setContact(phone);
    } catch (e: any) {
      setError(e?.message ?? "Gagal membuka kontak.");
    }
  };

  // CREATE dengan Optimistic UI
  const handleCreate = async () => {
    if (!user) return;
    const cleanTitle = title.trim();
    const cleanLocation = location.trim();
    if (!cleanTitle || !cleanLocation) {
      setError("Judul dan lokasi hilang wajib diisi.");
      return;
    }

    const input = {
      title: cleanTitle,
      location: cleanLocation,
      description: description.trim(),
      contact: contact.trim(),
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
      location_accuracy: coords?.location_accuracy ?? null,
    };
    const sendPhoto = photo;
    const sendDoc = doc;
    const tempId = `temp-${Date.now()}`;
    const optimistic: LostItem = {
      id: tempId,
      user_id: user.id,
      status: "Proses Dicari",
      created_at: new Date().toISOString(),
      pending: true,
      ...input,
      // selama pending, penanda bukti memakai URI lokal
      photo_path: sendPhoto?.uri ?? null,
      doc_path: sendDoc?.uri ?? null,
      doc_name: sendDoc?.name ?? null,
    };

    setError("");
    setItems((prev) => [optimistic, ...prev]);
    setTitle("");
    setLocation("");
    setDescription("");
    setContact("");
    setCoords(null);
    setPhoto(null);
    setDoc(null);

    let uploaded: UploadedAttachments = {};
    try {
      // berkas diunggah dulu; hasilnya (path) ikut disimpan di baris laporan
      uploaded = await uploadAttachments(user.id, sendPhoto, sendDoc);
      const saved = await createLostItem(user.id, { ...input, ...uploaded });
      setItems((prev) => prev.map((i) => (i.id === tempId ? saved : i)));
      flash("✓ Laporan tersimpan");
      notifyNow("Laporan terkirim", `"${saved.title}" tersimpan.`, {
        screen: `/lost/${saved.id}`,
        reportId: saved.id,
      });
    } catch (e: any) {
      // rollback (berkas yang sudah terunggah ikut dibersihkan)
      await removeAttachments({ ...optimistic, ...uploaded });
      setItems((prev) => prev.filter((i) => i.id !== tempId));
      setError(`Gagal membuat laporan: ${e?.message ?? e}`);
    }
  };

  // UPDATE status dengan Optimistic UI
  const handleToggleStatus = async (item: LostItem) => {
    if (item.pending) return;
    const next: LostStatus =
      item.status === "Proses Dicari" ? "Selesai" : "Proses Dicari";
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, status: next } : i)),
    );
    try {
      await updateLostItemStatus(item.id, next);
      if (next === "Selesai") {
        // sudah ketemu: pengingat tidak diperlukan lagi
        await handleCancelReminder(item);
        notifyNow("Barang ditemukan", `"${item.title}" ditandai selesai.`, {
          screen: `/lost/${item.id}`,
          reportId: item.id,
        });
      }
    } catch (e: any) {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: item.status } : i)),
      );
      setError(`Gagal mengubah status: ${e?.message ?? e}`);
    }
  };

  // DELETE dengan Optimistic UI
  const handleDelete = async (item: LostItem) => {
    if (item.pending) return;
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    try {
      await deleteLostItem(item.id);
      await removeAttachments(item);
      await handleCancelReminder(item);
    } catch (e: any) {
      setItems((prev) =>
        [...prev, item].sort((x, y) =>
          y.created_at.localeCompare(x.created_at),
        ),
      );
      setError(`Gagal menghapus: ${e?.message ?? e}`);
    }
  };

  const renderCard = ({ item }: { item: LostItem }) => {
    const isSearching = item.status === "Proses Dicari";
    const isOwner = item.user_id === user?.id;
    return (
      <View style={[lostStyles.card, item.pending && { opacity: 0.6 }]}>
        <View style={lostStyles.cardHeader}>
          <Text style={[lostStyles.itemTitle, { flex: 1 }]}>
            {item.pending ? "⏳ " : ""}
            {item.title}
          </Text>
          <Pressable
            onPress={() => handleToggleStatus(item)}
            disabled={!isOwner}
            style={[
              lostStyles.badge,
              { backgroundColor: isSearching ? "#EF4444" : "#10B981" },
            ]}
          >
            <Text style={lostStyles.badgeText}>{item.status}</Text>
          </Pressable>
        </View>

        <Text style={lostStyles.infoText}>
          {isOwner ? "Laporan saya" : "Laporan pengguna lain"}
        </Text>

        {!!item.description && (
          <Text style={lostStyles.itemDesc}>{item.description}</Text>
        )}

        <View style={lostStyles.infoRow}>
          <Ionicons name="location-outline" size={14} color="#64748B" />
          <Text style={lostStyles.infoText}>
            Lokasi Hilang: {item.location}
          </Text>
        </View>
        {item.latitude != null && (
          <View style={lostStyles.infoRow}>
            <Ionicons name="navigate-outline" size={14} color="#64748B" />
            <Text style={lostStyles.infoText}>Titik GPS tersimpan</Text>
          </View>
        )}
        <View style={lostStyles.infoRow}>
          <Ionicons name="calendar-outline" size={14} color="#64748B" />
          <Text style={lostStyles.infoText}>{formatDate(item.created_at)}</Text>
        </View>
        <EvidenceBadges item={item} />

        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable
            style={[lostStyles.detailButton, { flex: 1 }]}
            disabled={item.pending}
            onPress={() => router.push(`/lost/${item.id}`)}
          >
            <Text style={lostStyles.detailButtonText}>Lihat Detail</Text>
          </Pressable>
          {isOwner && (
            <Pressable
              style={[lostStyles.detailButton, { backgroundColor: "#EF4444" }]}
              disabled={item.pending}
              onPress={() => handleDelete(item)}
            >
              <Text style={lostStyles.detailButtonText}>Hapus</Text>
            </Pressable>
          )}
        </View>
        {isOwner && isSearching && (
          <Pressable
            style={lostStyles.deviceButton}
            disabled={item.pending}
            onPress={() =>
              reminders[item.id]
                ? handleCancelReminder(item)
                : handleReminder(item)
            }
          >
            <Text style={lostStyles.deviceButtonText}>
              {reminders[item.id] ? "Batalkan Pengingat" : "Ingatkan Saya"}
            </Text>
          </Pressable>
        )}
      </View>
    );
  };

  const header = (
    <View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={lostStyles.titleHeader}>Halo, {callsign}</Text>
          <Text style={[lostStyles.subtitle, { marginBottom: 0 }]}>
            {user?.email}
          </Text>
        </View>
        <Pressable
          onPress={signOut}
          style={[
            lostStyles.backButton,
            { marginTop: 0, paddingHorizontal: 12 },
          ]}
        >
          <Text style={lostStyles.detailButtonText}>Keluar</Text>
        </Pressable>
      </View>

      <View style={lostStyles.card}>
        <Text style={lostStyles.itemTitle}>Laporkan Barang Hilang</Text>
        <TextInput
          style={[a.input, { marginTop: 8 }]}
          placeholder="Nama barang"
          placeholderTextColor="#94A3B8"
          value={title}
          onChangeText={setTitle}
        />
        <TextInput
          style={[a.input, { marginTop: 8 }]}
          placeholder="Lokasi terakhir"
          placeholderTextColor="#94A3B8"
          value={location}
          onChangeText={setLocation}
        />
        <TextInput
          style={[a.input, { marginTop: 8 }]}
          placeholder="Deskripsi (opsional)"
          placeholderTextColor="#94A3B8"
          value={description}
          onChangeText={setDescription}
          multiline
        />
        <TextInput
          style={[a.input, { marginTop: 8 }]}
          placeholder="Kontak (opsional)"
          placeholderTextColor="#94A3B8"
          value={contact}
          onChangeText={setContact}
          keyboardType="phone-pad"
        />
        <Pressable style={lostStyles.deviceButton} onPress={handlePickContact}>
          <Text style={lostStyles.deviceButtonText}>Pilih dari Kontak</Text>
        </Pressable>

        <Pressable
          style={lostStyles.deviceButton}
          onPress={handleGetLocation}
          disabled={locating}
        >
          <Text style={lostStyles.deviceButtonText}>
            {locating
              ? "Mengambil lokasi..."
              : coords
                ? "Perbarui Titik GPS"
                : "Ambil Titik GPS"}
          </Text>
        </Pressable>
        {coords && (
          <View style={lostStyles.infoRow}>
            <Text style={[lostStyles.infoText, { flex: 1 }]}>
              {formatCoordinates(coords.latitude, coords.longitude)}
              {coords.location_accuracy != null &&
                ` (akurasi ±${Math.round(coords.location_accuracy)} m)`}
            </Text>
            <Pressable onPress={handleCopyCoords}>
              <Text
                style={[
                  lostStyles.removeText,
                  { color: "#2563EB", marginRight: 12 },
                ]}
              >
                Salin
              </Text>
            </Pressable>
            <Pressable onPress={() => setCoords(null)}>
              <Text style={lostStyles.removeText}>Hapus titik</Text>
            </Pressable>
          </View>
        )}

        <EvidenceFields
          photo={photo}
          doc={doc}
          onPhotoChange={setPhoto}
          onDocChange={setDoc}
          onError={setError}
        />

        <Pressable
          style={[lostStyles.detailButton, locating && { opacity: 0.5 }]}
          onPress={handleCreate}
          disabled={locating}
        >
          <Text style={lostStyles.detailButtonText}>Kirim Laporan</Text>
        </Pressable>
      </View>

      {!!error && (
        <Text
          style={[
            a.message,
            a.messageError,
            { marginTop: 0, marginBottom: 12 },
          ]}
        >
          {error}
        </Text>
      )}
      {!!notice && (
        <Text
          style={[a.message, a.messageOk, { marginTop: 0, marginBottom: 12 }]}
        >
          {notice}
        </Text>
      )}

      <Text style={lostStyles.subtitle}>
        Semua Laporan: {items.length} laporan
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View
        style={[
          lostStyles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={{ marginTop: 12, color: "#64748B", fontSize: 13 }}>
          Memuat laporan dari cloud...
        </Text>
      </View>
    );
  }

  return (
    <View style={lostStyles.container}>
      <FlatList
        data={items}
        renderItem={renderCard}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <Text
            style={{ textAlign: "center", color: "#94A3B8", marginTop: 24 }}
          >
            Belum ada laporan. Buat laporan pertama di atas.
          </Text>
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
