export type LostStatus = 'Proses Dicari' | 'Selesai';

export interface Coordinates {
  latitude: number;
  longitude: number;
  /** radius ketidakpastian dalam meter, bisa null */
  location_accuracy: number | null;
}

/** Foto bukti dan dokumen lampiran. Semua boleh kosong. */
export interface Attachments {
  /** lokasi berkas di Supabase Storage (atau URI lokal selama laporan masih pending) */
  photo_path?: string | null;
  photo_width?: number | null;
  photo_height?: number | null;
  doc_path?: string | null;
  doc_name?: string | null;
  doc_size?: number | null;
  doc_mime?: string | null;
}

export interface LostItem extends Attachments {
  readonly id: string;
  user_id: string;
  title: string;
  description: string;
  location: string;
  contact: string;
  /** null kalau laporan dibuat tanpa titik GPS */
  latitude: number | null;
  longitude: number | null;
  location_accuracy: number | null;
  status: LostStatus;
  created_at: string;
  /** true selama data masih dikirim ke server (Optimistic UI) */
  pending?: boolean;
}

export interface NewLostItem extends Attachments {
  title: string;
  description: string;
  location: string;
  contact: string;
  latitude: number | null;
  longitude: number | null;
  location_accuracy: number | null;
}
