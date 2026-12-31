import { useState } from 'react';
import type { FormEvent } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CheckboxField, SelectInput, TextInput } from '../components/ui/Field';
import { ErrorState, InlineNote, LoadingBlock, errorMessage } from '../components/ui/States';
import {
  usePaymentGatewayConfig,
  useUpdatePaymentGatewayConfig,
  type GatewayName,
  type PaymentGatewayUpdate,
  type RedactedGatewayConfig,
} from '../features/paymentGateway/api';
import { formatDateTime } from '../lib/format';
import { useDocumentTitle } from '../lib/useDocumentTitle';

const GATEWAY_LABELS: Record<GatewayName, string> = {
  midtrans: 'Midtrans',
  xendit: 'Xendit',
  manual_bank: 'Transfer bank manual',
};

function GatewayForm({ config }: { config: RedactedGatewayConfig }) {
  const update = useUpdatePaymentGatewayConfig();
  const [activeGateway, setActiveGateway] = useState<GatewayName>(config.activeGateway);
  const [isProduction, setIsProduction] = useState(config.midtrans.isProduction);
  const [serverKey, setServerKey] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [clearMidtrans, setClearMidtrans] = useState(false);
  const [clearXendit, setClearXendit] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setFailure(null);
    setSaved(false);

    if (!config.secretsAvailable && (serverKey.trim() !== '' || apiKey.trim() !== '')) {
      setFailure('TOTP_ENCRYPTION_KEY belum diisi di server; secret tidak bisa disimpan.');
      return;
    }

    const body: PaymentGatewayUpdate = {
      activeGateway,
      midtrans: { isProduction },
      xendit: {},
    };
    if (serverKey.trim() !== '') body.midtrans!.serverKey = serverKey.trim();
    else if (clearMidtrans) body.midtrans!.serverKey = null;

    if (apiKey.trim() !== '') body.xendit!.apiKey = apiKey.trim();
    else if (clearXendit) body.xendit!.apiKey = null;

    try {
      await update.mutateAsync(body);
      setServerKey('');
      setApiKey('');
      setClearMidtrans(false);
      setClearXendit(false);
      setSaved(true);
    } catch (error) {
      setFailure(errorMessage(error));
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {saved && <InlineNote tone="good">Konfigurasi gateway tersimpan dan langsung dipakai.</InlineNote>}
      {failure && (
        <div role="alert" className="rounded-control border border-bad/30 bg-bad-soft px-3 py-2 text-sm text-bad">
          {failure}
        </div>
      )}

      <SelectInput
        id="gateway-active"
        label="Gateway aktif"
        hint="Pembayaran baru memakai gateway ini kecuali metode meminta gateway lain."
        value={activeGateway}
        onChange={(event) => setActiveGateway(event.target.value as GatewayName)}
      >
        {(Object.keys(GATEWAY_LABELS) as GatewayName[]).map((name) => (
          <option key={name} value={name}>
            {GATEWAY_LABELS[name]}
          </option>
        ))}
      </SelectInput>

      <fieldset className="rounded-control border border-line p-4">
        <legend className="px-1 text-sm font-semibold text-ink">Midtrans</legend>
        <div className="space-y-4">
          <CheckboxField
            id="gateway-midtrans-production"
            label="Mode produksi"
            hint="Matikan untuk sandbox. Aktifkan hanya setelah server key produksi tersimpan."
            checked={isProduction}
            onChange={(event) => setIsProduction(event.target.checked)}
          />
          <p className="text-xs text-muted">
            Server key:{' '}
            {config.midtrans.serverKeyConfigured
              ? `tersimpan (${config.midtrans.serverKeyHint ?? 'dari environment'})`
              : 'belum dikonfigurasi'}
          </p>
          <TextInput
            id="gateway-midtrans-server-key"
            label="Server key baru"
            type="password"
            autoComplete="off"
            hint="Kosongkan untuk mempertahankan key yang tersimpan."
            value={serverKey}
            onChange={(event) => setServerKey(event.target.value)}
          />
          {config.midtrans.serverKeyConfigured && (
            <CheckboxField
              id="gateway-midtrans-clear"
              label="Hapus server key tersimpan"
              checked={clearMidtrans}
              onChange={(event) => setClearMidtrans(event.target.checked)}
            />
          )}
        </div>
      </fieldset>

      <fieldset className="rounded-control border border-line p-4">
        <legend className="px-1 text-sm font-semibold text-ink">Xendit</legend>
        <div className="space-y-4">
          <p className="text-xs text-muted">
            API key:{' '}
            {config.xendit.apiKeyConfigured
              ? `tersimpan (${config.xendit.apiKeyHint ?? '****'})`
              : 'belum dikonfigurasi'}
          </p>
          <TextInput
            id="gateway-xendit-api-key"
            label="API key baru"
            type="password"
            autoComplete="off"
            hint="Kosongkan untuk mempertahankan key yang tersimpan."
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
          />
          {config.xendit.apiKeyConfigured && (
            <CheckboxField
              id="gateway-xendit-clear"
              label="Hapus API key tersimpan"
              checked={clearXendit}
              onChange={(event) => setClearXendit(event.target.checked)}
            />
          )}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Secret tidak pernah ditampilkan kembali. Server hanya mengirim status dan empat karakter
          terakhir.
        </p>
        <Button type="submit" loading={update.isPending}>
          Simpan konfigurasi
        </Button>
      </div>
    </form>
  );
}

export function PaymentGatewayPage() {
  useDocumentTitle('Payment gateway');
  const config = usePaymentGatewayConfig();
  const data = config.data;

  return (
    <>
      <PageHeader
        title="Payment gateway"
        description="Koneksi gateway pembayaran hanya diatur oleh super admin. Kredensial disimpan terenkripsi dan tidak pernah dikembalikan utuh ke browser."
        eyebrow="Super admin"
      />

      {config.isLoading ? (
        <Card title="Memuat konfigurasi">
          <LoadingBlock label="Memuat konfigurasi payment gateway" />
        </Card>
      ) : config.error ? (
        <ErrorState
          error={config.error}
          title="Konfigurasi gateway gagal dimuat"
          onRetry={() => void config.refetch()}
        />
      ) : !data ? (
        <Card title="Konfigurasi belum tersedia">
          <p className="text-sm text-muted">Coba muat ulang halaman.</p>
        </Card>
      ) : (
        <div className="space-y-6">
          {!data.secretsAvailable && (
            <InlineNote tone="warn">
              TOTP_ENCRYPTION_KEY belum diisi di server. Secret gateway belum bisa disimpan lewat
              console sampai kunci enkripsi dipasang.
            </InlineNote>
          )}

          <Card
            title="Status koneksi"
            description="Ringkasan gateway aktif dan provider yang terdaftar di server."
          >
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold tracking-wide text-muted uppercase">Gateway aktif</dt>
                <dd className="mt-1">
                  <Badge tone="accent">{GATEWAY_LABELS[data.activeGateway]}</Badge>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold tracking-wide text-muted uppercase">Provider terdaftar</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {data.providers.map((provider) => (
                    <Badge key={provider}>{provider}</Badge>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold tracking-wide text-muted uppercase">Diperbarui</dt>
                <dd className="mt-1 text-ink-soft">
                  {data.updatedAt ? formatDateTime(data.updatedAt) : 'Belum pernah dari console'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold tracking-wide text-muted uppercase">Diperbarui oleh</dt>
                <dd className="mt-1 break-all text-ink-soft">{data.updatedBy ?? 'Sistem'}</dd>
              </div>
            </dl>
          </Card>

          <Card
            title="Pengaturan gateway"
            description="Perubahan berlaku langsung ke PaymentGatewayManager tanpa restart server."
          >
            <GatewayForm config={data} />
          </Card>

          <InlineNote>
            Kredensial gateway disimpan di tabel settings dengan enkripsi AES-256-GCM. Endpoint
            pengaturan umum sengaja menolak membaca atau menulis kunci payment.gateways.
          </InlineNote>
        </div>
      )}
    </>
  );
}
