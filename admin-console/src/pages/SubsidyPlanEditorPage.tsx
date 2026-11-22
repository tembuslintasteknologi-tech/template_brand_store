import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/useAuth';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CheckboxField, SelectInput, TextInput } from '../components/ui/Field';
import { LinkButton } from '../components/ui/LinkButton';
import {
  EmptyState,
  ErrorState,
  InlineNote,
  SkeletonRows,
  errorMessage,
} from '../components/ui/States';
import {
  createPlan,
  requestRecommendation,
  updatePlan,
  useSubsidyPlans,
  type RecommendationRequest,
} from '../features/subsidy/api';
import { ProductPicker } from '../features/subsidy/ProductPicker';
import { RecommendationPanel } from '../features/subsidy/RecommendationPanel';
import { formatCurrency, truncateMiddle } from '../lib/format';
import {
  MODE_HINTS,
  MODE_LABELS,
  emptyPlanForm,
  formFromPlan,
  markupsFromRecommendation,
  parseAmountInput,
  recommendationRequest,
  validatePlanForm,
  type PlanFormState,
} from '../lib/subsidy';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { SUBSIDY_MODES } from '../types/subsidy';
import type { ProductSummary } from '../types/api';
import type { SubsidyPlan } from '../types/subsidy';

function donorLabel(row: { productId: string; productLabel: string }): string {
  return row.productLabel !== '' && row.productLabel !== row.productId
    ? row.productLabel
    : `Produk ${truncateMiddle(row.productId, 4)}`;
}

export function SubsidyPlanEditorPage() {
  const { planId } = useParams<{ planId: string }>();
  const editing = Boolean(planId);
  useDocumentTitle(editing ? 'Ubah rencana ongkir' : 'Rencana ongkir baru');

  const { session } = useAuth();
  const branchId = session?.user.branchId ?? null;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const plans = useSubsidyPlans(editing && Boolean(branchId));
  const plan: SubsidyPlan | null =
    editing && plans.data ? plans.data.find((row) => row.id === planId) ?? null : null;

  const [form, setForm] = useState<PlanFormState>(emptyPlanForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveFailure, setSaveFailure] = useState<string | null>(null);
  const [recommendation, setRecommendation] = useState<
    Awaited<ReturnType<typeof requestRecommendation>> | null
  >(null);
  const [recommendationSignature, setRecommendationSignature] = useState<string | null>(null);
  const [recommendationError, setRecommendationError] = useState<string | null>(null);
  const hydratedPlanId = useRef<string | null>(null);

  // The list endpoint is the only way to read a plan, and it refetches on window focus. Hydrating
  // once keeps a background refetch from overwriting what the operator already typed.
  useEffect(() => {
    if (!plan || hydratedPlanId.current === plan.id) return;
    hydratedPlanId.current = plan.id;
    setForm(formFromPlan(plan));
  }, [plan]);

  const currentRequest = useMemo(() => recommendationRequest(form), [form]);
  const signature = currentRequest ? JSON.stringify(currentRequest) : null;
  const activeRecommendation =
    recommendation && recommendationSignature === signature ? recommendation : null;
  const recommendationIsStale = recommendation !== null && recommendationSignature !== signature;
  const markupCeiling = parseAmountInput(form.maxMarkupPercent);

  function update<K extends keyof PlanFormState>(key: K, value: PlanFormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const recommend = useMutation({
    mutationFn: (input: RecommendationRequest) => requestRecommendation(input),
    onSuccess: (data, input) => {
      setRecommendation(data);
      setRecommendationSignature(JSON.stringify(input));
      setRecommendationError(null);
    },
    onError: (error) => setRecommendationError(errorMessage(error)),
  });

  const save = useMutation({
    mutationFn: async (payload: unknown) =>
      planId ? updatePlan(planId, payload) : createPlan(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['subsidy'] });
      navigate('/subsidy', { replace: true });
    },
    onError: (error) => setSaveFailure(errorMessage(error)),
  });

  function computeRecommendation() {
    setRecommendationError(null);
    const input = recommendationRequest(form);
    if (!input) {
      setRecommendationError(
        'Lengkapi produk target, biaya ongkir, dan plafon markup sebelum menghitung rekomendasi.'
      );
      return;
    }
    recommend.mutate(input as unknown as RecommendationRequest);
  }

  function applyRecommendedMarkups() {
    if (!activeRecommendation) return;
    const rows = markupsFromRecommendation(activeRecommendation);
    if (rows.length === 0) {
      setRecommendationError('Rekomendasi ini tidak memuat markup donor yang bisa dipakai.');
      return;
    }
    update('manualMarkups', rows);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setSaveFailure(null);
    const result = validatePlanForm(form);
    setErrors(result.errors);
    if (!result.payload) {
      setSaveFailure('Masih ada isian yang perlu dibenahi sebelum rencana disimpan.');
      return;
    }
    save.mutate(result.payload);
  }

  if (!branchId) {
    return (
      <>
        <PageHeader title="Rencana ongkir" description="Rencana ongkir terikat ke satu cabang." />
        <InlineNote tone="warn">
          Akun ini tercatat sebagai admin cabang tetapi belum terhubung ke cabang mana pun. Rencana
          ongkir tidak bisa dibuat sebelum admin pusat memasang cabang pada akun ini.
        </InlineNote>
        <div className="mt-4">
          <Link to="/subsidy" className="text-sm font-semibold text-accent underline underline-offset-2">
            Kembali ke daftar rencana
          </Link>
        </div>
      </>
    );
  }

  if (editing && plans.isLoading) {
    return (
      <>
        <PageHeader title="Ubah rencana ongkir" description="Memuat rencana yang dipilih." />
        <Card>
          <SkeletonRows rows={5} label="Memuat rencana ongkir" />
        </Card>
      </>
    );
  }

  if (editing && plans.error) {
    return (
      <>
        <PageHeader title="Ubah rencana ongkir" description="Rencana tidak bisa dimuat." />
        <ErrorState
          error={plans.error}
          title="Rencana ongkir gagal dimuat"
          onRetry={() => void plans.refetch()}
        />
      </>
    );
  }

  if (editing && !plan) {
    return (
      <>
        <PageHeader title="Ubah rencana ongkir" description="Rencana yang dicari tidak ada." />
        <EmptyState
          title="Rencana tidak ditemukan"
          description="Rencana ini mungkin sudah dihapus. Daftar rencana selalu memuat data terbaru."
          action={<LinkButton to="/subsidy">Kembali ke daftar</LinkButton>}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={editing ? 'Ubah rencana ongkir' : 'Rencana ongkir baru'}
        description={
          editing
            ? 'Perubahan berlaku untuk pesanan berikutnya. Pesanan yang sudah checkout memakai angka yang terkunci saat itu.'
            : 'Tentukan produk yang digratiskan ongkirnya, lalu pilih dari mana biayanya ditutup.'
        }
        actions={<LinkButton to="/subsidy" variant="secondary">Kembali</LinkButton>}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <form onSubmit={submit} noValidate className="space-y-6">
          {saveFailure && (
            <div
              role="alert"
              className="rounded-control border border-bad/30 bg-bad-soft px-3 py-2 text-sm text-bad"
            >
              {saveFailure}
            </div>
          )}

          <Card title="Dasar rencana" description="Nama, produk target, dan biaya yang mau ditutup.">
            <div className="space-y-4">
              <TextInput
                id="plan-name"
                label="Nama rencana"
                hint="Dipakai di daftar rencana dan laporan performa. Contoh: Gratis ongkir kaos dasar."
                value={form.name}
                error={errors.name}
                maxLength={120}
                onChange={(event) => update('name', event.target.value)}
              />

              <ProductPicker
                id="plan-target"
                label="Produk target"
                hint="Ongkir gratis berlaku untuk pesanan yang berisi produk ini."
                error={errors.targetProductId}
                selectedId={form.targetProductId}
                selectedLabel={form.targetProductLabel || truncateMiddle(form.targetProductId, 6)}
                onSelect={(product: ProductSummary) => {
                  update('targetProductId', product.id);
                  update('targetProductLabel', product.title);
                }}
                onClear={() => {
                  update('targetProductId', '');
                  update('targetProductLabel', '');
                }}
              />

              <SelectInput
                id="plan-mode"
                label="Cara menutup ongkir"
                hint={MODE_HINTS[form.mode]}
                value={form.mode}
                error={errors.mode}
                onChange={(event) => update('mode', event.target.value as PlanFormState['mode'])}
              >
                {SUBSIDY_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {MODE_LABELS[mode]}
                  </option>
                ))}
              </SelectInput>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextInput
                  id="plan-shipping-cost"
                  label="Biaya ongkir yang ditanggung"
                  hint="Nilai ongkir yang biasanya dibayar pelanggan."
                  prefix="Rp"
                  inputMode="decimal"
                  value={form.shippingCost}
                  error={errors.shippingCost}
                  onChange={(event) => update('shippingCost', event.target.value)}
                />
                <TextInput
                  id="plan-max-markup"
                  label="Plafon markup"
                  hint="Persentase tertinggi yang boleh dikenakan pada satu produk donor."
                  suffix="%"
                  inputMode="decimal"
                  value={form.maxMarkupPercent}
                  error={errors.maxMarkupPercent}
                  onChange={(event) => update('maxMarkupPercent', event.target.value)}
                />
              </div>

              <CheckboxField
                id="plan-active"
                label="Aktifkan rencana setelah disimpan"
                hint="Rencana nonaktif tetap tersimpan tetapi tidak dipakai saat checkout."
                checked={form.isActive}
                onChange={(event) => update('isActive', event.target.checked)}
              />
            </div>
          </Card>

          {form.mode === 'manual' && (
            <Card
              title="Produk donor manual"
              description="Anda menentukan sendiri produk dan persentase markup. Angka ini menggantikan usulan otomatis saat rencana disimpan."
            >
              <div className="space-y-4">
                {errors.manualMarkups && (
                  <InlineNote tone="warn">{errors.manualMarkups}</InlineNote>
                )}

                {form.manualMarkups.length === 0 ? (
                  <p className="text-sm text-muted">
                    Belum ada donor. Tambahkan satu produk di bawah, atau hitung rekomendasi lalu
                    pakai markups yang diusulkan sistem.
                  </p>
                ) : (
                  <ul className="divide-y divide-line rounded-control border border-line">
                    {form.manualMarkups.map((row, index) => {
                      const percentError = errors[`manualMarkups.${index}.markupPercent`];
                      const productError = errors[`manualMarkups.${index}.productId`];
                      const percent = parseAmountInput(row.markupPercent);
                      return (
                        <li
                          key={`${row.productId}-${index}`}
                          className="flex flex-wrap items-end gap-3 px-3 py-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-ink">
                              {donorLabel(row)}
                            </p>
                            <p className="text-xs text-muted">
                              {truncateMiddle(row.productId, 4)}
                            </p>
                            {productError && (
                              <p className="mt-1 text-xs text-bad">{productError}</p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor={`manual-markup-${index}`}
                              className="mb-1 block text-xs font-medium text-ink"
                            >
                              Markup
                            </label>
                            <div className="flex items-center gap-1.5">
                              <input
                                id={`manual-markup-${index}`}
                                inputMode="decimal"
                                value={row.markupPercent}
                                aria-invalid={percentError ? true : undefined}
                                aria-describedby={percentError ? `manual-markup-${index}-error` : undefined}
                                onChange={(event) => {
                                  const next = form.manualMarkups.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? { ...item, markupPercent: event.target.value }
                                      : item
                                  );
                                  update('manualMarkups', next);
                                }}
                                className="min-h-11 w-24 rounded-control border border-line-strong bg-surface px-3 text-sm text-ink tabular focus-visible:outline-2 focus-visible:outline-accent"
                              />
                              <span className="text-sm text-muted">%</span>
                            </div>
                            {percentError && (
                              <p
                                id={`manual-markup-${index}-error`}
                                className="mt-1 text-xs font-medium text-bad"
                              >
                                {percentError}
                              </p>
                            )}
                            {!percentError &&
                              percent !== null &&
                              markupCeiling !== null &&
                              percent > markupCeiling && (
                                <p className="mt-1 text-xs text-warn">
                                  Dibatasi plafon saat snapshot dihitung.
                                </p>
                              )}
                          </div>

                          <Button
                            variant="ghost"
                            onClick={() => {
                              update(
                                'manualMarkups',
                                form.manualMarkups.filter((_, itemIndex) => itemIndex !== index)
                              );
                            }}
                          >
                            Hapus
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <ProductPicker
                  id="manual-donor"
                  label="Tambah produk donor"
                  hint="Cari produk yang sering dibeli bersama target, lalu tentukan markup-nya."
                  selectedId=""
                  selectedLabel=""
                  onSelect={(product: ProductSummary) => {
                    if (form.manualMarkups.some((row) => row.productId === product.id)) return;
                    update('manualMarkups', [
                      ...form.manualMarkups,
                      {
                        productId: product.id,
                        productLabel: product.title,
                        markupPercent: '5',
                      },
                    ]);
                  }}
                  onClear={() => undefined}
                />
              </div>
            </Card>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" loading={save.isPending}>
              {editing ? 'Simpan perubahan' : 'Simpan rencana'}
            </Button>
            <LinkButton to="/subsidy" variant="secondary">
              Batal
            </LinkButton>
          </div>
        </form>

        <div className="space-y-4">
          <Card
            title="Simulasi sebelum disimpan"
            description="Rekomendasi dihitung dari riwayat transaksi cabang ini, bukan dari perkiraan umum."
            actions={
              <Button variant="secondary" loading={recommend.isPending} onClick={computeRecommendation}>
                Hitung rekomendasi
              </Button>
            }
          >
            <SelectInput
              id="plan-window"
              label="Rentang riwayat"
              hint="Semakin panjang rentangnya, semakin banyak pesanan yang ikut dihitung."
              value={String(form.days)}
              onChange={(event) => update('days', Number(event.target.value))}
            >
              <option value="7">7 hari terakhir</option>
              <option value="30">30 hari terakhir</option>
              <option value="90">90 hari terakhir</option>
            </SelectInput>

            {recommendationError && (
              <div className="mt-4">
                <InlineNote tone="warn">{recommendationError}</InlineNote>
              </div>
            )}

            {recommendationIsStale && (
              <div className="mt-4">
                <InlineNote tone="warn">
                  Isian berubah setelah rekomendasi dihitung. Angka di bawah masih memakai isian
                  lama, jadi hitung ulang sebelum disimpan.
                </InlineNote>
              </div>
            )}

            <div className="mt-4">
              {activeRecommendation ? (
                <RecommendationPanel
                  recommendation={activeRecommendation}
                  refreshing={recommend.isPending}
                  onRefresh={computeRecommendation}
                  onUseMarkups={
                    activeRecommendation.mode === 'manual' ? applyRecommendedMarkups : undefined
                  }
                />
              ) : (
                <p className="text-sm text-muted">
                  Isi produk target, ongkir, dan plafon markup, lalu tekan Hitung rekomendasi untuk
                  melihat produk mana yang menutup biayanya.
                </p>
              )}
            </div>
          </Card>

          {editing && plan && (
            <Card title="Angka tersimpan" description="Snapshot yang dipakai saat terakhir disimpan.">
              <dl className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Ongkir</dt>
                  <dd className="font-medium text-ink tabular">{formatCurrency(plan.shippingCost)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Perkiraan kembali</dt>
                  <dd className="font-medium text-ink tabular">
                    {formatCurrency(plan.expectedRecovery)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Belum tertutup</dt>
                  <dd className="font-medium text-ink tabular">
                    {formatCurrency(plan.unallocatedAmount)}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-muted">
                Angka ini dihitung ulang setiap kali rencana disimpan, termasuk saat hanya status
                aktif yang diubah.
              </p>
            </Card>
          )}

          <InlineNote>
            Ongkir hanya digratiskan untuk pesanan yang seluruh itemnya dari satu cabang. Pesanan
            lintas cabang tetap memakai ongkir normal.
          </InlineNote>
        </div>
      </div>
    </>
  );
}
