import { useState } from 'react';
import type { FormEvent } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Dialog } from '../components/ui/Dialog';
import { SelectInput, TextInput } from '../components/ui/Field';
import { ResponsiveTable, type Column } from '../components/ui/ResponsiveTable';
import { EmptyState, ErrorState, InlineNote, SkeletonRows, errorMessage } from '../components/ui/States';
import {
  useBranchAccounts,
  useCreateBranchAccount,
  useStoreBranches,
  useUpdateBranchAccount,
  type BranchAccount,
  type StoreBranch,
} from '../features/branchAccounts/api';
import { formatDate } from '../lib/format';
import { useDocumentTitle } from '../lib/useDocumentTitle';

type DialogMode = { type: 'create' } | { type: 'edit'; account: BranchAccount } | null;

function statusTone(status: string): 'good' | 'bad' | 'neutral' {
  if (status === 'active') return 'good';
  if (status === 'suspended') return 'bad';
  return 'neutral';
}

function statusLabel(status: string): string {
  if (status === 'active') return 'Aktif';
  if (status === 'suspended') return 'Suspended';
  return status;
}

function branchOptions(branches: StoreBranch[]) {
  return branches
    .filter((branch) => branch.isActive !== false)
    .map((branch) => (
      <option key={branch.id} value={branch.id}>
        {branch.name}
        {branch.code ? ` (${branch.code})` : ''}
      </option>
    ));
}

interface FormProps {
  branches: StoreBranch[];
  onDone: () => void;
}

function CreateAccountForm({ branches, onDone }: FormProps) {
  const create = useCreateBranchAccount();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [branchId, setBranchId] = useState('');
  const [phone, setPhone] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!email.trim()) next.email = 'Email wajib diisi.';
    if (fullName.trim().length < 2) next.fullName = 'Nama minimal 2 karakter.';
    if (password.length < 12) next.password = 'Password minimal 12 karakter.';
    if (!branchId) next.branchId = 'Pilih cabang.';
    setErrors(next);
    setFailure(null);
    if (Object.keys(next).length > 0) return;

    try {
      await create.mutateAsync({
        email: email.trim(),
        fullName: fullName.trim(),
        password,
        branchId,
        ...(phone.trim() ? { phone: phone.trim() } : {}),
      });
      onDone();
    } catch (error) {
      setFailure(errorMessage(error));
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {failure && <InlineNote tone="warn">{failure}</InlineNote>}
      <TextInput
        id="branch-account-email"
        label="Email"
        type="email"
        autoComplete="off"
        value={email}
        error={errors.email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <TextInput
        id="branch-account-name"
        label="Nama lengkap"
        value={fullName}
        error={errors.fullName}
        onChange={(event) => setFullName(event.target.value)}
      />
      <TextInput
        id="branch-account-phone"
        label="Telepon (opsional)"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
      />
      <SelectInput
        id="branch-account-branch"
        label="Cabang"
        value={branchId}
        error={errors.branchId}
        onChange={(event) => setBranchId(event.target.value)}
      >
        <option value="">Pilih cabang</option>
        {branchOptions(branches)}
      </SelectInput>
      <TextInput
        id="branch-account-password"
        label="Password awal"
        type="password"
        autoComplete="new-password"
        hint="Minimal 12 karakter. Sampaikan ke admin cabang lewat kanal aman."
        value={password}
        error={errors.password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <div className="flex justify-end gap-2">
        <Button type="submit" loading={create.isPending}>
          Simpan akun
        </Button>
      </div>
    </form>
  );
}

function EditAccountForm({ account, branches, onDone }: FormProps & { account: BranchAccount }) {
  const update = useUpdateBranchAccount();
  const [fullName, setFullName] = useState(account.fullName);
  const [branchId, setBranchId] = useState(account.branchId ?? '');
  const [status, setStatus] = useState<'active' | 'suspended'>(
    account.status === 'suspended' ? 'suspended' : 'active'
  );
  const [password, setPassword] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Nama minimal 2 karakter.';
    if (!branchId) next.branchId = 'Pilih cabang.';
    if (password && password.length < 12) next.password = 'Password minimal 12 karakter.';
    setErrors(next);
    setFailure(null);
    if (Object.keys(next).length > 0) return;

    try {
      await update.mutateAsync({
        id: account.id,
        patch: {
          fullName: fullName.trim(),
          branchId,
          status,
          ...(password ? { password } : {}),
        },
      });
      onDone();
    } catch (error) {
      setFailure(errorMessage(error));
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {failure && <InlineNote tone="warn">{failure}</InlineNote>}
      <TextInput
        id="branch-edit-email"
        label="Email"
        value={account.email}
        disabled
        readOnly
      />
      <TextInput
        id="branch-edit-name"
        label="Nama lengkap"
        value={fullName}
        error={errors.fullName}
        onChange={(event) => setFullName(event.target.value)}
      />
      <SelectInput
        id="branch-edit-branch"
        label="Cabang"
        value={branchId}
        error={errors.branchId}
        onChange={(event) => setBranchId(event.target.value)}
      >
        <option value="">Pilih cabang</option>
        {branchOptions(branches)}
      </SelectInput>
      <SelectInput
        id="branch-edit-status"
        label="Status akun"
        value={status}
        onChange={(event) => setStatus(event.target.value as 'active' | 'suspended')}
      >
        <option value="active">Aktif</option>
        <option value="suspended">Suspended</option>
      </SelectInput>
      <TextInput
        id="branch-edit-password"
        label="Password baru (opsional)"
        type="password"
        autoComplete="new-password"
        hint="Kosongkan bila tidak mengganti password. Minimal 12 karakter."
        value={password}
        error={errors.password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <div className="flex justify-end gap-2">
        <Button type="submit" loading={update.isPending}>
          Simpan perubahan
        </Button>
      </div>
    </form>
  );
}

export function BranchAccountsPage() {
  useDocumentTitle('Akun admin cabang');
  const accounts = useBranchAccounts();
  const branches = useStoreBranches();
  const [mode, setMode] = useState<DialogMode>(null);

  const branchList = branches.data ?? [];

  const columns: Column<BranchAccount>[] = [
    {
      key: 'account',
      header: 'Akun',
      render: (account) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">{account.fullName}</p>
          <p className="mt-0.5 text-xs text-muted">{account.email}</p>
        </div>
      ),
    },
    {
      key: 'branch',
      header: 'Cabang',
      render: (account) => (
        <span className="text-ink">
          {account.branchName ?? <span className="text-warn">Belum tertaut</span>}
          {account.branchCode && <span className="block text-xs text-muted">{account.branchCode}</span>}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (account) => (
        <Badge tone={statusTone(account.status)}>{statusLabel(account.status)}</Badge>
      ),
    },
    {
      key: 'createdAt',
      header: 'Dibuat',
      render: (account) => <span className="text-ink-soft">{formatDate(account.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (account) => (
        <Button variant="secondary" onClick={() => setMode({ type: 'edit', account })}>
          Ubah
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Akun admin cabang"
        description="Buat dan kelola akun admin cabang. Setiap akun wajib terhubung ke satu cabang aktif."
        actions={<Button onClick={() => setMode({ type: 'create' })}>Tambah akun</Button>}
      />

      {branches.error && (
        <div className="mb-4">
          <ErrorState
            error={branches.error}
            title="Daftar cabang gagal dimuat"
            onRetry={() => void branches.refetch()}
          />
        </div>
      )}

      <Card
        title="Daftar akun"
        description="Akun yang dinonaktifkan tetap tercatat di sini dengan status suspended."
      >
        {accounts.isLoading ? (
          <SkeletonRows rows={5} label="Memuat akun cabang" />
        ) : accounts.error ? (
          <ErrorState
            error={accounts.error}
            title="Akun cabang gagal dimuat"
            onRetry={() => void accounts.refetch()}
          />
        ) : (accounts.data?.accounts.length ?? 0) === 0 ? (
          <EmptyState
            title="Belum ada admin cabang"
            description="Tambahkan akun pertama supaya cabang bisa mengelola rencana ongkir dan pesanannya."
            action={<Button onClick={() => setMode({ type: 'create' })}>Tambah akun</Button>}
          />
        ) : (
          <ResponsiveTable
            caption="Daftar akun admin cabang"
            columns={columns}
            rows={accounts.data?.accounts ?? []}
            rowKey={(account) => account.id}
            primary={(account) => account.fullName}
          />
        )}
      </Card>

      <div className="mt-6">
        <InlineNote>
          Role admin cabang hanya memegang scope operasional. Akses keuangan, pengaturan toko, dan
          pengelolaan izin tetap ada di admin pusat.
        </InlineNote>
      </div>

      <Dialog
        open={mode !== null}
        onClose={() => setMode(null)}
        title={mode?.type === 'edit' ? 'Ubah akun admin cabang' : 'Tambah akun admin cabang'}
        description={
          mode?.type === 'edit'
            ? 'Perubahan cabang atau status berlaku pada permintaan berikutnya.'
            : 'Akun baru langsung aktif setelah disimpan.'
        }
      >
        {mode?.type === 'create' && (
          <CreateAccountForm
            key="create"
            branches={branchList}
            onDone={() => setMode(null)}
          />
        )}
        {mode?.type === 'edit' && (
          <EditAccountForm
            key={mode.account.id}
            account={mode.account}
            branches={branchList}
            onDone={() => setMode(null)}
          />
        )}
      </Dialog>
    </>
  );
}
