import * as Contacts from "expo-contacts/legacy";
import * as Location from "expo-location";
import { Platform } from "react-native";
import { Coordinates } from "../types/lost";

// ---- Library 1: expo-location (dibahas di Modul 5) ----
export const getCurrentCoordinates = async (): Promise<Coordinates> => {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") {
    throw new Error("Izin lokasi ditolak. Aktifkan lewat Pengaturan.");
  }

  const gpsOn = await Location.hasServicesEnabledAsync();
  if (!gpsOn) {
    throw new Error("GPS belum aktif. Nyalakan layanan lokasi di perangkat.");
  }

  const { coords } = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });

  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    location_accuracy: coords.accuracy,
  };
};

// ---- Library 2: expo-contacts (library tambahan) ----
export const pickContactNumber = async (): Promise<string | null> => {
  if (Platform.OS === "web") {
    throw new Error("Pemilih kontak hanya tersedia di Android/iOS.");
  }

  const { status } = await Contacts.requestPermissionsAsync();
  if (status !== "granted") {
    throw new Error("Izin kontak ditolak. Aktifkan lewat Pengaturan.");
  }

  const contact = await Contacts.presentContactPickerAsync();
  if (!contact) return null;

  const phone = contact.phoneNumbers?.[0]?.number;
  if (!phone) {
    throw new Error(`Kontak "${contact.name}" tidak punya nomor telepon.`);
  }
  return phone;
};
