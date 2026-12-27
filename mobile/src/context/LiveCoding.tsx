import { LostItem } from "@/types/lost";
import { Session, User } from "@supabase/supabase-js";
import React, { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  isLoading: true,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  //nomor1
  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => {
        setSession(data.session);
        setUser(data.session?.user ?? null);
      })
      .catch((e) => {
        console.log("Gagal memulihkan sesi:", e);
        setSession(null);
        setUser(null);
      })
      .finally(() => setIsLoading(false));

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        console.log("Auth Event Fired:", event);
        setSession(newSession);
        setUser(newSession?.user ?? null);
      },
    );

    void testCloudBridge();

    return () => listener.subscription.unsubscribe();
  }, []);

  //nomor 2
  testCloudBridge();
  async function testclou(id: string): Promise<LostItem> {
    const { data, error } = await supabase
      .from("lost_reports")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data)
      throw new Error("Laporan barang hilang tidak ditemukan di server!");
    return data as LostItem;
  }

  //nomor 3
  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, isLoading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
function testCloudBridge() {
  throw new Error("Function not implemented.");
}
