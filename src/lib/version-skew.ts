import { unstable_isUnrecognizedActionError } from 'next/navigation'

/**
 * Versi aplikasi berbeda (version skew): halaman yang sudah terbuka masih memegang Server Action
 * dari deploy lama, sementara server sudah menjalankan deploy baru → server membalas 409
 * "Server Action unavailable" dan klien melempar UnrecognizedActionError. Tanpa penanganan,
 * aksi gagal tanpa pesan (atau form jatuh ke halaman galat dan isiannya hilang).
 */
export function isStaleVersion(err: unknown): boolean {
  return unstable_isUnrecognizedActionError(err)
}

export const STALE_RELOAD_MSG = 'Aplikasi baru saja diperbarui. Memuat ulang…'
export const STALE_FORM_MSG = 'Aplikasi baru saja diperbarui. Muat ulang halaman, lalu kirim lagi.'

let reloading = false
/** Muat ulang sekali (setelah jeda singkat agar pesan sempat terbaca). */
export function reloadForNewVersion(delay = 1200) {
  if (reloading || typeof window === 'undefined') return
  reloading = true
  window.setTimeout(() => window.location.reload(), delay)
}
