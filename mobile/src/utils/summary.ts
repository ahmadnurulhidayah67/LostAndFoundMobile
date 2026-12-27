import { LostItem } from "../types/lost";
import { formatCoordinates, formatDate, mapsUrl } from "./format";

// Teks ringkasan laporan untuk disalin ke clipboard atau dikirim ke orang lain.
export const buildReportSummary = (item: LostItem): string => {
  const lines = [
    "LAPORAN KEHILANGAN",
    `Barang: ${item.title}`,
    `Status: ${item.status}`,
    `Lokasi terakhir: ${item.location}`,
    `Tanggal lapor: ${formatDate(item.created_at)}`,
  ];
  if (item.description) lines.push(`Deskripsi: ${item.description}`);
  if (item.latitude != null && item.longitude != null) {
    const acc =
      item.location_accuracy != null
        ? ` (akurasi ±${Math.round(item.location_accuracy)} m)`
        : "";
    lines.push(`Titik GPS: ${formatCoordinates(item.latitude, item.longitude)}${acc}`);
    lines.push(`Peta: ${mapsUrl(item.latitude, item.longitude)}`);
  }
  if (item.contact) lines.push(`Kontak pelapor: ${item.contact}`);
  return lines.join("\n");
};
