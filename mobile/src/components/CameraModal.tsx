import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import { Linking, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { PhotoAttachment } from "../services/attachmentService";

type Props = {
  visible: boolean;
  onClose: () => void;
  onCaptured: (photo: PhotoAttachment) => void;
  onError: (message: string) => void;
};

// Layar kamera penuh untuk memotret foto bukti barang (expo-camera).
export default function CameraModal({ visible, onClose, onCaptured, onError }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [facing, setFacing] = useState<"front" | "back">("back");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setReady(false);
    onClose();
  };

  const snap = async () => {
    if (!cameraRef.current || !ready || busy) return;
    setBusy(true);
    try {
      const pic = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      if (!pic?.uri) throw new Error("Foto gagal diambil.");
      onCaptured({ uri: pic.uri, width: pic.width, height: pic.height });
      close();
    } catch (e: any) {
      onError(e?.message ?? "Foto gagal diambil.");
    } finally {
      setBusy(false);
    }
  };

  const renderBody = () => {
    if (!permission) return <View style={s.fill} />;

    if (!permission.granted) {
      return (
        <View style={[s.fill, s.center]}>
          <Text style={s.info}>
            Izin kamera diperlukan untuk memotret foto bukti barang.
          </Text>
          {permission.canAskAgain ? (
            <Pressable style={s.primary} onPress={requestPermission}>
              <Text style={s.primaryText}>Izinkan Kamera</Text>
            </Pressable>
          ) : (
            <Pressable style={s.primary} onPress={() => Linking.openSettings()}>
              <Text style={s.primaryText}>Buka Pengaturan</Text>
            </Pressable>
          )}
          <Pressable style={s.ghost} onPress={close}>
            <Text style={s.ghostText}>Batal</Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={s.fill}>
        <CameraView
          ref={cameraRef}
          style={s.fill}
          facing={facing}
          mode="picture"
          onCameraReady={() => setReady(true)}
        />
        <View style={s.controls}>
          <Pressable onPress={close} style={s.side}>
            <Text style={s.sideText}>Batal</Text>
          </Pressable>
          <Pressable
            onPress={snap}
            disabled={!ready || busy}
            style={[s.shutterOuter, (!ready || busy) && { opacity: 0.4 }]}
          >
            <View style={s.shutterInner} />
          </Pressable>
          <Pressable
            onPress={() => setFacing((f) => (f === "back" ? "front" : "back"))}
            style={s.side}
          >
            <Text style={s.sideText}>Balik</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={close}
      statusBarTranslucent
    >
      {/* CameraView hanya dipasang saat modal terbuka, sesuai anjuran dokumentasi */}
      {visible ? renderBody() : null}
    </Modal>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: "#000" },
  center: { justifyContent: "center", alignItems: "center", padding: 24, gap: 12 },
  info: { color: "#E2E8F0", textAlign: "center", fontSize: 14, marginBottom: 8 },
  primary: {
    backgroundColor: "#2563EB",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  primaryText: { color: "#FFF", fontWeight: "bold" },
  ghost: { paddingVertical: 8, paddingHorizontal: 16 },
  ghostText: { color: "#94A3B8", fontWeight: "bold" },
  controls: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 36,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  side: { width: 80, alignItems: "center", padding: 12 },
  sideText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
  shutterOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: "#FFF",
    justifyContent: "center",
    alignItems: "center",
  },
  shutterInner: { width: 54, height: 54, borderRadius: 27, backgroundColor: "#FFF" },
});
