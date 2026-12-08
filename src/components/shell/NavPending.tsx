'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Umpan balik instan saat tab/segmen diketuk: tandai <html data-nav-pending> agar isi halaman
 * meredup halus (CSS, dengan jeda kecil supaya pindah tab yang sudah tersimpan tidak berkedip).
 * Tanda dihapus begitu URL baru sudah tampil.
 */
export function NavPending() {
  const pathname = usePathname()
  const search = useSearchParams().toString()

  useEffect(() => {
    delete document.documentElement.dataset.navPending
  }, [pathname, search])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const onClick = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      const a = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a.tab, .seg > a')
      if (!a || a.target === '_blank') return
      const url = new URL(a.href, location.href)
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return
      document.documentElement.dataset.navPending = ''
      clearTimeout(timer)
      timer = setTimeout(() => { delete document.documentElement.dataset.navPending }, 5000)
    }
    document.addEventListener('click', onClick)
    return () => { document.removeEventListener('click', onClick); clearTimeout(timer) }
  }, [])

  return null
}
