'use client'

import { TriangleAlert } from 'lucide-react'
import { useEffect } from 'react'
import { isStaleVersion, reloadForNewVersion } from '@/lib/version-skew'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const stale = isStaleVersion(error)
  // Galat karena versi aplikasi berbeda (deploy baru): cukup muat ulang, bukan tampilkan galat.
  useEffect(() => { if (stale) reloadForNewVersion(600); else console.error(error) }, [error, stale])
  if (stale) {
    return (
      <section className="card">
        <div className="empty">
          <span className="spinner" aria-hidden="true" />
          <span className="empty-title">Aplikasi baru saja diperbarui</span>
          <span className="empty-desc">Memuat ulang halaman…</span>
        </div>
      </section>
    )
  }
  return (
    <section className="card">
      <div className="empty">
        <span className="empty-mark" style={{ color: 'var(--err)', borderColor: 'var(--err-border)' }} aria-hidden="true"><TriangleAlert size={20} /></span>
        <span className="empty-title">Terjadi kesalahan saat memuat halaman</span>
        <span className="empty-desc">Periksa koneksi Anda lalu coba lagi. Jika terus terjadi, muat ulang halaman.</span>
        <div className="empty-action"><button type="button" className="btn btn-primary" onClick={reset}>Coba lagi</button></div>
      </div>
    </section>
  )
}
