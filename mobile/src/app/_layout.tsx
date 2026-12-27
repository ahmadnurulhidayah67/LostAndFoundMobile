import { Slot, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { AuthProvider, useAuth } from "../context/AuthContext";

function RootNavigator() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    // Aturan 1: masih memeriksa sesi -> jangan redirect
    if (isLoading) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!session && !inAuthGroup) {
      // Aturan 2: belum login tapi masuk area app
      router.replace("/(auth)/login");
    } else if (session && inAuthGroup) {
      // Aturan 3: sudah login tapi masih di halaman login
      router.replace("/");
    }
  }, [session, isLoading, segments]);

  return (
    <>
      <Slot />
      {/* Perisai pemuatan: cegah flicker layar login saat sesi dipulihkan */}
      {isLoading && (
        <View style={styles.overlay}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      )}
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#F8FAFC",
    justifyContent: "center",
    alignItems: "center",
  },
});
