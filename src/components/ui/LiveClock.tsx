'use client'

import { useEffect, useState } from 'react'

const fmt = (tz: string) => new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: tz })

/** Jam berjalan (jam.menit) di zona waktu pengguna; diperbarui tepat saat menit berganti. */
export function LiveClock({ tz, className }: { tz: string; className?: string }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let t = 0
    const tick = () => {
      setNow(new Date())
      t = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50)
    }
    t = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50)
    // Kembali ke tab setelah lama tertidur: langsung segarkan.
    const onVis = () => { if (document.visibilityState === 'visible') setNow(new Date()) }
    document.addEventListener('visibilitychange', onVis)
    return () => { window.clearTimeout(t); document.removeEventListener('visibilitychange', onVis) }
  }, [])
  const text = fmt(tz).format(now).replace(':', '.')
  return <time className={className} dateTime={now.toISOString()} suppressHydrationWarning>{text}</time>
}

