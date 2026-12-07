'use client'

import { useEffect } from 'react'

/** Mendaftarkan service worker (hanya di production agar tidak mengganggu hot reload saat dev). */
export function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {})
  }, [])
  return null
}
