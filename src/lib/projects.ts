/**
 * Progres proyek: gabungan tugas tertaut (dibatalkan tidak dihitung) dan tahapan.
 * Tiap tugas dan tiap tahapan bernilai sama, jadi menambah tugas pertama tidak
 * menghapus tahapan yang sudah selesai.
 */
export function projectProgress(t: { done: number; total: number }, m: { done: number; total: number }) {
  if (t.total > 0 && m.total > 0) {
    const done = t.done + m.done
    const total = t.total + m.total
    return { pct: (done / total) * 100, label: `${done} dari ${total} tugas & tahapan`, source: 'tugas & tahapan' as const }
  }
  if (t.total > 0) return { pct: (t.done / t.total) * 100, label: `${t.done} dari ${t.total} tugas`, source: 'tugas' as const }
  if (m.total > 0) return { pct: (m.done / m.total) * 100, label: `${m.done} dari ${m.total} tahapan`, source: 'tahapan' as const }
  return { pct: 0, label: 'Belum ada tugas atau tahapan', source: null }
}
