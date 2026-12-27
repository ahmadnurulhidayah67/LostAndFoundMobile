export type LostStatus = 'Proses Dicari' | 'Selesai';

export interface Coordinates {
  latitude: number;
  longitude: number;
  /** radius ketidakpastian dalam meter, bisa null */
  location_accuracy: number | null;
}

export interface LostItem {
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

export interface NewLostItem {
  title: string;
  description: string;
  location: string;
  contact: string;
  latitude: number | null;
  longitude: number | null;
  location_accuracy: number | null;
}
