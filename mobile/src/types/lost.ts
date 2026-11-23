export type LostStatus = 'Proses Dicari' | 'Selesai';

export interface LostItem {
  readonly id: string;
  user_id: string;
  title: string;
  description: string;
  location: string;
  contact: string;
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
}
