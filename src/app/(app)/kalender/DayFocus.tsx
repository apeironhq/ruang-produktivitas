'use client'

import { useEffect, useRef } from 'react'

/**
 * Di layar sempit panel hari ada di bawah kalender: saat pengguna mengetuk tanggal lain,
 * gulir halus ke panel agar agendanya langsung terlihat. Hanya untuk ketukan tanggal
 * (tautan ber-`data-pick`), bukan saat berpindah minggu/bulan atau membuka halaman.
 */
export function DayFocus({ sel, target }: { sel: string; target: string }) {
  const prev = useRef(sel)
  const picked = useRef(false)
  useEffect(() => {
    const onClick = (e: MouseEvent) => { if ((e.target as Element | null)?.closest('[data-pick]')) picked.current = true }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])
  useEffect(() => {
    if (prev.current === sel) return
    prev.current = sel
    const wanted = picked.current
    picked.current = false
    if (!wanted || window.innerWidth >= 1200) return
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [sel, target])
  return null
}
