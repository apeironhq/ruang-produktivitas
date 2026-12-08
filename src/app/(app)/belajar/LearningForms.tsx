'use client'

import { OverflowActions } from '@/components/ui/OverflowActions'
import { DateTimePicker } from '@/components/ui/DateTimePicker'
import { ArrowDown, ArrowUp, BookOpen, Check, Clock, Library, ListChecks, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useOptimisticToggle, useRunAction } from '@/components/ui/actions'
import { Field, FormModal, errClass } from '@/components/ui/forms'
import { SOURCE_TYPE } from '@/lib/labels'
import type { Module, Option, Session, Source } from '@/lib/types'
import { addModules, deleteModule, logSession, moveModule, saveSource, saveSubject, setModuleApplicable, setModuleDone } from './actions'
import { useLinger } from '@/components/ui/Modal'

// ---------- Bidang ----------
export interface SubjectValues { id?: string; title: string; description: string; goal_id: string | null; status: string }

export function SubjectFormModal({ open, onClose, initial, goals }: { open: boolean; onClose: () => void; initial: SubjectValues; goals: Option[] }) {
  const editing = !!initial.id
  return (
    <FormModal open={open} onClose={onClose} action={saveSubject} icon={<BookOpen size={18} />}
      title={editing ? 'Ubah bidang belajar' : 'Bidang belajar baru'} subtitle="Mis. Next.js, Bahasa Inggris, Analisis trading."
      submitLabel={editing ? 'Simpan perubahan' : 'Buat bidang'} redirectTo={editing ? undefined : (id) => `/belajar/${id}`}>
      {(errors) => (
        <div className="form-stack">
          {initial.id && <input type="hidden" name="id" value={initial.id} />}
          <Field label="Nama bidang" name="title" error={errors.title}>
            <input id="title" name="title" className={`input${errClass(errors, 'title')}`} defaultValue={initial.title} maxLength={120} required />
          </Field>
          <Field label="Tujuan / deskripsi" name="description">
            <textarea id="description" name="description" className="textarea" rows={2} defaultValue={initial.description} maxLength={2000} placeholder="Apa yang ingin dikuasai?" />
          </Field>
          <div className="form-grid form-grid-2">
            <Field label="Target terkait" name="goal_id" hint="Target bersumber 'Modul belajar' menghitung progres dari bidang ini.">
              <select id="goal_id" name="goal_id" className="select" defaultValue={initial.goal_id ?? ''}>
                <option value="">— Tidak ada —</option>
                {goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
              </select>
            </Field>
            {editing && (
              <Field label="Status" name="status">
                <select id="status" name="status" className="select" defaultValue={initial.status}>
                  <option value="aktif">Aktif</option><option value="selesai">Selesai</option><option value="arsip">Diarsipkan</option>
                </select>
              </Field>
            )}
          </div>
          {!editing && (
            <Field label="Daftar modul / materi" name="modules" hint="Satu modul per baris. Progres = modul selesai ÷ total modul.">
              <textarea id="modules" name="modules" className="textarea" rows={5} placeholder={'Pengenalan App Router\nRouting & layout\nAutentikasi Supabase'} />
            </Field>
          )}
        </div>
      )}
    </FormModal>
  )
}

export function NewSubjectButton({ goals, className = 'btn btn-primary', label = 'Bidang baru' }: { goals: Option[]; className?: string; label?: string }) {
  const [open, setOpen] = useState(false)
  const openShown = useLinger(open)
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}><Plus size={16} />{label}</button>
      {openShown && <SubjectFormModal open={open} onClose={() => setOpen(false)} initial={{ title: '', description: '', goal_id: null, status: 'aktif' }} goals={goals} />}
    </>
  )
}

export function EditSubjectButton({ initial, goals }: { initial: SubjectValues; goals: Option[] }) {
  const [open, setOpen] = useState(false)
  const openShown = useLinger(open)
  return (
    <>
      <button type="button" className="btn btn-secondary" onClick={() => setOpen(true)}><Pencil size={16} />Ubah</button>
      {openShown && <SubjectFormModal open={open} onClose={() => setOpen(false)} initial={initial} goals={goals} />}
    </>
  )
}

// ---------- Sesi ----------
export interface SubjectBundle { id: string; title: string; sources: Pick<Source, 'id' | 'title' | 'position'>[]; modules: Pick<Module, 'id' | 'title' | 'completed_at'>[] }

export function SessionButton({ subjects, defaultSubjectId, today, className = 'btn btn-primary', label = 'Catat sesi' }: {
  subjects: SubjectBundle[]; defaultSubjectId?: string; today: string; className?: string; label?: string
}) {
  const [open, setOpen] = useState(false)
  const openShown = useLinger(open)
  const [key, setKey] = useState(0)
  const disabled = subjects.length === 0
  return (
    <>
      <button type="button" className={className} disabled={disabled} title={disabled ? 'Buat bidang belajar terlebih dahulu' : undefined}
        onClick={() => { setKey((k) => k + 1); setOpen(true) }}><Clock size={16} />{label}</button>
      {openShown && <SessionFormModal key={key} open={open} onClose={() => setOpen(false)} subjects={subjects} defaultSubjectId={defaultSubjectId} today={today} />}
    </>
  )
}

/** Tombol ikon ubah sesi di Riwayat sesi. */
export function EditSessionButton({ session, subjects, today }: { session: Session; subjects: SubjectBundle[]; today: string }) {
  const [open, setOpen] = useState(false)
  const openShown = useLinger(open)
  return (
    <>
      <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label="Ubah sesi" onClick={() => setOpen(true)}><Pencil size={15} /></button>
      {openShown && <SessionFormModal open={open} onClose={() => setOpen(false)} subjects={subjects} defaultSubjectId={session.subject_id} today={today} initial={session} />}
    </>
  )
}

/** Popup catat/ubah sesi belajar (dipakai tombol halaman, Riwayat sesi & menu Tambah di topbar). */
export function SessionFormModal({ open, onClose, subjects, defaultSubjectId, today, initial }: {
  open: boolean; onClose: () => void; subjects: SubjectBundle[]; defaultSubjectId?: string; today: string; initial?: Session
}) {
  const [subjectId, setSubjectId] = useState(initial?.subject_id ?? defaultSubjectId ?? subjects[0]?.id ?? '')
  const [sourceId, setSourceId] = useState(initial?.source_id ?? '')
  const [moduleId, setModuleId] = useState(initial?.module_id ?? '')
  const subject = useMemo(() => subjects.find((s) => s.id === subjectId), [subjects, subjectId])
  const source = subject?.sources.find((s) => s.id === sourceId)
  // Saat mengubah, modul sesi itu tetap bisa dipilih walau sudah selesai.
  const openModules = subject?.modules.filter((m) => !m.completed_at || m.id === initial?.module_id) ?? []
  const setOpen = (v: boolean) => { if (!v) onClose() }
  return (
    <>
      {open && (
        <FormModal open={open} onClose={() => setOpen(false)} action={logSession} size="lg" icon={<Clock size={18} />}
          title={initial ? 'Ubah sesi belajar' : 'Catat sesi belajar'} subtitle="Durasi, posisi terakhir, ringkasan, kendala, dan langkah berikutnya." submitLabel={initial ? 'Simpan perubahan' : 'Simpan sesi'}>
          {(errors) => (
            <div className="form-stack">
              {initial && <input type="hidden" name="id" value={initial.id} />}
              <div className="form-grid form-grid-2">
                <Field label="Bidang belajar" name="subject_id" error={errors.subject_id}>
                  <select id="subject_id" name="subject_id" className="select" value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setSourceId(''); setModuleId('') }}>
                    {subjects.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>
                </Field>
                <Field label="Tanggal" name="session_date" error={errors.session_date}>
                  <DateTimePicker id="session_date" name="session_date" mode="date" quick="past" defaultValue={initial?.session_date ?? today} invalid={!!errors.session_date} required />
                </Field>
                <Field label="Sumber" name="source_id" hint={source?.position ? `Posisi terakhir: ${source.position}` : 'Opsional'}>
                  <select id="source_id" name="source_id" className="select" value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
                    <option value="">— Tanpa sumber —</option>
                    {subject?.sources.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>
                </Field>
                <Field label="Modul" name="module_id" hint="Opsional">
                  <select id="module_id" name="module_id" className="select" value={moduleId} onChange={(e) => setModuleId(e.target.value)}>
                    <option value="">— Tanpa modul —</option>
                    {openModules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
                  </select>
                </Field>
                <Field label="Durasi (menit)" name="duration_minutes" error={errors.duration_minutes}>
                  <input id="duration_minutes" name="duration_minutes" inputMode="numeric" className={`input${errClass(errors, 'duration_minutes')}`} defaultValue={String(initial?.duration_minutes ?? 60)} required />
                </Field>
                <Field label="Posisi terakhir" name="position" hint={sourceId ? 'Disimpan juga ke sumber' : 'Bab, halaman, menit video, modul'}>
                  <input id="position" name="position" className="input" maxLength={120} placeholder="Mis. Modul 7 dari 10" defaultValue={sourceId === (initial?.source_id ?? '') && initial ? initial.position : source?.position ?? ''} key={sourceId} />
                </Field>
              </div>
              {moduleId && (
                <label className="flex items-center gap-2 text-label"><input type="checkbox" name="complete_module" className="checkbox" />Tandai modul ini selesai</label>
              )}
              <Field label="Materi" name="material">
                <input id="material" name="material" className="input" maxLength={200} placeholder="Mis. Autentikasi menggunakan Supabase" defaultValue={initial?.material} />
              </Field>
              <Field label="Ringkasan" name="summary">
                <textarea id="summary" name="summary" className="textarea" rows={3} maxLength={4000} placeholder="Apa yang sudah dipahami?" defaultValue={initial?.summary} />
              </Field>
              <div className="form-grid form-grid-2">
                <Field label="Kendala" name="obstacles">
                  <textarea id="obstacles" name="obstacles" className="textarea" rows={2} maxLength={2000} defaultValue={initial?.obstacles} />
                </Field>
                <Field label="Langkah berikutnya" name="next_steps">
                  <textarea id="next_steps" name="next_steps" className="textarea" rows={2} maxLength={2000} defaultValue={initial?.next_steps} />
                </Field>
              </div>
            </div>
          )}
        </FormModal>
      )}
    </>
  )
}

// ---------- Sumber ----------
export function SourceButton({ subjectId, initial, label }: { subjectId: string; initial?: Source; label?: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      {initial
        ? <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label={`Ubah sumber ${initial.title}`} onClick={() => setOpen(true)}><MoreHorizontal size={16} /></button>
        : <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(true)}>{label ?? <><Plus size={15} />Sumber</>}</button>}
      {open && (
        <FormModal open={open} onClose={() => setOpen(false)} action={saveSource} icon={<Library size={18} />}
          title={initial ? 'Ubah sumber' : 'Tambah sumber belajar'} submitLabel={initial ? 'Simpan' : 'Tambah'}>
          {(errors) => (
            <div className="form-stack">
              {initial && <input type="hidden" name="id" value={initial.id} />}
              <input type="hidden" name="subject_id" value={subjectId} />
              <Field label="Judul" name="title" error={errors.title}>
                <input id="title" name="title" className={`input${errClass(errors, 'title')}`} defaultValue={initial?.title} maxLength={200} required placeholder="Mis. Dokumentasi resmi Next.js" />
              </Field>
              <div className="form-grid form-grid-2">
                <Field label="Jenis" name="source_type">
                  <select id="source_type" name="source_type" className="select" defaultValue={initial?.source_type ?? 'tautan'}>
                    {Object.entries(SOURCE_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </Field>
                <Field label="Posisi terakhir" name="position" hint="Bab, halaman, menit, modul">
                  <input id="position" name="position" className="input" defaultValue={initial?.position} maxLength={120} />
                </Field>
              </div>
              <Field label="Tautan" name="url" error={errors.url} hint="Opsional">
                <input id="url" name="url" type="url" className={`input${errClass(errors, 'url')}`} defaultValue={initial?.url} maxLength={2000} placeholder="https://" />
              </Field>
              <Field label="Catatan" name="notes">
                <textarea id="notes" name="notes" className="textarea" rows={2} defaultValue={initial?.notes} maxLength={2000} />
              </Field>
            </div>
          )}
        </FormModal>
      )}
    </>
  )
}

// ---------- Modul ----------
/** Tombol "Tambah modul" di kepala kartu → popup (boleh banyak baris sekaligus). */
export function AddModulesButton({ subjectId }: { subjectId: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(true)}><Plus size={15} />Modul</button>
      {open && (
        <FormModal open={open} onClose={() => setOpen(false)} action={addModules} icon={<ListChecks size={18} />}
          title="Tambah modul" subtitle="Modul baru ditambahkan di akhir daftar." submitLabel="Tambah">
          {(errors) => (
            <div className="form-stack">
              <input type="hidden" name="subject_id" value={subjectId} />
              <Field label="Nama modul / materi" name="titles" error={errors.titles} hint="Satu modul per baris — bisa tempel banyak sekaligus.">
                <textarea id="titles" name="titles" rows={6} className={`textarea${errClass(errors, 'titles')}`} required
                  placeholder={'Routing & layout\nServer Actions\nAutentikasi Supabase'} />
              </Field>
            </div>
          )}
        </FormModal>
      )}
    </>
  )
}

export function ModuleList({ subjectId, modules }: { subjectId: string; modules: Module[] }) {
  return (
    <ol className="items items-scroll">
      {modules.map((m, i) => <ModuleRow key={m.id} m={m} subjectId={subjectId} index={i} last={i === modules.length - 1} />)}
    </ol>
  )
}

function ModuleRow({ m, subjectId, index, last }: { m: Module; subjectId: string; index: number; last: boolean }) {
  const { pending, run } = useRunAction()
  const check = useOptimisticToggle(!!m.completed_at)
  const done = check.checked
  return (
    <li className={`item${done ? ' is-done' : ''}`} style={{ opacity: m.is_applicable ? 1 : 0.55 }}>
      <button type="button" className={`task-check${done ? ' done' : ''}`} disabled={check.pending || !m.is_applicable} aria-busy={check.pending} aria-pressed={done}
        aria-label={done ? `Buka lagi: ${m.title}` : `Tandai selesai: ${m.title}`}
        onClick={() => check.toggle((next) => setModuleDone(m.id, subjectId, next))}>
        {done && <Check size={14} strokeWidth={3} aria-hidden="true" />}
      </button>
      <span className="min-w-0 flex-1">
        <span className="item-title block">{index + 1}. {m.title}</span>
        {!m.is_applicable && <span className="item-sub">Dilewati — tidak dihitung dalam progres</span>}
      </span>
      <span className="flex items-center gap-0.5 shrink-0">
        <OverflowActions label={`Aksi modul ${m.title}`}>
        <button type="button" className="btn btn-ghost btn-sm btn-icon" disabled={pending || index === 0} aria-label="Naikkan" onClick={() => run(() => moveModule(m.id, subjectId, -1), { silent: true })}><ArrowUp size={15} /></button>
        <button type="button" className="btn btn-ghost btn-sm btn-icon" disabled={pending || last} aria-label="Turunkan" onClick={() => run(() => moveModule(m.id, subjectId, 1), { silent: true })}><ArrowDown size={15} /></button>
        <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run(() => setModuleApplicable(m.id, subjectId, !m.is_applicable))}>
          {m.is_applicable ? 'Lewati' : 'Hitung'}
        </button>
        <button type="button" className="btn btn-ghost btn-sm btn-icon is-danger" disabled={pending} aria-label={`Hapus modul ${m.title}`} onClick={() => run(() => deleteModule(m.id, subjectId))}><Trash2 size={15} /></button>
        </OverflowActions>
      </span>
    </li>
  )
}
