'use client'

import { CircleCheck, CircleX, Info, Undo2, X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

/**
 * Toast sementara: satu pesan aktif, hilang otomatis setelah 3 detik (lebih lama untuk pesan panjang,
 * maks. 7 detik; 8 detik bila ada "Urungkan", supaya sempat ditekan). Muncul dan hilang dengan animasi.
 * Pesan baru menggantikan pesan lama dan mengulang timer (tidak bertumpuk).
 * withUndo: toast bertombol "Urungkan" — onCommit dijalankan saat toast habis/ditutup/diganti
 * (atau halaman ditinggalkan), onUndo saat pengguna menekan Urungkan.
 */
type ToastType = 'success' | 'error' | 'info'
interface Undoable { onCommit?: () => void; onUndo: () => void }
interface ToastState { id: number; type: ToastType; message: string; undo?: Undoable; leaving?: boolean }
interface ToastApi {
  success: (m: string) => void; error: (m: string) => void; info: (m: string) => void
  withUndo: (m: string, u: Undoable) => void
}

const ToastContext = createContext<ToastApi | null>(null)
const DURATION = 3000
const UNDO_DURATION = 8000
const EXIT_MS = 220
/** Pesan panjang butuh waktu baca lebih lama: ±55 md per huruf, antara 3 dan 7 detik. */
const durationFor = (m: string) => Math.min(7000, Math.max(DURATION, m.length * 55))
const icons = { success: CircleCheck, error: CircleX, info: Info }
const tones = { success: 'tone-ok', error: 'tone-err', info: 'tone-brand' }

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<ToastState | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const seq = useRef(0)
  // Aksi yang menunggu (mis. hapus tertunda) — dijalankan sekali saat toast-nya berakhir.
  const pendingCommit = useRef<(() => void) | null>(null)
  const flush = useCallback(() => {
    const c = pendingCommit.current
    pendingCommit.current = null
    c?.()
  }, [])

  // Hilang dengan animasi: tandai "leaving", lalu lepas dari DOM setelah animasinya selesai.
  const leave = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    flush()
    setCurrent((c) => (c ? { ...c, leaving: true } : c))
    timer.current = setTimeout(() => { setCurrent(null); timer.current = null }, EXIT_MS)
  }, [flush])
  const dismiss = leave
  const show = useCallback((type: ToastType, message: string, undo?: Undoable) => {
    if (timer.current) clearTimeout(timer.current)
    flush()
    pendingCommit.current = undo?.onCommit ?? null
    setCurrent({ id: ++seq.current, type, message, undo })
  }, [flush])
  // Hitungan mundur dimulai saat toast benar-benar tampil (bukan saat show() dipanggil),
  // jadi pengguna selalu melihatnya selama durasi penuh.
  const activeId = current && !current.leaving ? current.id : null
  const activeMs = current ? (current.undo ? UNDO_DURATION : durationFor(current.message)) : 0
  useEffect(() => {
    if (activeId === null) return
    const t = setTimeout(leave, activeMs)
    timer.current = t
    return () => clearTimeout(t)
  }, [activeId, activeMs, leave])
  const undoNow = useCallback((u: Undoable) => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    pendingCommit.current = null
    setCurrent(null)
    u.onUndo()
  }, [])
  useEffect(() => {
    // Tab ditutup / dimuat ulang sebelum toast habis → tetap jalankan aksinya (sebisanya).
    // Timer sengaja tidak dihapus di sini: efek ini bisa dijalankan ulang (Strict Mode) tepat setelah
    // toast pertama dipasang, dan menghapus timernya membuat toast itu tidak pernah hilang.
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [flush])

  const api = useMemo<ToastApi>(() => ({
    success: (m) => show('success', m),
    error: (m) => show('error', m),
    info: (m) => show('info', m),
    withUndo: (m, u) => show('success', m, u),
  }), [show])

  const Icon = current ? icons[current.type] : null
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-host" role="status" aria-live="polite" aria-atomic="true">
        {current && Icon && (
          <div key={current.id} className={`toast ${tones[current.type]}${current.leaving ? ' is-leaving' : ''}`} data-testid="toast">
            <Icon className="toast-icon" size={19} />
            <p className="toast-msg">{current.message}</p>
            {current.undo && <button className="toast-undo" type="button" onClick={() => undoNow(current.undo!)}><Undo2 size={15} aria-hidden="true" />Urungkan</button>}
            <button className="toast-close" type="button" aria-label="Tutup notifikasi" onClick={dismiss}><X size={15} /></button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast harus dipakai di dalam ToastProvider')
  return ctx
}
