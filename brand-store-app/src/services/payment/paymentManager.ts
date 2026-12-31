import { PaymentProvider } from './paymentProvider.js';
import { MidtransProvider } from './midtransProvider.js';
import { XenditProvider } from './xenditProvider.js';
import { ManualBankProvider } from './manualBankProvider.js';
import { unifiedConfig } from '../../config/unifiedConfig.js';

function allowUnsignedWebhook(): boolean {
  if (unifiedConfig.env === 'production') return false;
  return process.env.PAYMENT_INSECURE_WEBHOOK === 'true';
}

export interface RuntimeGatewayConfig {
  activeGateway?: string;
  midtrans?: {
    serverKey?: string;
    isProduction?: boolean;
  };
  xendit?: {
    apiKey?: string;
  };
}

export class PaymentGatewayManager {
  private providers: Map<string, PaymentProvider> = new Map();
  private defaultGateway = 'midtrans';

  constructor() {
    this.applyRuntimeConfig({
      activeGateway: 'midtrans',
      midtrans: {
        serverKey: unifiedConfig.midtrans.serverKey,
        isProduction: unifiedConfig.midtrans.isProduction,
      },
    });
  }

  applyRuntimeConfig(config: RuntimeGatewayConfig) {
    if (config.activeGateway) {
      this.defaultGateway = config.activeGateway;
    }
    this.providers.set(
      'midtrans',
      new MidtransProvider({
        serverKey: config.midtrans?.serverKey ?? unifiedConfig.midtrans.serverKey,
        isProduction: config.midtrans?.isProduction ?? unifiedConfig.midtrans.isProduction,
        allowUnsignedWebhook: allowUnsignedWebhook(),
      })
    );
    this.providers.set('xendit', new XenditProvider(config.xendit?.apiKey, allowUnsignedWebhook()));
    this.providers.set('manual_bank', new ManualBankProvider());
  }

  getDefaultGateway(): string {
    return this.defaultGateway;
  }

  registerProvider(name: string, provider: PaymentProvider) {
    this.providers.set(name, provider);
  }

  getProvider(name: string): PaymentProvider {
    const provider = this.providers.get(name);
    if (!provider) {
      throw new Error(`Unsupported payment provider: ${name}`);
    }
    return provider;
  }

  listProviders(): string[] {
    return Array.from(this.providers.keys());
  }
}

export const paymentManager = new PaymentGatewayManager();
