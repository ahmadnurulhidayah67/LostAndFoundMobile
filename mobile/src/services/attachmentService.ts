import * as Clipboard from "expo-clipboard";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import { supabase } from "../lib/supabase";
import { LostItem } from "../types/lost";

// Bucket privat di Supabase Storage (lihat supabase/lost_reports_attachments.sql).
// Isi bucket hanya bisa dibaca pemiliknya lewat signed URL.
const BUCKET = "lost-attachments";
export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface PhotoAttachment {
  uri: string;
  width: number;
  height: number;
}

export interface DocAttachment {
  uri: string;
  name: string;
  size: number | null;
  mimeType: string | null;
}

/** Kolom tambahan di tabel lost_reports setelah unggah selesai. */
export interface UploadedAttachments {
  photo_path?: string;
  photo_width?: number;
  photo_height?: number;
  doc_path?: string;
  doc_name?: string;
  doc_size?: number | null;
  doc_mime?: string | null;
}

export const formatBytes = (n: number | null | undefined): string => {
  if (n == null) return "ukuran tidak diketahui";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
};

const safeName = (name: string): string =>
  name.replace(/[^\w.\-]+/g, "_").slice(-80) || "berkas";

// ---- expo-document-picker: pilih berkas pendukung ----
// Mengembalikan null kalau pengguna membatalkan.
export const pickDocument = async (): Promise<DocAttachment | null> => {
  const res = await DocumentPicker.getDocumentAsync({
    type: "*/*",
    multiple: false,
    copyToCacheDirectory: true, // wajib true supaya berkas bisa dibaca saat diunggah
  });
  if (res.canceled || !res.assets?.length) return null;

  const a = res.assets[0];
  if (a.size != null && a.size > MAX_FILE_BYTES) {
    throw new Error(`Ukuran berkas maksimal ${formatBytes(MAX_FILE_BYTES)}.`);
  }
  return {
    uri: a.uri,
    name: a.name,
    size: a.size ?? null,
    mimeType: a.mimeType ?? null,
  };
};

// ---- expo-clipboard: salin teks ----
export const copyText = async (text: string): Promise<void> => {
  await Clipboard.setStringAsync(text);
};

// ---- Unggah ke Supabase Storage ----
const readBytes = async (uri: string): Promise<Uint8Array> => {
  try {
    return await new File(uri).bytes(); // API baru expo-file-system (SDK 57)
  } catch {
    const res = await fetch(uri); // cadangan kalau URI tidak bisa dibuka File
    return new Uint8Array(await res.arrayBuffer());
  }
};

// Unggah foto dan/atau dokumen. Kalau salah satu gagal, yang sudah naik dihapus lagi.
export const uploadAttachments = async (
  userId: string,
  photo: PhotoAttachment | null,
  doc: DocAttachment | null,
): Promise<UploadedAttachments> => {
  const out: UploadedAttachments = {};
  const done: string[] = [];
  const stamp = Date.now();

  try {
    if (photo) {
      const path = `${userId}/${stamp}-foto.jpg`;
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, await readBytes(photo.uri), { contentType: "image/jpeg" });
      if (error) throw new Error(`Gagal mengunggah foto: ${error.message}`);
      done.push(path);
      out.photo_path = path;
      out.photo_width = photo.width;
      out.photo_height = photo.height;
    }
    if (doc) {
      const path = `${userId}/${stamp}-${safeName(doc.name)}`;
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, await readBytes(doc.uri), {
          contentType: doc.mimeType ?? "application/octet-stream",
        });
      if (error) throw new Error(`Gagal mengunggah dokumen: ${error.message}`);
      done.push(path);
      out.doc_path = path;
      out.doc_name = doc.name;
      out.doc_size = doc.size;
      out.doc_mime = doc.mimeType;
    }
  } catch (e) {
    if (done.length) await supabase.storage.from(BUCKET).remove(done);
    throw e;
  }
  return out;
};

// Hapus berkas milik laporan (dipanggil setelah laporan dihapus). Gagal diabaikan.
export const removeAttachments = async (item: LostItem): Promise<void> => {
  const paths = [item.photo_path, item.doc_path].filter(
    (p): p is string => !!p && !p.includes("://"),
  );
  if (!paths.length) return;
  try {
    await supabase.storage.from(BUCKET).remove(paths);
  } catch {
    /* berkas yatim tidak mengganggu aplikasi */
  }
};

export const getSignedUrl = async (path: string): Promise<string> => {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, 60 * 60);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? "Gagal membuat tautan berkas.");
  }
  return data.signedUrl;
};

// ---- expo-sharing: bagikan berkas lewat menu berbagi ponsel ----
// Sharing hanya menerima berkas lokal, jadi unduh dulu ke cache.
export const shareStoredFile = async (
  path: string,
  fileName: string,
  mimeType: string | null,
): Promise<void> => {
  if (Platform.OS === "web") {
    throw new Error("Berbagi berkas hanya tersedia di Android/iOS.");
  }
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("Fitur berbagi tidak tersedia di perangkat ini.");
  }

  const url = await getSignedUrl(path);
  const target = `${FileSystem.cacheDirectory}${Date.now()}-${safeName(fileName)}`;
  const res = await FileSystem.downloadAsync(url, target);
  if (res.status !== 200) {
    throw new Error("Gagal mengunduh berkas untuk dibagikan.");
  }
  await Sharing.shareAsync(res.uri, {
    mimeType: mimeType ?? undefined,
    dialogTitle: `Bagikan ${fileName}`,
  });
};
