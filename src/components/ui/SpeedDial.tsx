'use client'

import { Children, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'

/**
 * Beberapa tombol tambah di kepala halaman.
 * Desktop: tampil berjajar seperti biasa.
 * Ponsel: satu tombol bulat "+" mengambang; ditekan → pilihan muncul bertahap di atasnya.
 * Tombol pilihan tetap terpasang (hanya disembunyikan) agar modal yang dibukanya tidak ikut hilang.
 */
export function SpeedDial({ children, label = 'Tambah' }: { children: React.ReactNode; label?: string }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  // Hanya satu tombol → tidak perlu pilihan; tampil sebagai tombol bulat biasa.
  if (Children.toArray(children).length < 2) return <>{children}</>

  return (
    <div className={`speed-dial${open ? ' is-open' : ''}`}>
      <div className="speed-dial-backdrop" aria-hidden onClick={() => setOpen(false)} />
      <div className="speed-dial-items" onClickCapture={() => setOpen(false)}>{children}</div>
      <button type="button" className="speed-dial-toggle btn btn-primary" aria-label={open ? 'Tutup pilihan' : label}
        aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Plus size={24} />
      </button>
    </div>
  )
}
