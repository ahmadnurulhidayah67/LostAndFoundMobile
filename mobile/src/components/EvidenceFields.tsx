import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import {
  DocAttachment,
  PhotoAttachment,
  formatBytes,
  pickDocument,
} from "../services/attachmentService";
import { lostStyles } from "../styles/lostStyles";
import CameraModal from "./CameraModal";

type Props = {
  photo: PhotoAttachment | null;
  doc: DocAttachment | null;
  onPhotoChange: (photo: PhotoAttachment | null) => void;
  onDocChange: (doc: DocAttachment | null) => void;
  onError: (message: string) => void;
};

const box = {
  marginTop: 8,
  borderWidth: 1,
  borderColor: "#E2E8F0",
  borderRadius: 8,
  padding: 10,
  backgroundColor: "#F8FAFC",
} as const;
const label = { fontSize: 10, fontWeight: "bold", color: "#64748B" } as const;

// Bagian form untuk foto bukti (kamera) dan dokumen lampiran (document picker).
export default function EvidenceFields({
  photo,
  doc,
  onPhotoChange,
  onDocChange,
  onError,
}: Props) {
  const [cameraOpen, setCameraOpen] = useState(false);

  const handlePickDoc = async () => {
    try {
      const picked = await pickDocument();
      if (picked) onDocChange(picked);
    } catch (e: any) {
      onError(e?.message ?? "Gagal memilih dokumen.");
    }
  };

  return (
    <View>
      <Pressable style={lostStyles.deviceButton} onPress={() => setCameraOpen(true)}>
        <Text style={lostStyles.deviceButtonText}>
          {photo ? "Foto Ulang Bukti" : "Ambil Foto Bukti"}
        </Text>
      </Pressable>
      <Pressable style={lostStyles.deviceButton} onPress={handlePickDoc}>
        <Text style={lostStyles.deviceButtonText}>
          {doc ? "Ganti Dokumen" : "Lampirkan Dokumen"}
        </Text>
      </Pressable>

      {photo && (
        <View style={box}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={label}>
              FOTO BUKTI ({photo.width}x{photo.height})
            </Text>
            <Pressable onPress={() => onPhotoChange(null)}>
              <Text style={lostStyles.removeText}>Hapus</Text>
            </Pressable>
          </View>
          <Image
            source={{ uri: photo.uri }}
            style={{ width: "100%", height: 160, borderRadius: 6, marginTop: 6 }}
            resizeMode="cover"
          />
        </View>
      )}

      {doc && (
        <View style={box}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={label}>DOKUMEN LAMPIRAN</Text>
            <Pressable onPress={() => onDocChange(null)}>
              <Text style={lostStyles.removeText}>Hapus</Text>
            </Pressable>
          </View>
          <Text style={[lostStyles.infoText, { marginTop: 4 }]}>Nama: {doc.name}</Text>
          <Text style={lostStyles.infoText}>Ukuran: {formatBytes(doc.size)}</Text>
          <Text style={lostStyles.infoText}>
            Jenis: {doc.mimeType ?? "tidak diketahui"}
          </Text>
        </View>
      )}

      <CameraModal
        visible={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCaptured={onPhotoChange}
        onError={onError}
      />
    </View>
  );
}
