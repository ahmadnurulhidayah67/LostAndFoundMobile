import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/**
 * Penyimpanan aman lintas platform.
 * - iOS / Android : expo-secure-store (Keychain / Keystore, terenkripsi hardware)
 * - Web           : localStorage (SecureStore tidak tersedia di web, hanya untuk demo/lab)
 */
const isWeb = Platform.OS === "web";

const webStorage = (): Storage | null => {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
};

export const secureStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (isWeb) return webStorage()?.getItem(key) ?? null;
    return SecureStore.getItemAsync(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (isWeb) {
      webStorage()?.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (isWeb) {
      webStorage()?.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};

// ---- Helper token (Codelab 1) ----
const TOKEN_KEY = "lostfound_user_token";

export async function saveAuthToken(token: string): Promise<void> {
  await secureStorage.setItem(TOKEN_KEY, token);
}

export async function getAuthToken(): Promise<string | null> {
  return secureStorage.getItem(TOKEN_KEY);
}

export async function deleteAuthToken(): Promise<void> {
  await secureStorage.removeItem(TOKEN_KEY);
}

export const storageLabel = isWeb
  ? "Web Browser (localStorage)"
  : Platform.OS === "ios"
    ? "iOS Keychain (SecureStore)"
    : "Android Keystore (SecureStore)";
