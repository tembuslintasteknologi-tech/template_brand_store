import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AddressFields } from '../features/checkout/AddressFields';
import { OrderSummaryCard } from '../features/checkout/OrderSummaryCard';
import { commonBranches, requiredProducts } from '../features/checkout/branches';
import {
  cleanAddress,
  emptyAddress,
  hasErrors,
  validateAddress,
  type AddressErrors,
} from '../features/checkout/validation';
import { useCart } from '../features/cart/useCart';
import { Button, buttonClasses } from '../components/ui/Button';
import { EmptyState, ErrorState, InlineNote, LoadingBlock, errorMessage } from '../components/ui/States';
import { formatCurrency, formatInteger } from '../lib/format';
import { api } from '../lib/session';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type {
  BranchAvailabilityResult,
  CheckoutPayload,
  CheckoutResult,
  ShippingAddress,
  ShippingOptionsResult,
} from '../types/api';

export function CheckoutPage() {
  useDocumentTitle('Checkout');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const cartQuery = useCart();

  const [address, setAddress] = useState<ShippingAddress>(emptyAddress());
  const [addressErrors, setAddressErrors] = useState<AddressErrors>({});
  const [branchId, setBranchId] = useState('');
  const [quote, setQuote] = useState<ShippingOptionsResult | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [optionKey, setOptionKey] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const lines = cartQuery.data?.items ?? [];
  const products = requiredProducts(lines);
  const productsKey = products.map((product) => `${product.slug}:${product.quantity}`).join('|');

  const branchesQuery = useQuery({
    queryKey: ['checkout-branches', productsKey],
    queryFn: async () => {
      const results = await Promise.all(
        products.map(async (product) => {
          const { data } = await api.get<BranchAvailabilityResult>(
            `/products/${encodeURIComponent(product.slug)}/branches`
          );
          return data;
        })
      );
      return results;
    },
    enabled: products.length > 0,
  });

  const branches = commonBranches(products, branchesQuery.data ?? []);
  const selectedBranch = branches.find((branch) => branch.branchId === branchId) ?? branches[0] ?? null;
  const activeBranchId = selectedBranch?.branchId ?? '';

  const options = quote?.options ?? [];
  const selectedOption = options.find((option) => `${option.mode}:${option.service}` === optionKey) ?? null;

  const checkout = useMutation({
    mutationFn: async (payload: CheckoutPayload) => {
      const { data } = await api.post<CheckoutResult>('/checkout', payload);
      return data;
    },
    onSuccess: async (result) => {
      // Checkout menandai cart converted tanpa menghapus barisnya, jadi kosongkan setelah order dibuat.
      try {
        await api.delete('/cart');
      } catch {
        // Bila gagal, pelanggan tetap bisa mengosongkan keranjang dari halaman keranjang.
      }
      await queryClient.invalidateQueries({ queryKey: ['cart'] });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      navigate(`/pesanan/${result.orderId}`, {
        state: { orderNumber: result.orderNumber, totalAmount: result.totalAmount },
      });
    },
    onError: (error) => setSubmitError(errorMessage(error)),
  });

  function updateAddress(field: keyof ShippingAddress, value: string) {
    setAddress((current) => ({ ...current, [field]: value }));
    setAddressErrors((current) => ({ ...current, [field]: undefined }));
    if (field === 'city' || field === 'postalCode') {
      setQuote(null);
      setOptionKey('');
      setQuoteError(null);
    }
  }

  function selectBranch(nextBranchId: string) {
    setBranchId(nextBranchId);
    setQuote(null);
    setOptionKey('');
    setQuoteError(null);
  }

  function useMyLocation() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError('Peramban ini tidak mendukung deteksi lokasi. Isi alamat lalu cek ongkir biasa.');
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        });
        setLocating(false);
        setQuote(null);
        setOptionKey('');
        setQuoteError(null);
      },
      () => {
        setLocating(false);
        setLocationError('Lokasi tidak bisa diakses. Periksa izin lokasi lalu coba lagi.');
      },
      { enableHighAccuracy: false, timeout: 10_000 }
    );
  }

  function clearLocation() {
    setCoords(null);
    setLocationError(null);
    setQuote(null);
    setOptionKey('');
    setQuoteError(null);
  }

  async function requestQuote() {
    if (!activeBranchId) {
      setQuoteError('Pilih cabang pengirim terlebih dahulu.');
      return;
    }
    if (!address.city.trim() || !address.postalCode.trim()) {
      setQuoteError('Isi kota dan kode pos tujuan untuk menghitung ongkos kirim.');
      return;
    }
    setQuoteError(null);
    setQuoteLoading(true);
    try {
      const params = new URLSearchParams({
        branchId: activeBranchId,
        city: address.city.trim(),
        postalCode: address.postalCode.trim(),
      });
      if (coords) {
        params.set('latitude', String(coords.latitude));
        params.set('longitude', String(coords.longitude));
      }
      const { data } = await api.get<ShippingOptionsResult>(`/shipping/options?${params.toString()}`);
      setQuote(data);
      const first = data.options[0];
      setOptionKey(first ? `${first.mode}:${first.service}` : '');
    } catch (error) {
      setQuote(null);
      setOptionKey('');
      setQuoteError(errorMessage(error));
    } finally {
      setQuoteLoading(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    const errors = validateAddress(address);
    setAddressErrors(errors);
    if (hasErrors(errors)) return;
    if (!activeBranchId) {
      setSubmitError('Pilih cabang pengirim terlebih dahulu.');
      return;
    }
    if (!quote || options.length === 0) {
      setSubmitError('Hitung dan pilih layanan pengiriman terlebih dahulu.');
      return;
    }
    if (!selectedOption) {
      setSubmitError('Pilih salah satu layanan pengiriman.');
      return;
    }

    const payload: CheckoutPayload = {
      branchId: activeBranchId,
      items: lines.map((line) => ({
        productId: line.productId,
        ...(line.variantId ? { variantId: line.variantId } : {}),
        quantity: line.quantity,
        branchId: activeBranchId,
      })),
      shippingAddress: { ...cleanAddress(address), ...(coords ?? {}) },
      selectedMode: selectedOption.mode,
      selectedService: selectedOption.service,
    };
    checkout.mutate(payload);
  }

  if (cartQuery.isLoading) {
    return (
      <div className="max-w-2xl">
        <LoadingBlock label="Memuat keranjang" />
      </div>
    );
  }
  if (cartQuery.isError) {
    return (
      <ErrorState
        title="Keranjang gagal dimuat"
        error={cartQuery.error}
        onRetry={() => void cartQuery.refetch()}
      />
    );
  }
  if (lines.length === 0) {
    return (
      <EmptyState
        title="Keranjang masih kosong"
        description="Tambahkan produk ke keranjang sebelum melanjutkan checkout."
        action={
          <Link to="/produk" className={buttonClasses('primary')}>
            Buka katalog
          </Link>
        }
      />
    );
  }

  const subtotal = cartQuery.data?.total ?? 0;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-ink md:text-3xl">Checkout</h1>
        <p className="mt-1 text-sm text-muted">
          Lengkapi alamat, pilih cabang pengirim, lalu pilih layanan pengiriman.
        </p>
      </header>

      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="rounded-card border border-line bg-surface p-5">
            <h2 className="text-lg font-bold text-ink">Alamat pengiriman</h2>
            <div className="mt-4">
              <AddressFields address={address} errors={addressErrors} onChange={updateAddress} />
            </div>
          </section>

          <section className="rounded-card border border-line bg-surface p-5">
            <h2 className="text-lg font-bold text-ink">Cabang pengirim</h2>
            <p className="mt-1 text-sm text-muted">
              Satu pesanan dikirim dari satu cabang yang memiliki stok untuk semua produk.
            </p>

            {branchesQuery.isLoading && (
              <div className="mt-4">
                <LoadingBlock label="Memeriksa ketersediaan cabang" />
              </div>
            )}
            {branchesQuery.isError && (
              <div className="mt-4">
                <ErrorState
                  title="Ketersediaan cabang gagal dimuat"
                  error={branchesQuery.error}
                  onRetry={() => void branchesQuery.refetch()}
                />
              </div>
            )}
            {!branchesQuery.isLoading && !branchesQuery.isError && branches.length === 0 && (
              <div className="mt-4 space-y-3">
                <InlineNote tone="warn">
                  Belum ada satu cabang yang bisa mengirim semua produk di keranjang ini. Kurangi
                  atau pisahkan produk, lalu coba lagi.
                </InlineNote>
                <Link to="/keranjang" className={buttonClasses('secondary')}>
                  Kembali ke keranjang
                </Link>
              </div>
            )}
            {branches.length > 0 && (
              <fieldset className="mt-4 space-y-2">
                <legend className="sr-only">Pilih cabang pengirim</legend>
                {branches.map((branch) => {
                  const checked = activeBranchId === branch.branchId;
                  return (
                    <label
                      key={branch.branchId}
                      className={`flex min-h-11 cursor-pointer flex-wrap items-center justify-between gap-2 rounded-control border px-3 py-2 text-sm ${
                        checked ? 'border-accent bg-accent-soft' : 'border-line bg-surface'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="branchId"
                          value={branch.branchId}
                          checked={checked}
                          onChange={() => selectBranch(branch.branchId)}
                          className="size-5 accent-accent"
                        />
                        <span>
                          <span className="block font-semibold text-ink">{branch.name}</span>
                          <span className="block text-xs text-muted">{branch.city}</span>
                        </span>
                      </span>
                      <span className="text-xs text-ink-soft tabular">
                        {formatInteger(branch.available)} tersedia
                      </span>
                    </label>
                  );
                })}
              </fieldset>
            )}
          </section>

          <section className="rounded-card border border-line bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink">Layanan pengiriman</h2>
                <p className="mt-1 text-sm text-muted">
                  Tarif dihitung dari cabang terpilih ke kota dan kode pos tujuan.
                </p>
              </div>
              <Button
                variant="secondary"
                loading={quoteLoading}
                disabled={!activeBranchId || branches.length === 0}
                onClick={() => void requestQuote()}
              >
                Cek ongkos kirim
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              {coords ? (
                <>
                  <span className="text-xs text-ink-soft">
                    Koordinat tujuan terisi ({coords.latitude}, {coords.longitude}). Pengiriman
                    ondemand bisa dihitung bila cabang dalam radius layanan.
                  </span>
                  <Button variant="ghost" onClick={clearLocation}>
                    Hapus lokasi
                  </Button>
                </>
              ) : (
                <Button variant="ghost" loading={locating} onClick={useMyLocation}>
                  Pakai lokasi saya untuk ongkir ondemand
                </Button>
              )}
            </div>
            {locationError && (
              <div className="mt-2">
                <InlineNote tone="warn">{locationError}</InlineNote>
              </div>
            )}

            {quoteError && (
              <div className="mt-4">
                <InlineNote tone="bad">{quoteError}</InlineNote>
              </div>
            )}

            {quote && options.length === 0 && (
              <div className="mt-4 space-y-2">
                <InlineNote tone="warn">
                  Belum ada layanan pengiriman yang tersedia untuk rute ini.
                </InlineNote>
                {quote.unavailable.map((item, index) => (
                  <p key={`${item.mode}-${index}`} className="text-xs text-muted">
                    {item.mode}: {item.message}
                  </p>
                ))}
              </div>
            )}

            {options.length > 0 && (
              <fieldset className="mt-4 space-y-2">
                <legend className="sr-only">Pilih layanan pengiriman</legend>
                {options.map((option) => {
                  const key = `${option.mode}:${option.service}`;
                  const checked = optionKey === key;
                  return (
                    <label
                      key={key}
                      className={`flex min-h-11 cursor-pointer flex-wrap items-center justify-between gap-2 rounded-control border px-3 py-2 text-sm ${
                        checked ? 'border-accent bg-accent-soft' : 'border-line bg-surface'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="shippingOption"
                          value={key}
                          checked={checked}
                          onChange={() => setOptionKey(key)}
                          className="size-5 accent-accent"
                        />
                        <span>
                          <span className="block font-semibold text-ink">{option.name}</span>
                          <span className="block text-xs text-muted">
                            {option.provider} - estimasi {option.estimatedDays}
                          </span>
                        </span>
                      </span>
                      <span className="tabular font-semibold text-ink">
                        {formatCurrency(option.cost)}
                      </span>
                    </label>
                  );
                })}
                {quote?.unavailable && quote.unavailable.length > 0 && (
                  <p className="pt-1 text-xs text-muted">
                    Sebagian mode tidak tersedia: {quote.unavailable.map((item) => item.mode).join(', ')}
                  </p>
                )}
              </fieldset>
            )}

            {!quote && !quoteError && (
              <p className="mt-4 text-sm text-muted">
                Pilih cabang, isi kota dan kode pos, lalu tekan Cek ongkos kirim.
              </p>
            )}
          </section>
        </div>

        <div className="space-y-4">
          <OrderSummaryCard lines={lines} subtotal={subtotal} option={selectedOption} />
          {submitError && <ErrorState title="Pesanan gagal dibuat" error={submitError} />}
          <Button type="submit" loading={checkout.isPending} className="w-full">
            Buat pesanan
          </Button>
          <Link to="/keranjang" className={buttonClasses('secondary', 'w-full')}>
            Kembali ke keranjang
          </Link>
        </div>
      </form>
    </div>
  );
}
