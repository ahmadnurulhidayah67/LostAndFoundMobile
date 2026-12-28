import { supabase } from "../lib/supabase";
import { LostItem, LostStatus, NewLostItem } from "../types/lost";

export const delay = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

// SELECT: terbaru dulu. semua laporan bisa dilihat user yang login.
export const fetchLostItems = async (): Promise<LostItem[]> => {
  const { data, error } = await supabase
    .from("lost_reports")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as LostItem[];
};

export const fetchLostItemById = async (id: string): Promise<LostItem> => {
  const { data, error } = await supabase
    .from("lost_reports")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error("Laporan barang hilang tidak ditemukan di server!");
  return data as LostItem;
};

// INSERT: user_id berasal dari user yang sedang authenticated
export const createLostItem = async (
  userId: string,
  input: NewLostItem,
): Promise<LostItem> => {
  const { data, error } = await supabase
    .from("lost_reports")
    .insert([{ ...input, user_id: userId }])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as LostItem;
};

// UPDATE
export const updateLostItemStatus = async (
  id: string,
  status: LostStatus,
): Promise<void> => {
  const { data, error } = await supabase
    .from("lost_reports")
    .update({ status })
    .eq("id", id)
    .select("id");

  if (error) throw new Error(error.message);
  // RLS tidak melempar error saat menolak, hanya 0 baris yang berubah
  if (!data?.length) throw new Error("Hanya pemilik yang boleh mengubah laporan ini.");
};

// DELETE
export const deleteLostItem = async (id: string): Promise<void> => {
  const { data, error } = await supabase
    .from("lost_reports")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("Hanya pemilik yang boleh menghapus laporan ini.");
};

// Modul 3: tetap dipertahankan
export const fetchPublicApiData = async () => {
  try {
    const response = await fetch("https://dummyjson.com/test");
    const data = await response.json();
    return data;
  } catch (error) {
    throw error;
  }
};
