import { ApiError } from './http';

/** Backend mengirim sebagian pesan auth dalam bahasa Inggris; terjemahkan yang umum. */
export function authErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const message = error.message;
    if (/invalid email or password/i.test(message)) return 'Email atau password salah.';
    if (/email already registered/i.test(message)) return 'Email sudah terdaftar. Silakan masuk.';
    if (error.status === 429) return 'Terlalu banyak percobaan. Coba lagi beberapa saat.';
    return message;
  }
  if (error instanceof Error && error.message) return error.message;
  return 'Terjadi kesalahan yang tidak dikenal.';
}
