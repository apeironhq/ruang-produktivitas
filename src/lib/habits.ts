import { addDays, weekdayMon0 } from './dates'

/** Statistik satu kebiasaan dari tanggal check-in ("YYYY-MM-DD"), dihitung relatif ke hari ini (zona pengguna). */
export function habitStats(dates: string[], today: string) {
  const set = new Set(dates)
  // Streak berjalan: berakhir hari ini, atau kemarin bila hari ini belum check-in (masih bisa dilanjutkan).
  let current = 0
  let d = set.has(today) ? today : addDays(today, -1)
  while (set.has(d)) { current++; d = addDays(d, -1) }
  // Streak terbaik
  const sorted = [...set].sort()
  let best = 0, run = 0, prev = ''
  for (const x of sorted) { run = prev && addDays(prev, 1) === x ? run + 1 : 1; best = Math.max(best, run); prev = x }
  const weekStart = addDays(today, -weekdayMon0(today))
  const thisWeek = sorted.filter((x) => x >= weekStart && x <= today).length
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((day) => ({ day, done: set.has(day) }))
  return { doneToday: set.has(today), current, best, thisWeek, total: set.size, last7 }
}

export const DOW_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

/**
 * Streak kebiasaan mingguan, dalam minggu: minggu (Senin–Minggu) yang check-in-nya mencapai
 * target dihitung berturut-turut. Minggu berjalan yang belum mencapai target tidak memutus streak.
 */
export function weeklyStreak(dates: string[], today: string, timesPerWeek: number) {
  const target = Math.max(1, timesPerWeek)
  const perWeek = new Map<string, number>()
  for (const d of new Set(dates)) {
    const ws = addDays(d, -weekdayMon0(d))
    perWeek.set(ws, (perWeek.get(ws) ?? 0) + 1)
  }
  const met = (ws: string) => (perWeek.get(ws) ?? 0) >= target
  const thisWeek = addDays(today, -weekdayMon0(today))
  let current = 0
  let ws = met(thisWeek) ? thisWeek : addDays(thisWeek, -7)
  while (met(ws)) { current++; ws = addDays(ws, -7) }
  let best = 0, run = 0, prev = ''
  for (const w of [...perWeek.keys()].filter(met).sort()) { run = prev && addDays(prev, 7) === w ? run + 1 : 1; best = Math.max(best, run); prev = w }
  return { current, best }
}
