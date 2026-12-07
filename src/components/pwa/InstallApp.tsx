'use client'

import { useEffect, useState } from 'react'

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
type Platform = 'installed' | 'ios' | 'prompt' | 'manual'

/** Petunjuk/tombol pasang aplikasi. Android & desktop: tombol bawaan browser. iOS: langkah Bagikan → Tambah ke Layar Utama. */
export function InstallApp() {
  const [platform, setPlatform] = useState<Platform | null>(null)
  const [evt, setEvt] = useState<InstallEvent | null>(null)

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
    const ua = navigator.userAgent
    const ios = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deteksi platform hanya bisa di klien
    setPlatform(standalone ? 'installed' : ios ? 'ios' : 'manual')
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as InstallEvent); setPlatform('prompt') }
    const onInstalled = () => { setEvt(null); setPlatform('installed') }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled) }
  }, [])

  if (!platform) return null

  if (platform === 'installed') return <p className="text-body">Aplikasi sudah terpasang di perangkat ini.</p>

  if (platform === 'prompt' && evt) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-body">Pasang Ruang Produktivitas agar bisa dibuka langsung dari layar utama, tanpa bilah browser.</p>
        <button type="button" className="btn btn-primary" onClick={async () => { await evt.prompt(); const r = await evt.userChoice; if (r.outcome === 'accepted') setPlatform('installed'); setEvt(null) }}>
          Pasang aplikasi
        </button>
      </div>
    )
  }

  if (platform === 'ios') {
    return (
      <ol className="install-steps">
        <li>Buka halaman ini di <strong>Safari</strong>.</li>
        <li>Ketuk tombol <strong>Bagikan</strong> (kotak dengan panah ke atas).</li>
        <li>Pilih <strong>Tambah ke Layar Utama</strong>, lalu ketuk <strong>Tambah</strong>.</li>
      </ol>
    )
  }

  return (
    <ol className="install-steps">
      <li><strong>Android (Chrome):</strong> ketuk menu ⋮, lalu <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.</li>
      <li><strong>iPhone/iPad (Safari):</strong> ketuk <strong>Bagikan</strong>, lalu <strong>Tambah ke Layar Utama</strong>.</li>
      <li><strong>Komputer (Chrome/Edge):</strong> klik ikon pasang di bilah alamat.</li>
    </ol>
  )
}
