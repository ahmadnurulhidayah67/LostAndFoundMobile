import { Text, View } from "react-native";
import { LostItem } from "../types/lost";

// Penanda bukti di kartu laporan: GPS, Foto, Dokumen.
export default function EvidenceBadges({ item }: { item: LostItem }) {
  const tags: string[] = [];
  if (item.latitude != null) tags.push("GPS");
  if (item.photo_path) tags.push("Foto");
  if (item.doc_path) tags.push("Dokumen");
  if (!tags.length) return null;

  return (
    <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
      {tags.map((t) => (
        <View
          key={t}
          style={{
            backgroundColor: "#DBEAFE",
            borderRadius: 6,
            paddingHorizontal: 8,
            paddingVertical: 2,
          }}
        >
          <Text style={{ color: "#1D4ED8", fontSize: 10, fontWeight: "bold" }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}
