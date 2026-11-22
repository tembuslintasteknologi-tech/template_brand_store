import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { useCapabilities } from '../features/permissions/api';
import { buildNavItems, roleLabel, type NavItem } from '../lib/permissions';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Dialog } from './ui/Dialog';
import { TextInput } from './ui/Field';
import { InlineNote, errorMessage } from './ui/States';

function initialsOf(name: string, fallback: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback.slice(0, 1).toUpperCase();
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase() || fallback.slice(0, 1).toUpperCase();
}

function navLinkClass(active: boolean): string {
  return [
    'block rounded-control px-3 py-2.5 text-sm transition-colors',
    active
      ? 'bg-accent-soft font-semibold text-accent'
      : 'text-ink-soft hover:bg-sunken hover:text-ink',
  ].join(' ');
}

function NavList({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Navigasi utama" className="space-y-1">
      {items.map((item) => {
        // `NavLink` marks `/subsidy` active for `/subsidy/performance` too. Each entry carries its
        // own matcher so the parent plan stays inactive while a detail page is open.
        const active = item.match(pathname);
        return (
          <NavLink
            key={item.to}
            to={item.to}
            aria-current={active ? 'page' : undefined}
            className={navLinkClass(active)}
            onClick={onNavigate}
          >
            <span className="block">{item.label}</span>
            <span className="mt-0.5 block text-xs font-normal text-muted">{item.hint}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

export function AppShell() {
  const { session, mustChangePassword, logout, changePassword } = useAuth();
  const { capabilities } = useCapabilities();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const closeDrawerRef = useRef<HTMLButtonElement>(null);

  const navItems = buildNavItems(capabilities);
  const user = session?.user;
  const displayName = user?.fullName || user?.email || 'Akun';

  // A route change always closes the mobile drawer, otherwise it covers the page you just opened.
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    closeDrawerRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  return (
    <div className="min-h-dvh bg-canvas">
      <a className="skip-link" href="#main-content">
        Lewati ke konten
      </a>

      <div className="lg:grid lg:grid-cols-[17rem_1fr]">
        <aside className="hidden border-r border-line bg-surface lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto">
          <div className="flex h-full flex-col px-4 py-5">
            <div className="px-1">
              <p className="text-lg font-semibold tracking-tight text-ink">TEMBUS</p>
              <p className="text-xs text-muted">Console operasional</p>
            </div>
            <div className="mt-6 flex-1">
              <NavList items={navItems} pathname={location.pathname} />
            </div>
            <div className="mt-6 border-t border-line pt-4">
              <p className="truncate text-sm font-medium text-ink">{displayName}</p>
              <p className="truncate text-xs text-muted">{user?.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Badge tone="accent">{roleLabel(user?.role ?? '')}</Badge>
                {user?.branchId && <Badge>Cabang aktif</Badge>}
              </div>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col">
          <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur">
            <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-expanded={drawerOpen}
                aria-controls="mobile-nav"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-line-strong bg-surface text-ink lg:hidden"
              >
                <span className="sr-only">Buka menu navigasi</span>
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
                </svg>
              </button>

              <p className="min-w-0 truncate text-sm font-medium text-ink lg:hidden">{displayName}</p>

              <div className="ml-auto flex items-center gap-2">
                <span className="hidden text-xs text-muted sm:inline">
                  {roleLabel(user?.role ?? '')}
                </span>
                <button
                  type="button"
                  onClick={() => setAccountOpen(true)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line-strong bg-surface px-2.5 text-sm font-medium text-ink hover:bg-sunken"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-7 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-ink"
                  >
                    {initialsOf(displayName, 'A')}
                  </span>
                  <span className="hidden sm:inline">Akun</span>
                </button>
              </div>
            </div>
          </header>

          {mustChangePassword && (
            <div className="px-4 pt-4 sm:px-6">
              <InlineNote tone="warn">
                <span className="font-semibold">Password masih default.</span> Ganti dulu supaya
                akun ini tidak bisa dipakai orang lain.{' '}
                <button
                  type="button"
                  onClick={() => setAccountOpen(true)}
                  className="font-semibold underline underline-offset-2"
                >
                  Ganti sekarang
                </button>
              </InlineNote>
            </div>
          )}

          <main id="main-content" className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
            <Outlet />
          </main>
        </div>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-ink/40"
          />
          <div
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
            className="relative flex h-full w-[min(20rem,85vw)] flex-col border-r border-line bg-surface px-4 py-5"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-semibold tracking-tight text-ink">TEMBUS</p>
                <p className="text-xs text-muted">Console operasional</p>
              </div>
              <button
                ref={closeDrawerRef}
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-line-strong bg-surface text-ink"
              >
                <span className="sr-only">Tutup menu</span>
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavList
                items={navItems}
                pathname={location.pathname}
                onNavigate={() => setDrawerOpen(false)}
              />
            </div>
            <div className="mt-4 border-t border-line pt-4">
              <p className="truncate text-sm font-medium text-ink">{displayName}</p>
              <p className="truncate text-xs text-muted">{user?.email}</p>
              <div className="mt-2">
                <Badge tone="accent">{roleLabel(user?.role ?? '')}</Badge>
              </div>
            </div>
          </div>
        </div>
      )}

      <Dialog
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        title="Akun"
        description={user ? `${user.email} · ${roleLabel(user.role)}` : undefined}
      >
        <AccountPanel mustChangePassword={mustChangePassword} changePassword={changePassword} />
        <div className="mt-6 border-t border-line pt-4">
          <Button
            variant="secondary"
            onClick={() => {
              logout();
              setAccountOpen(false);
            }}
          >
            Keluar dari console
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

interface AccountPanelProps {
  mustChangePassword: boolean;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

function AccountPanel({ mustChangePassword, changePassword }: AccountPanelProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (currentPassword === '') nextErrors.currentPassword = 'Isi password saat ini.';
    if (newPassword.length < 12) nextErrors.newPassword = 'Password baru minimal 12 karakter.';
    if (newPassword === currentPassword) {
      nextErrors.newPassword = 'Password baru harus berbeda dari password lama.';
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Ulangi password baru dengan tepat.';
    }
    setErrors(nextErrors);
    setFailure(null);
    setSaved(false);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSaved(true);
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {mustChangePassword && (
        <InlineNote tone="warn">
          Password akun ini masih default. Ganti sekarang sebelum memakai console untuk operasional.
        </InlineNote>
      )}
      {saved && <InlineNote tone="good">Password sudah diganti.</InlineNote>}
      {failure && (
        <div role="alert" className="rounded-control border border-bad/30 bg-bad-soft px-3 py-2 text-sm text-bad">
          {failure}
        </div>
      )}

      <TextInput
        id="current-password"
        label="Password saat ini"
        type="password"
        autoComplete="current-password"
        value={currentPassword}
        error={errors.currentPassword}
        onChange={(event) => setCurrentPassword(event.target.value)}
      />
      <TextInput
        id="new-password"
        label="Password baru"
        type="password"
        autoComplete="new-password"
        hint="Minimal 12 karakter dan tidak sama dengan password lama."
        value={newPassword}
        error={errors.newPassword}
        onChange={(event) => setNewPassword(event.target.value)}
      />
      <TextInput
        id="confirm-password"
        label="Ulangi password baru"
        type="password"
        autoComplete="new-password"
        value={confirmPassword}
        error={errors.confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
      />

      <div className="flex justify-end">
        <Button type="submit" loading={busy}>
          Simpan password
        </Button>
      </div>
    </form>
  );
}
