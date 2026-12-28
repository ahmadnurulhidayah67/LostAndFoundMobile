# InfoTitip (Lost & Found)

Aplikasi mobile untuk melaporkan barang hilang. Dibuat dengan Expo (React Native) dan Supabase.

## Fitur

- Daftar dan masuk dengan email dan kata sandi
- Membuat laporan: nama barang, lokasi terakhir, deskripsi, kontak
- Mengambil titik GPS dan membukanya di peta
- Mengisi kontak dari buku telepon
- Melampirkan foto bukti (kamera) dan dokumen (maksimal 10 MB per berkas)
- Melihat semua laporan dan detailnya
- Menandai laporan selesai dan menghapus laporan (pemilik saja)
- Pengingat: 30 menit lagi atau setiap hari pukul 09.00
- Menyalin koordinat, kontak, dan ringkasan laporan; membagikan lampiran
- Notifikasi lokal dan pendaftaran token push

## Hak akses

| Aksi | Pelapor | User lain |
|---|---|---|
| Melihat laporan dan lampiran | Ya | Ya |
| Mengubah status | Ya | Tidak |
| Menghapus laporan | Ya | Tidak |

Aturan ini dijaga oleh Row Level Security di database. Semua user yang sudah login bisa melihat kontak, lokasi GPS, foto, dan dokumen pada laporan, jadi jangan unggah dokumen sensitif.

## Teknologi

- Expo SDK 57, React Native 0.86, TypeScript
- Expo Router (navigasi berbasis file)
- Supabase: Auth, Database (PostgreSQL), Storage
- expo-secure-store untuk menyimpan sesi (di web memakai localStorage)

## Persiapan

Yang dibutuhkan: Node.js, akun Supabase, dan HP Android/iOS atau emulator.

### 1. Siapkan database

Di Supabase Dashboard > SQL Editor, jalankan isi file di folder `supabase/` sesuai urutan ini:

1. `lost_reports.sql` (sekali saja)
2. `lost_reports_location.sql`
3. `lost_reports_attachments.sql`
4. `push_tokens.sql` (sekali saja)
5. `lost_reports_shared.sql`

### 2. Isi konfigurasi

Salin `.env.example` menjadi `.env`, lalu isi dengan data dari pengaturan API proyek Supabase:

```
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=isi-anon-key
```

Jangan pernah memakai `service_role` key di aplikasi.

### 3. Jalankan

Dari folder `mobile`:

```bash
npm install
npx expo start
```

Push notification jarak jauh tidak didukung di Expo Go Android. Gunakan development build untuk mencobanya.

## Membuat APK

```bash
npx eas-cli login
npx eas-cli build --platform android --profile preview
```

Sebelum build:

- Tambahkan kedua variabel `EXPO_PUBLIC_...` ke environment `preview` di EAS, karena file `.env` tidak ikut terunggah jika diabaikan Git.
- Jika memakai akun Expo sendiri, sesuaikan `owner` dan `extra.eas.projectId` di `app.json`.
- Push notification Android juga memerlukan kredensial FCM di EAS.

## Struktur folder

```
mobile/
├── src/
│   ├── app/          layar (login, daftar laporan, detail, notifikasi, lab)
│   ├── components/   komponen tampilan
│   ├── context/      status login
│   ├── hooks/        perutean notifikasi
│   ├── lib/          klien Supabase dan penyimpanan aman
│   ├── services/     laporan, lampiran, akses perangkat, notifikasi
│   ├── styles/       gaya tampilan
│   ├── types/        tipe data
│   └── utils/        format teks
├── supabase/         skrip SQL
├── app.json          konfigurasi aplikasi
└── eas.json          profil build
```

## Cara pakai

1. Daftar atau masuk.
2. Isi form **Laporkan Barang Hilang**, tambahkan GPS, foto, atau dokumen bila perlu, lalu tekan **Kirim Laporan**.
3. Tarik daftar ke bawah untuk memuat laporan terbaru.
4. Penemu barang membuka **Lihat Detail** dan menghubungi pelapor.
5. Setelah barang kembali, pelapor menekan label status untuk menandainya **Selesai**.

## Keterbatasan

- Pelapor belum menerima notifikasi saat ada yang menemukan barangnya.
- Isi laporan belum bisa diedit setelah dikirim.
- Halaman Notifikasi dan Lab masih ada di kode, tetapi tombolnya sudah dihapus dari halaman utama.
