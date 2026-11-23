import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import {
  createLostItem,
  deleteLostItem,
  fetchLostItems,
  updateLostItemStatus,
} from "../../services/lostService";
import { authStyles as a } from "../../styles/authStyles";
import { lostStyles } from "../../styles/lostStyles";
import { LostItem, LostStatus } from "../../types/lost";
import { formatDate } from "../../utils/format";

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
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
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
    };
    const tempId = `temp-${Date.now()}`;
    const optimistic: LostItem = {
      id: tempId,
      user_id: user.id,
      status: "Proses Dicari",
      created_at: new Date().toISOString(),
      pending: true,
      ...input,
    };

    setError("");
    setItems((prev) => [optimistic, ...prev]);
    setTitle("");
    setLocation("");
    setDescription("");
    setContact("");

    try {
      const saved = await createLostItem(user.id, input);
      setItems((prev) => prev.map((i) => (i.id === tempId ? saved : i)));
    } catch (e: any) {
      // rollback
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
    } catch (e: any) {
      setItems((prev) =>
        [...prev, item].sort((x, y) => y.created_at.localeCompare(x.created_at)),
      );
      setError(`Gagal menghapus: ${e?.message ?? e}`);
    }
  };

  const renderCard = ({ item }: { item: LostItem }) => {
    const isSearching = item.status === "Proses Dicari";
    return (
      <View style={[lostStyles.card, item.pending && { opacity: 0.6 }]}>
        <View style={lostStyles.cardHeader}>
          <Text style={[lostStyles.itemTitle, { flex: 1 }]}>
            {item.pending ? "⏳ " : ""}
            {item.title}
          </Text>
          <Pressable
            onPress={() => handleToggleStatus(item)}
            style={[
              lostStyles.badge,
              { backgroundColor: isSearching ? "#EF4444" : "#10B981" },
            ]}
          >
            <Text style={lostStyles.badgeText}>{item.status}</Text>
          </Pressable>
        </View>

        {!!item.description && (
          <Text style={lostStyles.itemDesc}>{item.description}</Text>
        )}

        <View style={lostStyles.infoRow}>
          <Ionicons name="location-outline" size={14} color="#64748B" />
          <Text style={lostStyles.infoText}>Lokasi Hilang: {item.location}</Text>
        </View>
        <View style={lostStyles.infoRow}>
          <Ionicons name="calendar-outline" size={14} color="#64748B" />
          <Text style={lostStyles.infoText}>{formatDate(item.created_at)}</Text>
        </View>

        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable
            style={[lostStyles.detailButton, { flex: 1 }]}
            disabled={item.pending}
            onPress={() => router.push(`/lost/${item.id}`)}
          >
            <Text style={lostStyles.detailButtonText}>Lihat Detail</Text>
          </Pressable>
          <Pressable
            style={[lostStyles.detailButton, { backgroundColor: "#EF4444" }]}
            disabled={item.pending}
            onPress={() => handleDelete(item)}
          >
            <Text style={lostStyles.detailButtonText}>Hapus</Text>
          </Pressable>
        </View>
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
          onPress={() => router.push("/lab")}
          style={[lostStyles.backButton, { marginTop: 0, marginRight: 8, paddingHorizontal: 12 }]}
        >
          <Text style={lostStyles.detailButtonText}>Lab</Text>
        </Pressable>
        <Pressable
          onPress={signOut}
          style={[lostStyles.backButton, { marginTop: 0, paddingHorizontal: 12 }]}
        >
          <Text style={lostStyles.detailButtonText}>Keluar</Text>
        </Pressable>
      </View>

      <View style={lostStyles.card}>
        <Text style={lostStyles.itemTitle}>Laporkan Barang Hilang</Text>
        <TextInput
          style={[a.input, { marginTop: 8 }]}
          placeholder="Nama barang"
          value={title}
          onChangeText={setTitle}
        />
        <TextInput
          style={[a.input, { marginTop: 8 }]}
          placeholder="Lokasi terakhir"
          value={location}
          onChangeText={setLocation}
        />
        <TextInput
          style={[a.input, { marginTop: 8 }]}
          placeholder="Deskripsi (opsional)"
          value={description}
          onChangeText={setDescription}
          multiline
        />
        <TextInput
          style={[a.input, { marginTop: 8 }]}
          placeholder="Kontak (opsional)"
          value={contact}
          onChangeText={setContact}
          keyboardType="phone-pad"
        />
        <Pressable style={lostStyles.detailButton} onPress={handleCreate}>
          <Text style={lostStyles.detailButtonText}>Kirim Laporan</Text>
        </Pressable>
      </View>

      {!!error && <Text style={[a.message, a.messageError, { marginTop: 0, marginBottom: 12 }]}>{error}</Text>}

      <Text style={lostStyles.subtitle}>
        Laporan Saya: {items.length} laporan
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View style={[lostStyles.container, { justifyContent: "center", alignItems: "center" }]}>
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
          <Text style={{ textAlign: "center", color: "#94A3B8", marginTop: 24 }}>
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
