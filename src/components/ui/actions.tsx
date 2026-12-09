'use client'

import { TriangleAlert } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import type { ActionState } from '@/lib/action'
import { Modal } from './Modal'
import { useToast } from './Toast'
import { isStaleVersion, reloadForNewVersion, STALE_RELOAD_MSG } from '@/lib/version-skew'

/** Menjalankan Server Action dari tombol (tanpa form), dengan toast & status memproses. */
export function useRunAction() {
  const [pending, start] = useTransition()
  const toast = useToast()
  const router = useRouter()
  function run(fn: () => Promise<ActionState>, opts: { silent?: boolean; redirect?: string; onDone?: () => void; undo?: () => Promise<ActionState> } = {}) {
    start(async () => {
      try {
        const res = await fn()
        if (!res) return
        if (res.ok) {
          const undo = opts.undo
          if (undo) toast.withUndo(res.message, { onUndo: () => { undo().then((r) => { if (r?.ok) router.refresh(); else toast.error(r?.message ?? 'Gagal mengurungkan. Coba lagi.') }).catch(() => toast.error('Koneksi bermasalah. Coba lagi.')) } })
          else if (!opts.silent) toast.success(res.message)
          opts.onDone?.()
          if (opts.redirect) router.push(opts.redirect)
        } else {
          toast.error(res.message)
        }
      } catch (e) {
        if (isStaleVersion(e)) { toast.info(STALE_RELOAD_MSG); reloadForNewVersion(); return }
        toast.error('Koneksi bermasalah. Coba lagi.')
      }
    })
  }
  return { pending, run }
}

/**
 * Centang optimistis: tampilan langsung berubah saat diklik, server menyusul di belakang.
 * Bila server gagal, useOptimistic otomatis mengembalikan nilai lama dan toast galat muncul.
 */
export function useOptimisticToggle(value: boolean) {
  // Nilai lokal dicatat bersama nilai server saat diklik ("base"). Begitu server mengirim nilai baru,
  // base berbeda → tampilan otomatis mengikuti server. Update ini mendesak (bukan transition) sehingga
  // langsung tergambar tanpa menunggu respons server.
  const [local, setLocal] = useState<{ v: boolean; base: boolean } | null>(null)
  const checked = local && local.base === value ? local.v : value
  const [pending, start] = useTransition()
  const toast = useToast()
  function toggle(fn: (next: boolean) => Promise<ActionState>) {
    const next = !checked
    setLocal({ v: next, base: value })
    start(async () => {
      try {
        const res = await fn(next)
        if (!res?.ok) { setLocal(null); toast.error(res?.message ?? 'Gagal menyimpan. Coba lagi.') }
        else if (res.notify) toast.success(res.message)
      } catch (e) {
        setLocal(null)
        if (isStaleVersion(e)) { toast.info(STALE_RELOAD_MSG); reloadForNewVersion(); return }
        toast.error('Koneksi bermasalah. Coba lagi.')
      }
    })
  }
  return { checked, pending, toggle }
}

/** Tombol yang menjalankan aksi langsung (mis. arsipkan). */
export function ActionButton({ action, undo, children, className = 'btn btn-secondary', silent, redirect, title, ariaLabel }: {
  action: () => Promise<ActionState>; children: React.ReactNode; className?: string; silent?: boolean; redirect?: string; title?: string; ariaLabel?: string
  /** Aksi kebalikan (mis. batal arsip): bila ada, toast-nya bertombol "Urungkan". */
  undo?: () => Promise<ActionState>
}) {
  const { pending, run } = useRunAction()
  return (
    <button type="button" className={className} disabled={pending} aria-busy={pending} title={title} aria-label={ariaLabel}
      onClick={() => run(action, { silent, redirect, undo })}>
      {pending ? <span className="spinner" aria-hidden="true" /> : null}
      {children}
    </button>
  )
}

/** Tombol hapus/cabut dengan dialog konfirmasi (ConfirmDialog). */
export function ConfirmButton({ action, title, message, confirmLabel = 'Hapus', children, className = 'btn btn-danger-ghost', redirect, ariaLabel }: {
  action: () => Promise<ActionState>; title: string; message: string; confirmLabel?: string; children: React.ReactNode; className?: string; redirect?: string; ariaLabel?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)} aria-label={ariaLabel}>{children}</button>
      <ConfirmDialog open={open} onClose={() => setOpen(false)} action={action} title={title} message={message} confirmLabel={confirmLabel} redirect={redirect} />
    </>
  )
}

/** Dialog konfirmasi tindakan berbahaya (dipakai ConfirmButton & menu ⋯). */
export function ConfirmDialog({ open, onClose, action, title, message, confirmLabel = 'Hapus', redirect }: {
  open: boolean; onClose: () => void; action: () => Promise<ActionState>; title: string; message: string; confirmLabel?: string; redirect?: string
}) {
  const { pending, run } = useRunAction()
  const setOpen = (v: boolean) => { if (!v) onClose() }
  return (
    <>
      <Modal open={open} onClose={() => setOpen(false)} closable={!pending} icon={<TriangleAlert size={18} />} tone="danger" size="sm"
        title={title} subtitle="Tindakan ini tidak dapat dibatalkan."
        footer={
          <>
            <button className="btn btn-secondary" type="button" disabled={pending} onClick={() => setOpen(false)}>Batal</button>
            <button className="btn btn-danger" type="button" disabled={pending} aria-busy={pending}
              onClick={() => run(action, { redirect, onDone: () => setOpen(false) })}>
              {pending ? <><span className="spinner" aria-hidden="true" /><span>Memproses…</span></> : confirmLabel}
            </button>
          </>
        }>
        <p>{message}</p>
      </Modal>
    </>
  )
}
