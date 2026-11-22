import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/useAuth';
import { PageHeader } from '../components/PageHeader';
import { LinkButton } from '../components/ui/LinkButton';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Dialog } from '../components/ui/Dialog';
import { ResponsiveTable, type Column } from '../components/ui/ResponsiveTable';
import {
  EmptyState,
  ErrorState,
  InlineNote,
  SkeletonRows,
  errorMessage,
} from '../components/ui/States';
import { deletePlan, updatePlan, useSubsidyPlans } from '../features/subsidy/api';
import { ModeBadge, VerdictBadge } from '../features/subsidy/VerdictBadge';
import { formatCurrency, truncateMiddle } from '../lib/format';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type { SubsidyPlan } from '../types/subsidy';

interface PlanActions {
  busyId: string | null;
  onToggle: (plan: SubsidyPlan) => void;
  onDelete: (plan: SubsidyPlan) => void;
}

function planColumns(actions: PlanActions): Column<SubsidyPlan>[] {
  return [
    {
      key: 'name',
      header: 'Rencana',
      mobileHidden: true,
      render: (plan) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">{plan.name}</p>
          <p className="mt-0.5 text-xs text-muted">{plan.targetProductTitle ?? truncateMiddle(plan.targetProductId, 6)}</p>
        </div>
      ),
    },
    {
      key: 'mode',
      header: 'Mode',
      render: (plan) => <ModeBadge mode={plan.mode} />,
    },
    {
      key: 'shippingCost',
      header: 'Ongkir ditanggung',
      align: 'right',
      render: (plan) => <span className="text-ink">{formatCurrency(plan.shippingCost)}</span>,
    },
    {
      key: 'expectedRecovery',
      header: 'Perkiraan kembali',
      align: 'right',
      render: (plan) => <span className="text-ink">{formatCurrency(plan.expectedRecovery)}</span>,
    },
    {
      key: 'verdict',
      header: 'Hasil perkiraan',
      render: (plan) => (
        <div className="flex flex-col items-start gap-1">
          <VerdictBadge verdict={plan.verdict} />
          {plan.unallocatedAmount > 0 && (
            <span className="text-xs text-warn">
              {formatCurrency(plan.unallocatedAmount)} belum tertutup
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (plan) =>
        plan.isActive ? <Badge tone="good">Aktif</Badge> : <Badge>Nonaktif</Badge>,
    },
    {
      key: 'actions',
      header: 'Aksi',
      render: (plan) => (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            variant="secondary"
            loading={actions.busyId === plan.id}
            onClick={() => actions.onToggle(plan)}
          >
            {plan.isActive ? 'Nonaktifkan' : 'Aktifkan'}
          </Button>
          <LinkButton to={`/subsidy/${plan.id}`} variant="ghost">
            Ubah
          </LinkButton>
          <Button variant="ghost" onClick={() => actions.onDelete(plan)}>
            Hapus
          </Button>
        </div>
      ),
    },
  ];
}

export function SubsidyPlansPage() {
  useDocumentTitle('Rencana ongkir');
  const { session } = useAuth();
  const branchId = session?.user.branchId ?? null;
  const plans = useSubsidyPlans(Boolean(branchId));
  const queryClient = useQueryClient();

  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SubsidyPlan | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['subsidy', 'plans'] });

  const toggleActive = useMutation({
    mutationFn: (plan: SubsidyPlan) => updatePlan(plan.id, { isActive: !plan.isActive }),
    onMutate: (plan) => {
      setBusyId(plan.id);
      setFailure(null);
      setNotice(null);
    },
    onSuccess: async (updated) => {
      setNotice(
        updated.isActive
          ? `Rencana "${updated.name}" sekarang aktif.`
          : `Rencana "${updated.name}" dinonaktifkan.`
      );
      await invalidate();
    },
    onError: (error) => setFailure(errorMessage(error)),
    onSettled: () => setBusyId(null),
  });

  const removePlan = useMutation({
    mutationFn: (plan: SubsidyPlan) => deletePlan(plan.id),
    onSuccess: async (_result, plan) => {
      setDeleteTarget(null);
      setFailure(null);
      setNotice(`Rencana "${plan.name}" dihapus.`);
      await invalidate();
    },
    onError: (error) => setFailure(errorMessage(error)),
  });

  const rows = plans.data ?? [];

  return (
    <>
      <PageHeader
        title="Rencana ongkir"
        description="Gratis ongkir dibiayai dari markup produk lain. Setiap rencana mengunci angkanya sendiri, jadi checkout tidak menghitung ulang."
        actions={
          <>
            <LinkButton to="/subsidy/performance" variant="secondary">
              Lihat performa
            </LinkButton>
            <LinkButton to="/subsidy/new">Rencana baru</LinkButton>
          </>
        }
      />

      {!branchId && (
        <div className="mb-4">
          <InlineNote tone="warn">
            Akun ini tercatat sebagai admin cabang tetapi belum terhubung ke cabang mana pun.
            Rencana ongkir butuh cabang, jadi daftar ini tidak bisa dimuat. Minta admin pusat
            memasang cabang pada akun Anda.
          </InlineNote>
        </div>
      )}

      {notice && (
        <div className="mb-4">
          <InlineNote tone="good">{notice}</InlineNote>
        </div>
      )}

      {failure && (
        <div className="mb-4">
          <div
            role="alert"
            className="rounded-control border border-bad/30 bg-bad-soft px-3 py-2 text-sm text-bad"
          >
            {failure}
          </div>
        </div>
      )}

      <Card
        title="Daftar rencana"
        description="Satu produk target hanya boleh punya satu rencana. Produk target lain tetap bisa punya rencana sendiri."
      >
        {!branchId ? (
          <EmptyState
            title="Cabang belum terpasang"
            description="Hubungi admin pusat untuk menautkan akun ini ke cabang penjualan."
          />
        ) : plans.isLoading ? (
          <SkeletonRows rows={4} label="Memuat rencana ongkir" />
        ) : plans.error ? (
          <ErrorState
            error={plans.error}
            title="Rencana ongkir gagal dimuat"
            onRetry={() => void plans.refetch()}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            title="Belum ada rencana"
            description="Buat rencana pertama untuk menggratiskan ongkir satu produk, lalu lihat produk mana yang menutup biayanya."
            action={<LinkButton to="/subsidy/new">Buat rencana pertama</LinkButton>}
          />
        ) : (
          <ResponsiveTable
            caption="Rencana gratis ongkir cabang ini"
            columns={planColumns({
              busyId,
              onToggle: (plan) => toggleActive.mutate(plan),
              onDelete: (plan) => setDeleteTarget(plan),
            })}
            rows={rows}
            rowKey={(plan) => plan.id}
            primary={(plan) => (
              <span className="flex flex-wrap items-center gap-2">
                <span>{plan.name}</span>
                {plan.isActive ? <Badge tone="good">Aktif</Badge> : <Badge>Nonaktif</Badge>}
              </span>
            )}
          />
        )}
      </Card>

      <div className="mt-6">
        <InlineNote>
          Ongkir hanya digratiskan untuk pesanan yang seluruh itemnya berasal dari satu cabang.
          Pesanan lintas cabang tetap memakai ongkir normal.
        </InlineNote>
      </div>

      <Dialog
        open={deleteTarget !== null}
        onClose={() => {
          if (!removePlan.isPending) setDeleteTarget(null);
        }}
        title="Hapus rencana?"
        description={
          deleteTarget
            ? `Rencana "${deleteTarget.name}" akan dihapus. Riwayat transaksi yang sudah tercatat tetap tersimpan.`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setDeleteTarget(null)}
              disabled={removePlan.isPending}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              loading={removePlan.isPending}
              onClick={() => {
                if (deleteTarget) removePlan.mutate(deleteTarget);
              }}
            >
              Hapus rencana
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-soft">
          Menghapus rencana menghentikan gratis ongkir untuk produk target ini. Pesanan yang sedang
          berjalan tidak berubah karena angkanya sudah terkunci saat checkout.
        </p>
      </Dialog>
    </>
  );
}
