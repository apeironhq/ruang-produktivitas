'use client'

import { Check, ListChecks, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ConfirmButton, useOptimisticToggle } from '@/components/ui/actions'
import { OverflowActions } from '@/components/ui/OverflowActions'
import { Field, FormModal, errClass } from '@/components/ui/forms'
import type { Subtask } from '@/lib/types'
import { addSubtask, deleteSubtask, toggleSubtask } from '../actions'

/** Tombol "Tambah subtugas" di kepala kartu → popup (boleh banyak baris sekaligus). */
export function AddSubtaskButton({ taskId }: { taskId: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(true)}><Plus size={15} />Subtugas</button>
      {open && (
        <FormModal open={open} onClose={() => setOpen(false)} action={addSubtask} icon={<ListChecks size={18} />}
          title="Tambah subtugas" subtitle="Pecah tugas menjadi langkah kecil." submitLabel="Tambah">
          {(errors) => (
            <div className="form-stack">
              <input type="hidden" name="task_id" value={taskId} />
              <Field label="Subtugas" name="titles" error={errors.titles} hint="Satu subtugas per baris.">
                <textarea id="titles" name="titles" rows={5} className={`textarea${errClass(errors, 'titles')}`} required
                  placeholder={'Baca dokumentasi\nPraktik middleware\nTulis ringkasan'} />
              </Field>
            </div>
          )}
        </FormModal>
      )}
    </>
  )
}

export function Subtasks({ taskId, items }: { taskId: string; items: Subtask[] }) {
  return <ul className="items items-scroll">{items.map((s) => <SubtaskRow key={s.id} s={s} taskId={taskId} />)}</ul>
}

function SubtaskRow({ s, taskId }: { s: Subtask; taskId: string }) {
  const check = useOptimisticToggle(s.is_completed)
  return (
    <li className={`item${check.checked ? ' is-done' : ''}`}>
      <button type="button" className={`task-check${check.checked ? ' done' : ''}`} disabled={check.pending} aria-busy={check.pending} aria-pressed={check.checked}
        aria-label={check.checked ? `Buka lagi: ${s.title}` : `Tandai selesai: ${s.title}`}
        onClick={() => check.toggle((next) => toggleSubtask(s.id, taskId, next))}>
        {check.checked && <Check size={14} strokeWidth={3} aria-hidden="true" />}
      </button>
      <span className="item-title flex-1 min-w-0">{s.title}</span>
      <OverflowActions label={`Aksi subtugas ${s.title}`} always>
        <ConfirmButton action={() => deleteSubtask(s.id, taskId)} title="Hapus subtugas?" message={`"${s.title}" akan dihapus dari tugas ini.`}
          className="btn btn-ghost btn-sm btn-icon is-danger" ariaLabel={`Hapus subtugas ${s.title}`}><Trash2 size={15} /></ConfirmButton>
      </OverflowActions>
    </li>
  )
}
