'use client'

import { useLayoutEffect, useRef } from 'react'

/**
 * Deretan tab saringan dengan pil kaca yang meluncur ke tab aktif.
 * Pil langsung pindah saat tab diketuk (tidak menunggu halaman baru selesai dimuat).
 */
export function TabNav({ children, className = 'tabs', ...rest }: React.ComponentProps<'nav'>) {
  const nav = useRef<HTMLElement>(null)
  const pill = useRef<HTMLSpanElement>(null)

  const moveTo = (tab: HTMLElement | null, animate: boolean) => {
    const n = nav.current, p = pill.current
    if (!n || !p) return
    if (!tab) { n.classList.remove('has-glider'); return }
    p.style.transition = animate ? '' : 'none'
    p.style.width = `${tab.offsetWidth}px`
    p.style.height = `${tab.offsetHeight}px`
    p.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)`
    n.classList.add('has-glider')
    n.querySelectorAll('.is-pressed').forEach((el) => el.classList.remove('is-pressed'))
    if (animate) tab.classList.add('is-pressed')
    if (!animate) void p.offsetWidth // terapkan posisi awal tanpa animasi
  }

  const active = () => nav.current?.querySelector<HTMLElement>(':is(.tab, .settings-link).active') ?? null

  // Setiap render (mis. setelah pindah tab): ikuti tab aktif; render pertama tanpa animasi.
  const first = useRef(true)
  useLayoutEffect(() => {
    const tab = active()
    moveTo(tab, !first.current)
    if (first.current && tab && nav.current && nav.current.scrollWidth > nav.current.clientWidth) {
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
    first.current = false
  })

  // Lebar tab berubah (font selesai dimuat, layar diputar) → ukur ulang.
  useLayoutEffect(() => {
    const n = nav.current
    if (!n || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => moveTo(active(), false))
    ro.observe(n)
    n.querySelectorAll('.tab, .settings-link').forEach((t) => ro.observe(t))
    return () => ro.disconnect()
  }, [])

  return (
    <nav ref={nav} className={className} {...rest}
      onClick={(e) => {
        const tab = (e.target as HTMLElement).closest<HTMLElement>('.tab, .settings-link')
        // Link Next.js sudah memanggil preventDefault (navigasi sisi klien), jadi itu tidak dicek di sini.
        if (tab && !e.metaKey && !e.ctrlKey && !e.shiftKey) moveTo(tab, true)
      }}>
      <span ref={pill} className="tab-glider" aria-hidden="true" />
      {children}
    </nav>
  )
}
