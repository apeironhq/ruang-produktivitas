'use client'

import { useEffect, useRef } from 'react'

/**
 * Ponsel: selama `open`, tombol Back (Android/gestur) menutup lapisan ini (menu ⋮ dsb.), bukan pindah halaman.
 * Caranya menambah satu entri riwayat sementara di URL yang sama; Back mengambilnya kembali lalu `close()` dipanggil.
 * Bila lapisan ditutup dengan cara lain, entri sementara itu dibuang lagi agar riwayat tetap bersih.
 * Next.js menyalin status internalnya ke entri ini (pushState yang ditambal), jadi kembali ke entri asal tidak memicu navigasi.
 */
export function useBackClose(open: boolean, close: () => void) {
  const closeRef = useRef(close)
  useEffect(() => { closeRef.current = close })

  useEffect(() => {
    if (!open || !window.matchMedia('(max-width: 767.98px)').matches) return
    const id = `${Date.now()}-${Math.random()}`
    window.history.pushState({ __overlay: id }, '')
    let popped = false
    const onPop = () => { popped = true; closeRef.current() }
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      // Ditutup lewat ketukan/Escape/pilihan menu: buang entri sementara (hanya bila masih yang teratas).
      if (!popped && window.history.state?.__overlay === id) window.history.back()
    }
  }, [open])
}
