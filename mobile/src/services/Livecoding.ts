import * as documentPicker from "expo-document-picker";

// Library live coding 3 document picker
//Nama:Ahmad Nurul Hidaya
//Nim:202410370110067
export const pickDocument =
  async (): Promise<documentPicker.DocumentResult> => {
    const { status } = await documentPicker.requestPermissionsAsync();
    if (status !== "granted") {
      throw new Error("Izin dokumen ditolak. Aktifkan lewat Pengaturan.");
    }

    const result = await documentPicker.getDocumentAsync();
    if (result.canceled) {
      throw new Error("Pemilihan dokumen dibatalkan.");
    }
    return result;
  };
