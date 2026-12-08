'use client'

import { useEffect, useRef, useState } from 'react'
import { MoreHorizontal } from 'lucide-react'

/**
 * Aksi sekunder halaman detail (Ubah, Arsipkan, Hapus…).
 * Desktop: tombol tetap berjajar seperti biasa.
 * Ponsel: masuk ke menu "⋯" di samping tombol utama.
 * Tombol tetap terpasang (hanya disembunyikan) agar modal/konfirmasi yang dibukanya tidak ikut hilang.
 */
export function OverflowActions({ children, label = 'Aksi lainnya' }: { children: React.ReactNode; label?: string }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | TouchEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={root} className={`ovf${open ? ' is-open' : ''}`}>
      <button type="button" className="ovf-toggle btn btn-secondary btn-icon" aria-label={label} aria-haspopup="menu" aria-expanded={open}
        onClick={() => setOpen((o) => !o)}>
        <MoreHorizontal size={18} />
      </button>
      <div className="ovf-menu" onClickCapture={() => setOpen(false)}>{children}</div>
    </div>
  )
}
