import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { TextInput } from '../components/ui/Field';
import { InlineNote } from '../components/ui/States';
import { authErrorMessage } from '../lib/authErrors';
import { api } from '../lib/session';
import { useDocumentTitle } from '../lib/useDocumentTitle';

interface FieldErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
}

export function RegisterPage() {
  useDocumentTitle('Daftar');
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FieldErrors = {};
    if (fullName.trim().length < 2) nextErrors.fullName = 'Nama lengkap minimal 2 karakter.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Format email tidak valid.';
    if (password.length < 8) nextErrors.password = 'Password minimal 8 karakter.';
    setErrors(nextErrors);
    setFailure(null);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      await api.post('/auth/register', {
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        ...(phone.trim() ? { phone: phone.trim() } : {}),
      });
      navigate('/masuk', { replace: true, state: { email: email.trim(), registered: true } });
    } catch (error) {
      setFailure(authErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-5 py-4">
      <header>
        <h1 className="text-2xl font-bold text-ink md:text-3xl">Daftar akun pelanggan</h1>
        <p className="mt-1 text-sm text-muted">
          Satu akun untuk keranjang, checkout, riwayat pesanan, dan pelacakan paket.
        </p>
      </header>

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
          id="register-name"
          label="Nama lengkap"
          autoComplete="name"
          value={fullName}
          error={errors.fullName}
          onChange={(event) => setFullName(event.target.value)}
        />
        <TextInput
          id="register-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          error={errors.email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextInput
          id="register-phone"
          label="Nomor telepon (opsional)"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          error={errors.phone}
          onChange={(event) => setPhone(event.target.value)}
        />
        <TextInput
          id="register-password"
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="Minimal 8 karakter."
          value={password}
          error={errors.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button type="submit" loading={busy} className="w-full">
          Daftar
        </Button>
      </form>

      <InlineNote>
        Setelah mendaftar, kamu akan diarahkan ke halaman masuk untuk memakai akun baru.
      </InlineNote>

      <p className="text-sm text-ink-soft">
        Sudah punya akun?{' '}
        <Link to="/masuk" className="font-semibold text-accent underline underline-offset-2">
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}
