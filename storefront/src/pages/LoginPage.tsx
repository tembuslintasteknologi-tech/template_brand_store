import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { Button, buttonClasses } from '../components/ui/Button';
import { TextInput } from '../components/ui/Field';
import { InlineNote } from '../components/ui/States';
import { authErrorMessage } from '../lib/authErrors';
import { safeNextPath } from '../lib/session';
import { useDocumentTitle } from '../lib/useDocumentTitle';

interface LoginLocationState {
  from?: string;
  email?: string;
  registered?: boolean;
}

export function LoginPage() {
  useDocumentTitle('Masuk');
  const { session, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const state = (location.state ?? null) as LoginLocationState | null;
  const next = safeNextPath(searchParams.get('next') ?? state?.from ?? '/');

  const [email, setEmail] = useState(state?.email ?? '');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (session) {
    return <Navigate to={next} replace />;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (email.trim() === '') nextErrors.email = 'Isi email akun.';
    if (password === '') nextErrors.password = 'Isi password.';
    setErrors(nextErrors);
    setFailure(null);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      const outcome = await login(email, password);
      if (outcome.kind === 'challenge') {
        setFailure(
          'Akun ini memerlukan verifikasi dua langkah. Storefront hanya untuk akun pelanggan; staf dapat masuk lewat TEMBUS Console.'
        );
        setPassword('');
        return;
      }
      navigate(next, { replace: true });
    } catch (error) {
      setFailure(authErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-5 py-4">
      <header>
        <h1 className="text-2xl font-bold text-ink md:text-3xl">Masuk ke akun</h1>
        <p className="mt-1 text-sm text-muted">
          Gunakan email dan password akun pelanggan untuk berbelanja dan melihat pesanan.
        </p>
      </header>

      {state?.registered && (
        <InlineNote tone="good">
          Pendaftaran berhasil. Silakan masuk dengan email dan password yang baru dibuat.
        </InlineNote>
      )}

      <form
        onSubmit={submit}
        noValidate
        className="space-y-4 rounded-card border border-line bg-surface p-5"
      >
        {failure && (
          <div role="alert" className="rounded-control border border-bad/30 bg-bad-soft px-3 py-2 text-sm text-bad">
            {failure}
          </div>
        )}
        <TextInput
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          error={errors.email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextInput
          id="login-password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          error={errors.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button type="submit" loading={busy} className="w-full">
          Masuk
        </Button>
      </form>

      <p className="text-sm text-ink-soft">
        Belum punya akun?{' '}
        <Link to="/daftar" className="font-semibold text-accent underline underline-offset-2">
          Daftar sebagai pelanggan
        </Link>
      </p>

      <div className="rounded-control border border-line bg-surface px-4 py-3 text-sm text-ink-soft">
        <p className="font-semibold text-ink">Staf TEMBUS?</p>
        <p className="mt-1">
          Akun admin, cabang, dan super admin tidak bisa dipakai di storefront. Gunakan TEMBUS
          Console untuk akun staf.
        </p>
      </div>

      <Link to="/" className={buttonClasses('ghost', 'w-full')}>
        Kembali ke beranda
      </Link>
    </div>
  );
}
