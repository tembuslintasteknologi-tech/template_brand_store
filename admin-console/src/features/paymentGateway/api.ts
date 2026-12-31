import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/session';

export type GatewayName = 'midtrans' | 'xendit' | 'manual_bank';

export interface RedactedGatewayConfig {
  activeGateway: GatewayName;
  midtrans: {
    isProduction: boolean;
    serverKeyConfigured: boolean;
    serverKeyHint: string | null;
  };
  xendit: {
    apiKeyConfigured: boolean;
    apiKeyHint: string | null;
  };
  secretsAvailable: boolean;
  providers: string[];
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface PaymentGatewayUpdate {
  activeGateway?: GatewayName;
  midtrans?: {
    isProduction?: boolean;
    serverKey?: string | null;
  };
  xendit?: {
    apiKey?: string | null;
  };
}

export function usePaymentGatewayConfig(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'payment-gateway'],
    enabled,
    queryFn: async () => (await api.get<RedactedGatewayConfig>('/admin/payment-gateway')).data,
  });
}

export function useUpdatePaymentGatewayConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: PaymentGatewayUpdate) =>
      (await api.patch<RedactedGatewayConfig>('/admin/payment-gateway', input)).data,
    onSuccess: (data) => {
      queryClient.setQueryData(['admin', 'payment-gateway'], data);
    },
  });
}
