import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { ApiError } from '../lib/http';
import { Button } from '../components/ui/Button';
import { TextInput } from '../components/ui/Field';
import { InlineNote } from '../components/ui/States';

interface ChallengeState {
  token: string;
  expiresIn: number;
}

function loginError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Email atau password tidak cocok.';
    if (error.status === 403) return error.message;
    if (error.status === 0) return error.message;
    if (error.status === 429) return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
    return error.message;
  }
  return 'Login gagal. Coba lagi.';
}

export function LoginPage() {
  const { session, login, verifyTwoFactor } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState<ChallengeState | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Masuk · TEMBUS Console';
  }, []);

  if (session) {
    return <Navigate to={from} replace />;
  }

  async function submitCredentials(event: FormEvent) {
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
        setChallenge({ token: outcome.challengeToken, expiresIn: outcome.expiresIn });
        setPassword('');
        setCode('');
      } else {
        navigate(from, { replace: true });
      }
    } catch (error) {
      setFailure(loginError(error));
    } finally {
      setBusy(false);
    }
  }

  async function submitCode(event: FormEvent) {
    event.preventDefault();
    if (!challenge) return;
    if (code.trim() === '') {
      setErrors({ code: 'Isi kode authenticator atau recovery code.' });
      return;
    }
    setErrors({});
    setFailure(null);
    setBusy(true);
    try {
      await verifyTwoFactor(challenge.token, code);
      navigate(from, { replace: true });
    } catch (error) {
      setFailure(loginError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col lg:grid lg:grid-cols-[1fr_27rem]">
      <section className="hidden border-r border-line bg-surface px-10 py-12 lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="text-lg font-semibold tracking-tight text-ink">TEMBUS</p>
          <p className="mt-1 text-xs tracking-wide text-muted uppercase">Console operasional</p>

          <h1 className="mt-12 max-w-md text-3xl font-semibold tracking-tight text-ink">
            Satu tempat untuk penjualan dan keputusan ongkir.
          </h1>
          <p className="mt-3 max-w-md text-sm text-ink-soft">
            Admin cabang mengatur rencana gratis ongkir dan melihat performanya sendiri. Admin pusat
            memantau laba rugi tiap cabang tanpa perlu menyetujui satu per satu.
          </p>

          <ul className="mt-8 space-y-3 text-sm text-ink-soft">
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
              Angka penjualan dan tren harian, dengan tabel angka di bawah grafik.
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
              Rencana ongkir disusun dari riwayat transaksi cabang sendiri.
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
              Setiap penolakan akses dijelaskan, bukan dibiarkan kosong.
            </li>
          </ul>
        </div>

        <p className="max-w-md text-xs text-muted">
          Sesi berakhir otomatis saat server menolak token. Tidak ada data pelanggan yang
          ditampilkan di halaman masuk.
        </p>
      </section>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-sm">
          <div className="mb-6 lg:hidden">
            <p className="text-lg font-semibold tracking-tight text-ink">TEMBUS</p>
            <p className="text-xs tracking-wide text-muted uppercase">Console operasional</p>
          </div>

          <div className="rounded-card border border-line bg-surface p-6">
            {challenge ? (
              <form onSubmit={submitCode} className="space-y-4" noValidate>
                <div>
                  <h2 className="text-lg font-semibold text-ink">Verifikasi dua langkah</h2>
                  <p className="mt-1 text-sm text-muted">
                    Masukkan kode 6 digit dari aplikasi authenticator, atau salah satu recovery code.
                  </p>
                </div>

                {failure && (
                  <div
                    role="alert"
                    className="rounded-control border border-bad/30 bg-bad-soft px-3 py-2 text-sm text-bad"
                  >
                    {failure}
                  </div>
                )}

                <TextInput
                  id="totp-code"
                  label="Kode verifikasi"
                  autoComplete="one-time-code"
                  inputMode="text"
                  hint={`Kode hanya berlaku sebentar. Sesi belum terbuka sebelum kode ini benar.`}
                  value={code}
                  error={errors.code}
                  onChange={(event) => setCode(event.target.value)}
                />

                <Button type="submit" loading={busy} className="w-full">
                  Buka console
                </Button>

                <button
                  type="button"
                  onClick={() => {
                    setChallenge(null);
                    setCode('');
                    setFailure(null);
                    setErrors({});
                  }}
                  className="min-h-11 w-full text-sm font-medium text-accent underline underline-offset-2"
                >
                  Kembali ke halaman masuk
                </button>
              </form>
            ) : (
              <form onSubmit={submitCredentials} className="space-y-4" noValidate>
                <div>
                  <h2 className="text-lg font-semibold text-ink">Masuk</h2>
                  <p className="mt-1 text-sm text-muted">
                    Gunakan akun admin pusat atau admin cabang.
                  </p>
                </div>

                {failure && (
                  <div
                    role="alert"
                    className="rounded-control border border-bad/30 bg-bad-soft px-3 py-2 text-sm text-bad"
                  >
                    {failure}
                  </div>
                )}

                <TextInput
                  id="login-email"
                  label="Email"
                  type="email"
                  autoComplete="username"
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
            )}
          </div>

          <div className="mt-4">
            <InlineNote>
              Akun customer tidak bisa memakai console ini. Kalau akun admin memakai 2FA, password
              yang benar baru membuka langkah kode.
            </InlineNote>
          </div>
        </div>
      </main>
    </div>
  );
}
