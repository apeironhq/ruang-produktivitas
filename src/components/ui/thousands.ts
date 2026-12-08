/**
 * Titik ribuan otomatis untuk kolom nominal rupiah: "30000000" → "30.000.000" saat diketik.
 * Server tetap menerima keduanya (parseIdNumber membaca "30.000.000" maupun "30000000").
 * Nilai yang memakai koma (desimal) dibiarkan apa adanya.
 */
export function groupThousands(raw: string): string {
  if (raw.includes(',')) return raw
  const neg = raw.trim().startsWith('-')
  const digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  if (!digits) return neg ? '-' : ''
  return (neg ? '-' : '') + digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** Nilai awal (mis. "100000000" dari database) ditampilkan sudah bertitik; selain bilangan bulat dibiarkan. */
export function groupedDefault(v: string | number | null | undefined): string {
  const s = v === null || v === undefined ? '' : String(v)
  return /^-?\d+$/.test(s) ? groupThousands(s) : s
}

/** Pasang di onInput: format ulang sambil menjaga posisi kursor (dihitung dari jumlah digit di kirinya). */
export function onThousandsInput(e: React.FormEvent<HTMLInputElement>) {
  const el = e.currentTarget
  const before = el.value
  const next = groupThousands(before)
  if (next === before) return
  const caret = el.selectionStart ?? before.length
  const digitsLeft = before.slice(0, caret).replace(/\D/g, '').length
  el.value = next
  let pos = next.startsWith('-') ? 1 : 0
  let seen = 0
  while (pos < next.length && seen < digitsLeft) { if (/\d/.test(next[pos]!)) seen++; pos++ }
  el.setSelectionRange(pos, pos)
}
