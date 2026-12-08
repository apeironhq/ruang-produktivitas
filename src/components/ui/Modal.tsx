'use client'

import { X } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'

const noopSubscribe = () => () => {}

// Ponsel: titik ketukan terakhir — form tumbuh dari tombol yang diketuk dan menciut kembali ke sana saat ditutup.
let lastTap: { x: number; y: number; t: number } | null = null
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => { lastTap = { x: e.clientX, y: e.clientY, t: Date.now() } }, { capture: true, passive: true })
}
const animated = () => typeof window !== 'undefined'
  && window.matchMedia('(max-width: 767.98px)').matches
  && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Lama animasi tutup (ms) — dipakai pemanggil yang melepas form setelah ditutup. */
export const modalExitMs = () => (animated() ? 340 : 0)

/**
 * Untuk pola `{open && <FormModal open={open} />}`: form tetap terpasang sebentar setelah ditutup
 * agar animasi tutupnya sempat main (ponsel), lalu dilepas.
 */
export function useLinger(open: boolean) {
  const [alive, setAlive] = useState(open)
  const [prev, setPrev] = useState(open)
  if (open !== prev) { setPrev(open); if (open) setAlive(true) }
  useEffect(() => {
    if (open || !alive) return
    const t = setTimeout(() => setAlive(false), modalExitMs())
    return () => clearTimeout(t)
  }, [open, alive])
  return open || alive
}

type Snap = Pick<ModalProps, 'title' | 'subtitle' | 'children' | 'footer' | 'as'>

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  size?: 'sm' | 'md' | 'lg'
  closable?: boolean
  icon?: React.ReactNode
  tone?: 'brand' | 'danger'
  children: React.ReactNode
  footer?: React.ReactNode
  /** Bungkus isi + footer dalam elemen ini (mis. <form>) */
  as?: (inner: React.ReactNode) => React.ReactNode
}

export function Modal({ open, onClose, title, subtitle, size = 'md', closable = true, icon, tone = 'brand', children, footer, as }: ModalProps) {
  const dialog = useRef<HTMLDivElement | null>(null)
  const titleId = useId()
  // true hanya di browser (portal butuh document); false saat render server.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false)
  // Ref agar fungsi onClose baru di tiap render tidak memicu ulang efek (fokus tidak melompat).
  const closeRef = useRef(onClose)
  const closableRef = useRef(closable)
  useEffect(() => { closeRef.current = onClose; closableRef.current = closable })

  // Tetap tampil sebentar setelah ditutup untuk animasi keluar (ponsel); isi terakhir disimpan
  // supaya tidak kosong ketika induknya sudah mengosongkan data (mis. item yang diedit = null).
  const [shown, setShown] = useState(open)
  const [closing, setClosing] = useState(false)
  const [prevOpen, setPrevOpen] = useState(open)
  const [kept, setKept] = useState<Snap | null>(null)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) { setShown(true); setClosing(false) }
    else if (shown) { if (animated()) setClosing(true); else setShown(false) }
  }
  if (open && animated() && (!kept || kept.children !== children || kept.title !== title || kept.subtitle !== subtitle || kept.footer !== footer || kept.as !== as)) {
    setKept({ title, subtitle, children, footer, as })
  }
  const v: Snap = !open && closing && kept ? kept : { title, subtitle, children, footer, as }

  // Saat dibuka: lembar tumbuh dari titik ketukan (ringan: hanya scale + opacity).
  useLayoutEffect(() => {
    const d = dialog.current
    if (!open || !d || !animated()) return
    const r = d.getBoundingClientRect()
    const tap = lastTap && Date.now() - lastTap.t < 1200 ? lastTap : null
    // Titik asal pertumbuhan = titik ketukan (relatif ke lembar); tanpa ketukan: dari tengah bawah.
    d.style.transformOrigin = tap ? `${Math.round(tap.x - r.left)}px ${Math.round(tap.y - r.top)}px` : '50% 100%'
    d.classList.remove('modal-leave')
    d.classList.add('modal-launch')
  }, [open, mounted])

  // Cadangan bila animationend tidak datang (mis. tab di latar belakang).
  useEffect(() => {
    if (!closing) return
    const t = setTimeout(() => { setShown(false); setClosing(false); setKept(null) }, 600)
    return () => clearTimeout(t)
  }, [closing])

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && closableRef.current) closeRef.current() }
    document.addEventListener('keydown', onKey)
    requestAnimationFrame(() => {
      const d = dialog.current
      if (!d) return
      // Ponsel: jangan langsung fokus ke isian (keyboard baru muncul saat kolom diketuk); fokus ke dialog saja.
      if (window.matchMedia('(max-width: 767.98px)').matches) d.focus({ preventScroll: true })
      else d.querySelector<HTMLElement>('input:not([type=hidden]), select, textarea, button:not(.modal-close)')?.focus()
    })
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus?.()
    }
  }, [open])

  if (!shown || !mounted) return null
  const inner = (
    <>
      <div className="modal-body">{v.children}</div>
      {v.footer && <footer className="modal-foot">{v.footer}</footer>}
    </>
  )
  return createPortal(
    <div className={`modal-root${closing ? ' is-closing' : ''}`} onMouseDown={(e) => { if (e.target === e.currentTarget && closable && !closing) onClose() }}>
      <div ref={dialog} className={`modal modal-${size}${closing ? ' modal-leave' : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        onAnimationEnd={(e) => {
          if (e.target !== e.currentTarget) return
          e.currentTarget.classList.remove('modal-launch')
          if (closing) { setShown(false); setClosing(false); setKept(null) }
        }}>
        <header className="modal-head">
          {icon && <span className={`modal-icon${tone === 'danger' ? ' danger' : ''}`} aria-hidden="true">{icon}</span>}
          <div className="min-w-0 flex-1">
            <h2 id={titleId}>{v.title}</h2>
            {v.subtitle && <p className="text-caption mt-0.5">{v.subtitle}</p>}
          </div>
          {closable && <button className="modal-close" type="button" aria-label="Tutup" onClick={onClose}><X size={18} /></button>}
        </header>
        {v.as ? v.as(inner) : inner}
      </div>
    </div>,
    document.body,
  )
}
