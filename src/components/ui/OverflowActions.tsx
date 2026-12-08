'use client'

import { Children, useEffect, useRef, useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { useBackClose } from './useBackClose'

/**
 * Aksi sekunder halaman detail (Ubah, Arsipkan, Hapus…).
 * Desktop: tombol tetap berjajar seperti biasa.
 * Ponsel: masuk ke menu "⋯" di samping tombol utama (bila hanya satu aksi, tampil langsung tanpa menu).
 * Tombol tetap terpasang (hanya disembunyikan) agar modal/konfirmasi yang dibukanya tidak ikut hilang.
 */
/** `always`: tetap jadi menu ⋮ walau hanya satu aksi (baris daftar — mis. hapus — agar seragam). */
export function OverflowActions({ children, label = 'Aksi lainnya', always = false }: { children: React.ReactNode; label?: string; always?: boolean }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useBackClose(open, () => setOpen(false))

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

  // Hanya satu aksi tambahan (mis. Hapus): tidak perlu menu "⋯" — tampil langsung berdampingan dengan tombol utama.
  if (!always && Children.toArray(children).length < 2) return <div className="ovf-single">{children}</div>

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
