'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowLeft, ChevronDown, ChevronRight, LayoutGrid, LogOut, Menu, Settings, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { signOut } from '@/app/auth-actions'
import { AppLogo, APP_NAME, APP_TAGLINE } from './AppLogo'
import { NotificationBell, SearchBox } from './HeaderTools'
import { QuickAddProvider } from './QuickAdd'
import { ALL_ITEMS, BOTTOM_ITEMS, NAV_GROUPS, isActivePath } from './nav'

interface ShellUser { name: string; email: string }

export function AppShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const pathname = usePathname()
  // Menu terbuka "untuk" path tertentu → otomatis tertutup saat pindah halaman (tanpa setState di efek).
  const [openAt, setOpenAt] = useState<string | null>(null)
  const open = openAt === pathname
  const setOpen = (v: boolean | ((p: boolean) => boolean)) => setOpenAt((typeof v === 'function' ? v(open) : v) ? pathname : null)
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  return (
    <QuickAddProvider>
    <div className="shell has-bnav">
      <a href="#konten" className="skip-link">Lewati ke konten</a>
      <Sidebar open={open} onClose={() => setOpen(false)} pathname={pathname} />
      <div className="shell-main">
        <TopBar user={user} onToggle={() => setOpen((v) => !v)} />
        <div className="shell-scroll">
          <main id="konten" className="shell-content" tabIndex={-1}>{children}</main>
          <footer className="footer">
            <p className="footer-copy">&copy; {new Date().getFullYear()} {APP_NAME}. Seluruh hak cipta dilindungi.</p>
            <p className="footer-meta">Satu ruang untuk mencatat, merencanakan, dan mencapai.</p>
          </footer>
        </div>
        <MobileBottomNav pathname={pathname} />
      </div>
    </div>
    </QuickAddProvider>
  )
}

function Sidebar({ open, onClose, pathname }: { open: boolean; onClose: () => void; pathname: string }) {
  return (
    <>
      {open && <div className="sidebar-overlay" aria-hidden="true" onClick={onClose} />}
      <aside className={`sidebar${open ? ' is-open' : ''}`} aria-label="Navigasi">
        <div className="sidebar-brand">
          <AppLogo size={40} />
          <span className="brand-text">
            <strong>{APP_NAME}</strong>
            <small>{APP_TAGLINE}</small>
          </span>
          <button className="sidebar-close" type="button" aria-label="Tutup menu" onClick={onClose}><X size={18} /></button>
        </div>
        <nav className="sidebar-nav">
          {NAV_GROUPS.map((g, gi) => (
            <div key={g.title}>
              <p className={`nav-label${gi ? ' nav-label-gap' : ''}`}>{g.title}</p>
              <ul className="nav-group">
                {g.items.map((item) => {
                  const active = isActivePath(pathname, item.href)
                  const Icon = item.icon
                  return (
                    <li key={item.href}>
                      <Link href={item.href} prefetch className={`nav-item${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined}>
                        <Icon size={17} strokeWidth={1.9} /><span>{item.label}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <form action={signOut}>
            <button className="nav-item nav-item-danger" type="submit"><LogOut size={17} strokeWidth={1.9} /><span>Keluar</span></button>
          </form>
        </div>
      </aside>
    </>
  )
}

function TopBar({ user, onToggle }: { user: ShellUser; onToggle: () => void }) {
  const initial = (user.name.trim()[0] ?? '?').toUpperCase()
  const pathname = usePathname()
  // Ponsel: judul halaman duduk sebaris dengan ikon di atas latar; setelah digulir bilah jadi kaca + judul ringkas.
  const [scrolled, setScrolled] = useState(false)
  const [title, setTitle] = useState<string | null>(null)
  const [back, setBack] = useState<string | null>(null)
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('.topbar')
    const onScroll = () => {
      setScrolled(window.scrollY > 4)
      const h1 = document.querySelector<HTMLElement>('.shell-content h1')
      // Judul besar memudar sambil tergulir ke bawah bilah; judul ringkas baru muncul setelah judul besar hilang
      // (tidak ada dua judul bertumpuk). Di layar lebar judul tidak dipudarkan.
      let passed = false
      if (h1) {
        const restBottom = h1.getBoundingClientRect().bottom + window.scrollY
        const p = Math.min(1, Math.max(0, window.scrollY / Math.max(1, restBottom - 6)))
        const mobile = window.matchMedia('(max-width: 767.98px)').matches
        // Lewat variabel CSS di <html> (bukan style elemen milik React) agar tidak bentrok saat hidrasi.
        document.documentElement.style.setProperty('--title-fade', mobile ? String(1 - p) : '1')
        passed = mobile ? p >= 1 : h1.getBoundingClientRect().bottom < (bar?.offsetHeight ?? 60)
      }
      setTitle(passed ? h1!.textContent : null)
      // Halaman detail: tombol kembali ikut menempel di bilah setelah tombol aslinya tergulir keluar.
      const bl = document.querySelector<HTMLAnchorElement>('.page > .back-link:first-child')
      setBack(bl && bl.getBoundingClientRect().bottom < (bar?.offsetHeight ?? 60) ? bl.getAttribute('href') : null)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])
  return (
    <header className={`topbar${scrolled ? ' is-scrolled' : ''}${title ? ' show-title' : ''}`}>
      <button className="topbar-burger" type="button" aria-label="Buka menu" onClick={onToggle}><Menu size={20} /></button>
      <AppLogo size={38} className="topbar-logo" />
      {back && <Link href={back} className="topbar-back" aria-label="Kembali"><ArrowLeft size={18} /></Link>}
      <span className="topbar-title" aria-hidden="true">{title}</span>
      <SearchBox />
      <div className="topbar-actions">
        <NotificationBell />
      </div>
      <UserMenu user={user} initial={initial} />
    </header>
  )
}

/** Profil di topbar: desktop menampilkan nama & email; ponsel cukup avatar. Ketuk → menu akun. */
function UserMenu({ user, initial }: { user: ShellUser; initial: string }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement | null>(null)
  const pathname = usePathname()
  const [at, setAt] = useState(pathname)
  if (at !== pathname) { setAt(pathname); setOpen(false) }
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])
  return (
    <div ref={root} className="topbar-user">
      <button type="button" className="user-btn" aria-haspopup="menu" aria-expanded={open} aria-label={`Akun: ${user.name}`} onClick={() => setOpen((v) => !v)}>
        <span className="avatar" aria-hidden="true">{initial}</span>
        <span className="user-meta">
          <span className="user-name">{user.name}</span>
          <span className="user-role">{user.email || 'Pengguna pribadi'}</span>
        </span>
        <ChevronDown size={16} className="user-chev" aria-hidden="true" />
      </button>
      {open && (
        <div className="menu user-menu" role="menu" aria-label="Akun">
          <div className="user-menu-head">
            <span className="avatar" aria-hidden="true">{initial}</span>
            <span className="min-w-0">
              <span className="user-name block">{user.name}</span>
              <span className="user-role block truncate">{user.email || 'Pengguna pribadi'}</span>
            </span>
          </div>
          <Link href="/pengaturan" role="menuitem" className="menu-item"><Settings size={16} aria-hidden="true" /><span className="menu-label">Pengaturan akun</span></Link>
          <form action={signOut}>
            <button type="submit" role="menuitem" className="menu-item menu-item-danger"><LogOut size={16} aria-hidden="true" /><span className="menu-label">Keluar</span></button>
          </form>
        </div>
      )}
    </div>
  )
}

// Punuk landai: tepi atas bar (y=36) naik halus melingkari lingkaran 54px (pusat 45,32) berjarak 7px.
const HUMP = 'M0 36 C3.5 36 5.7 32.57 6.24 28 A34 34 0 0 1 73.76 28 C74.3 32.57 76.5 36 80 36'

/** Menu bawah ponsel (< 768px): kapsul mengambang + punuk yang bergeser ke menu aktif, dan lembar "Lainnya". */
function MobileBottomNav({ pathname }: { pathname: string }) {
  const items = BOTTOM_ITEMS.map((h) => ALL_ITEMS.find((i) => i.href === h)!)
  const moreItems = ALL_ITEMS.filter((i) => !BOTTOM_ITEMS.includes(i.href))
  const slots = items.length + 1
  const directIdx = items.findIndex((i) => isActivePath(pathname, i.href))
  const moreActive = directIdx < 0 && moreItems.some((m) => isActivePath(pathname, m.href))
  const active = directIdx >= 0 ? directIdx : moreActive ? items.length : -1
  const BubbleIcon = active < 0 ? null : active === items.length
    ? (moreItems.find((m) => isActivePath(pathname, m.href))?.icon ?? LayoutGrid)
    : items[active]!.icon
  const bubbleKey = active === items.length ? pathname : String(active)

  const [sheetAt, setSheetAt] = useState<string | null>(null)
  const sheetOpen = sheetAt === pathname
  const setSheetOpen = (v: boolean) => setSheetAt(v ? pathname : null)
  const moreBtn = useRef<HTMLButtonElement | null>(null)
  const sheet = useRef<HTMLDivElement | null>(null)
  const titleId = useId()
  useEffect(() => {
    if (!sheetOpen) return
    document.body.style.overflow = 'hidden'
    requestAnimationFrame(() => sheet.current?.querySelector<HTMLElement>('a, button')?.focus())
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setSheetAt(null); moreBtn.current?.focus() } }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [sheetOpen])

  const groups = NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !BOTTOM_ITEMS.includes(i.href)) })).filter((g) => g.items.length)

  // Sembunyikan menu bawah saat pengguna menggulir ke bawah (membaca), tampilkan lagi saat menggulir ke atas.
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const atEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 8
      if (y < 80 || atEnd) setHidden(false)
      else if (y > last + 6) setHidden(true)
      else if (y < last - 6) setHidden(false)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <nav className={`bnav${hidden && !sheetOpen ? ' is-hidden' : ''}`} aria-label="Menu utama" data-testid="bottom-nav"
        style={{ '--i': Math.max(active, 0), '--n': slots } as React.CSSProperties}>
        {BubbleIcon && (
          <span className="bnav-bubble" aria-hidden="true">
            <span className="bnav-hump-glass" style={{ clipPath: `path('${HUMP} L80 37.5 L0 37.5 Z')` }} />
            <svg className="bnav-hump" width="80" height="38" viewBox="0 0 80 38"><path d={`${HUMP} L80 37.5 L0 37.5 Z`} className="hump-fill" /><path d={HUMP} transform="translate(0 0.75)" className="hump-edge" /></svg>
            <span className="bnav-circle"><BubbleIcon key={bubbleKey} size={23} strokeWidth={2} /></span>
          </span>
        )}
        {items.map((it, i) => {
          const Icon = it.icon
          return (
            <Link key={it.href} href={it.href} prefetch className={`bnav-item${i === active ? ' active' : ''}`} aria-current={i === active ? 'page' : undefined}>
              <span className="bnav-icon"><Icon size={21} strokeWidth={1.9} aria-hidden="true" /></span>
              <span className="bnav-label">{it.short ?? it.label}</span>
            </Link>
          )
        })}
        <button ref={moreBtn} className={`bnav-item${active === items.length ? ' active' : ''}`} type="button" aria-haspopup="dialog"
          aria-expanded={sheetOpen} aria-current={active === items.length ? 'page' : undefined} onClick={() => setSheetOpen(true)}>
          <span className="bnav-icon"><LayoutGrid size={21} strokeWidth={1.9} aria-hidden="true" /></span>
          <span className="bnav-label">Lainnya</span>
        </button>
      </nav>

      {sheetOpen && (
        <div className="sheet-root" onClick={(e) => { if (e.target === e.currentTarget) setSheetOpen(false) }}>
          <div ref={sheet} className="sheet" role="dialog" aria-modal="true" aria-labelledby={titleId}>
            <span className="sheet-handle" aria-hidden="true" />
            <div className="sheet-head">
              <div>
                <h2 id={titleId} className="sheet-title">Menu lainnya</h2>
                <p className="text-caption">Kalender, proyek, catatan & pencapaian</p>
              </div>
              <button className="sheet-close" type="button" aria-label="Tutup menu lainnya" onClick={() => setSheetOpen(false)}><X size={18} /></button>
            </div>
            <div className="sheet-body">
              {groups.map((g) => (
                <section key={g.title} className="sheet-group" aria-label={g.title}>
                  <p className="sheet-group-title">{g.title}</p>
                  <ul className="sheet-list">
                    {g.items.map((m) => {
                      const on = isActivePath(pathname, m.href)
                      const Icon = m.icon
                      return (
                        <li key={m.href}>
                          <Link href={m.href} prefetch className={`sheet-item${on ? ' current' : ''}`} aria-current={on ? 'page' : undefined}>
                            <span className="sheet-icon" aria-hidden="true"><Icon size={18} /></span>
                            <span className="min-w-0 flex-1">
                              <span className="sheet-label">{m.label}{on && <span className="badge sheet-now">Sedang dibuka</span>}</span>
                              <span className="sheet-desc">{m.desc}</span>
                            </span>
                            <ChevronRight size={16} className="sheet-chev" aria-hidden="true" />
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
