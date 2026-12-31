export interface PageMeta {
  nextCursor: string | null;
  hasMore: boolean;
  limit: number;
}

export interface ApiResult<T> {
  data: T;
  page?: PageMeta;
}

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  branchId: string | null;
}

export interface LoginReady {
  token: string;
  refreshToken?: string;
  expiresIn?: number;
  user: SessionUser;
  mustChangePassword?: boolean;
}

export interface LoginChallenge {
  requires2fa: true;
  challengeToken: string;
  expiresIn: number;
}

export type LoginPayload = LoginReady | LoginChallenge;

export interface SiteConfig {
  brand: {
    name: string;
    logoUrl?: string;
    contact?: {
      email?: string;
      phone?: string;
      whatsapp?: string;
    };
  };
  currency?: { code?: string };
  locale?: { code?: string };
  taxPercent?: number;
  paymentExpiryMinutes?: number;
  features?: Record<string, boolean>;
}

export interface Banner {
  id: string;
  title: string;
  imageUrl: string;
  linkUrl: string | null;
  placement: string;
  audience: string;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  categoryId: string | null;
  basePrice: string;
  compareAtPrice: string | null;
  sku: string | null;
  stock: number;
  status: string;
  images: string[] | null;
  attributes?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface BranchAvailability {
  branchId: string;
  code: string | null;
  name: string;
  city: string;
  available: number;
  stockStatus: 'in_stock' | 'low_stock';
  distanceKm: number | null;
  ondemandAvailable: boolean;
  availableModes: string[];
}

export interface BranchAvailabilityResult {
  productId: string;
  productSlug: string;
  branches: BranchAvailability[];
  reason: string | null;
}

export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  imageUrls: string[] | null;
  isVerifiedPurchase: boolean;
  adminReply: string | null;
  adminRepliedAt: string | null;
  createdAt: string;
  authorName: string;
  helpfulCount: number;
}

export interface ReviewSummary {
  count: number;
  average: number;
  distribution: Record<string, number>;
}

export interface ReviewsPayload {
  reviews: Review[];
  summary: ReviewSummary;
}

export interface CartLine {
  id: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  addedAt: string;
  title: string | null;
  slug: string | null;
  variantName: string | null;
  unitPrice: number;
  lineTotal: number;
}

export interface CartView {
  id: string;
  userId: string;
  status: string;
  itemCount: number;
  total: number;
  items: CartLine[];
}

export interface WishlistItem {
  id: string;
  productId: string;
  createdAt: string;
  title: string;
  slug: string;
  basePrice: string;
  compareAtPrice: string | null;
  stock: number;
  status: string;
  images: string[] | null;
}

export interface ShippingOption {
  mode: 'ondemand' | 'aggregator';
  provider: string;
  service: string;
  name: string;
  cost: number;
  estimatedDays: string;
  codSupported?: boolean;
}

export interface ShippingUnavailable {
  mode: string;
  reason: string;
  message: string;
}

export interface ShippingOptionsResult {
  branch: { name: string; city: string; addressLine?: string };
  destination: { addressId: string | null; city: string | null; postalCode: string | null };
  modes: string[];
  reason: string;
  distanceKm: number | null;
  radiusKm: number | null;
  weightGrams: number;
  currency: string;
  options: ShippingOption[];
  unavailable: ShippingUnavailable[];
}

export interface ShippingAddress {
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  province: string;
  postalCode: string;
  latitude?: number;
  longitude?: number;
}

export interface CheckoutPayload {
  items: Array<{
    productId: string;
    variantId?: string;
    quantity: number;
    branchId: string;
  }>;
  branchId: string;
  shippingAddress: ShippingAddress;
  selectedMode: string;
  selectedService: string;
}

export interface CheckoutResult {
  orderId: string;
  orderNumber: string;
  itemsTotal: number;
  shippingAmount: number;
  totalAmount: number;
  status: string;
  fulfillmentSource: string;
  shipping: ShippingOption;
  branch: { name: string; city: string };
  distanceKm: number | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: string;
  fulfillmentSource: string;
  totalAmount: string;
  shippingAmount: string;
  discountAmount: string;
  shippingAddress: ShippingAddress;
  paymentDetails: Record<string, unknown> | null;
  shippingDetails: {
    mode?: string;
    provider?: string;
    service?: string;
    name?: string;
    cost?: number;
    awb?: string;
    trackingNumber?: string;
  } | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentMethod {
  code: string;
  name: string;
  gateway: string;
}

export interface PaymentMethodsPayload {
  gateways: string[];
  defaultGateway: string;
  methods: PaymentMethod[];
}

export interface PaymentCreated {
  transactionId: string;
  gateway: string;
  status: string;
  paymentUrl?: string;
  qrCodeUrl?: string;
  virtualAccountNumber?: string;
  rawResponse?: Record<string, unknown>;
  expiresAt: string;
  expiryMinutes: number;
}

export interface PaymentStatusPayload {
  orderId: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  gateway: string | null;
  paymentMethod: string | null;
  transactionId: string | null;
  updatedAt: string;
}

export interface TrackingPayload {
  awb: string;
  provider: string;
  mode: string;
  service: string | null;
  status: string;
  orderStatus: string | null;
  origin: string | null;
  destination: string | null;
  estimatedDelivery: string | null;
  history: Array<Record<string, unknown>> | null;
}

export type { ApiClient } from '../lib/http';
export type { StoredSession } from '../lib/session';
