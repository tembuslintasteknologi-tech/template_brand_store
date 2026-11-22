/**
 * Shared order creation (BR-010).
 *
 * `POST /api/v1/orders` and `POST /api/v1/checkout` must not drift apart: both validate the
 * branch stock, freeze the branch snapshot, write the same columns, and return the same
 * shipment plan. The only difference is that checkout first picks a shipping option and hands
 * the winning price and mode in here.
 *
 * Errors are `OrderSourceError` so both routes can map them to their real status instead of
 * turning a sold-out branch into a 500.
 */

import { db } from '../../db/index.js';
import { orderItems, orders, products, productVariants } from '../../db/schema.js';
import { eq, and } from 'drizzle-orm';
import { notifyOrderEvent } from '../notifications/orderNotifications.js';
import { getCustomerGroupSlugs, listActivePricingRules } from '../pricing/pricingRepository.js';
import { resolveLinePrice, type PricingRule } from '../pricing/pricingEngine.js';
import {
  OrderSourceError,
  assertBranchCanFulfill,
  assertFulfillmentMode,
  distinctBranchIds,
  getBranchSnapshot,
  planBranchShipments,
  resolveFulfillmentSource,
  type BranchShipmentPlan,
  type FulfillmentMode,
  type FulfillmentSource,
} from '../branch/orderSourceService.js';
import { applySubsidyMarkups } from '../subsidy/subsidyEngine.js';
import { recordSubsidyEvent, resolveActiveSubsidyPlan } from '../subsidy/subsidyRepository.js';

export interface CreateOrderItemInput {
  productId: string;
  variantId?: string | null;
  quantity: number;
  branchId?: string | null;
  fulfillmentMode?: string | null;
}

export interface CreateOrderShippingInput {
  mode: FulfillmentMode;
  provider: string;
  service: string;
  name?: string;
  cost: number;
}

export interface CreateOrderInput {
  customerId: string;
  items: CreateOrderItemInput[];
  shippingAddress: Record<string, unknown>;
  /** Filled by checkout from the option the customer picked. Zero for a plain order. */
  shippingAmount?: number;
  discountAmount?: number;
  /** Recorded on the order so support can see which courier was chosen. */
  shipping?: CreateOrderShippingInput | null;
  /**
   * OD-A is still open. Checkout only supports one branch per order, so it sets this to true.
   * `POST /api/v1/orders` leaves it off to keep accepting the legacy mixed cart.
   */
  enforceSingleBranch?: boolean;
}

export interface CreatedOrderItem {
  productId: string;
  variantId: string | null;
  sourceBranchId: string | null;
  fulfillmentMode: string | null;
  quantity: number;
  unitPrice: string;
  totalPrice: string;
  productSnapshot: Record<string, unknown>;
}

export interface CreatedOrderResult {
  orderId: string;
  orderNumber: string;
  status: string;
  itemsTotal: number;
  shippingAmount: number;
  discountAmount: number;
  totalAmount: number;
  fulfillmentSource: FulfillmentSource;
  shipments: BranchShipmentPlan[];
  items: CreatedOrderItem[];
  /** PRC-005: present only when a free-shipping plan actually applied to this order. */
  subsidy: OrderSubsidyResult | null;
}

export interface OrderSubsidyResult {
  planId: string;
  planName: string;
  mode: string;
  targetProductId: string;
  shippingAbsorbed: number;
  markupCollected: number;
  netAmount: number;
  markups: Array<{ productId: string; markupPercent: number }>;
}

function money(value: number): string {
  return (Math.round(value * 100) / 100).toFixed(2);
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Creates one order plus its lines, in the order the caller sent them, after checking that
 * every line can actually be fulfilled. Nothing is written when a check fails, so a partial
 * order is impossible.
 */
export async function createOrderWithItems(input: CreateOrderInput): Promise<CreatedOrderResult> {
  if (!input.items || input.items.length === 0) {
    throw new OrderSourceError('ORDER_ITEMS_REQUIRED', 'Order minimal berisi satu item');
  }

  if (input.enforceSingleBranch && distinctBranchIds(input.items).length > 1) {
    throw new OrderSourceError(
      'MULTI_BRANCH_CHECKOUT_UNSUPPORTED',
      'Satu checkout hanya boleh berisi produk dari satu cabang. Pisahkan jadi dua order.'
    );
  }

  // The selected shipping mode wins over a per-item mode, because one checkout equals one
  // shipment group while OD-A is open.
  const modeOverride = input.shipping?.mode ?? null;

  // Rules and groups are read once per order. A failure here must never block a sale, so the
  // order falls back to catalog prices instead of returning a 500 from the pricing module.
  let pricingRules: PricingRule[] = [];
  let customerGroups: string[] = [];
  try {
    pricingRules = await listActivePricingRules();
    customerGroups = await getCustomerGroupSlugs(input.customerId);
  } catch (err: any) {
    console.warn('[order-create] pricing unavailable, using catalog prices:', err?.message);
  }

  let itemsTotal = 0;
  const drafts: CreatedOrderItem[] = [];

  for (const item of input.items) {
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.id, item.productId as any))
      .limit(1);

    if (!product) {
      throw new OrderSourceError('PRODUCT_NOT_FOUND', `Produk tidak ditemukan: ${item.productId}`, 400);
    }

    let sourceBranchId: string | null = null;
    let fulfillmentMode: string | null = null;
    let branchSnapshot: Awaited<ReturnType<typeof getBranchSnapshot>> = null;

    if (item.branchId) {
      // BR-009: a branched line is checked against the branch, which is the source of truth.
      fulfillmentMode = assertFulfillmentMode(modeOverride ?? item.fulfillmentMode);
      await assertBranchCanFulfill({
        branchId: item.branchId,
        productId: product.id,
        quantity: item.quantity,
      });
      sourceBranchId = item.branchId;
      branchSnapshot = await getBranchSnapshot(item.branchId);
    } else if (product.stock < item.quantity) {
      // Legacy pusat pool, only for clients that do not send a branch yet.
      throw new OrderSourceError(
        'INSUFFICIENT_STOCK',
        `Stok tidak cukup untuk produk: ${product.title}`,
        400
      );
    }

    let basePrice = parseFloat(product.basePrice);

    // PRC-002: a variant price wins over the product base price. A variant that does not belong
    // to this product is rejected instead of quietly charging the wrong SKU.
    if (item.variantId) {
      const [variant] = await db
        .select()
        .from(productVariants)
        .where(and(eq(productVariants.id, item.variantId as any), eq(productVariants.productId, product.id)))
        .limit(1);

      if (!variant) {
        throw new OrderSourceError(
          'PRODUCT_VARIANT_NOT_FOUND',
          `Varian tidak ditemukan untuk produk ${product.title}: ${item.variantId}`,
          400
        );
      }
      basePrice = parseFloat(variant.price);
    }

    // PRC-003 and PRC-004: tiered and group rules are resolved by the pure engine, one winner
    // per line. The applied rule is frozen into the snapshot so support can explain the price.
    const priced = resolveLinePrice(
      basePrice,
      {
        productId: product.id,
        variantId: item.variantId ?? null,
        categoryId: product.categoryId ?? null,
        quantity: item.quantity,
        customerGroups,
      },
      pricingRules
    );

    const unitPrice = priced.unitPrice;
    const lineTotal = priced.lineTotal;
    itemsTotal += lineTotal;

    drafts.push({
      productId: product.id,
      variantId: item.variantId ?? null,
      sourceBranchId,
      fulfillmentMode,
      quantity: item.quantity,
      unitPrice: money(unitPrice),
      totalPrice: money(lineTotal),
      productSnapshot: {
        title: product.title,
        sku: product.sku,
        pricing: {
          basePrice: priced.basePrice,
          unitPrice: priced.unitPrice,
          discountTotal: priced.discountTotal,
          appliedRule: priced.appliedRule,
        },
        ...(branchSnapshot ? { branch: branchSnapshot } : {}),
      },
    });
  }

  // PRC-005: a branch may give free shipping on one product and cover that shipping from
  // markups. It only applies to a single-branch order: with two branches one shipping number
  // cannot be split honestly, so the order keeps normal shipping instead of guessing.
  let subsidy: OrderSubsidyResult | null = null;
  let markupCollected = 0;
  const quotedShipping = roundMoney(Math.max(0, Number(input.shippingAmount ?? 0)));
  const cartBranchIds = Array.from(
    new Set(drafts.map((draft) => draft.sourceBranchId).filter((id): id is string => Boolean(id)))
  );

  let pendingSubsidy: {
    plan: NonNullable<Awaited<ReturnType<typeof resolveActiveSubsidyPlan>>>;
    application: ReturnType<typeof applySubsidyMarkups>;
  } | null = null;

  if (cartBranchIds.length === 1) {
    try {
      const plan = await resolveActiveSubsidyPlan(
        cartBranchIds[0],
        Array.from(new Set(drafts.map((draft) => draft.productId)))
      );
      if (plan) {
        // The accepted snapshot is applied as is. No percentage is recalculated here, so the
        // customer pays exactly what the seller approved.
        const application = applySubsidyMarkups(
          drafts.map((draft) => ({
            productId: draft.productId,
            unitPrice: parseFloat(draft.unitPrice),
            quantity: draft.quantity,
          })),
          plan.appliedMarkups
        );
        pendingSubsidy = { plan, application };
      }
    } catch (err: any) {
      // A subsidy problem must never block a sale.
      console.warn('[order-create] subsidy unavailable, charging normal shipping:', err?.message);
    }
  }

  if (pendingSubsidy?.plan) {
    const { plan, application } = pendingSubsidy;
    markupCollected = application.markupCollected;
    application.lines.forEach((line, index) => {
      const draft = drafts[index];
      draft.unitPrice = money(line.unitPrice);
      draft.totalPrice = money(line.unitPrice * line.quantity);
      if (line.markupPercent > 0) {
        draft.productSnapshot = {
          ...draft.productSnapshot,
          subsidy: {
            planId: plan.id,
            planName: plan.name,
            mode: plan.mode,
            markupPercent: line.markupPercent,
            markupAmountPerUnit: line.markupAmountPerUnit,
          },
        };
      }
    });
    subsidy = {
      planId: plan.id,
      planName: plan.name,
      mode: plan.mode,
      targetProductId: plan.targetProductId,
      shippingAbsorbed: 0,
      markupCollected,
      netAmount: 0,
      markups: plan.appliedMarkups,
    };
  }

  // Markups change line totals, so the item sum is rebuilt from the final lines instead of
  // trusting the pre-markup accumulator.
  itemsTotal = roundMoney(drafts.reduce((sum, draft) => sum + parseFloat(draft.totalPrice), 0));

  const fulfillmentSource = resolveFulfillmentSource(
    drafts.map((draft) => ({ branchId: draft.sourceBranchId }))
  );
  const shipments = planBranchShipments(
    drafts.map((draft) => ({
      branchId: draft.sourceBranchId,
      productId: draft.productId,
      quantity: draft.quantity,
      fulfillmentMode: draft.fulfillmentMode,
    }))
  );

  // When a plan applies, the customer pays zero shipping and the branch absorbs the quoted
  // amount. The ledger records that absorbed amount, not the plan projection.
  const absorbedShipping = subsidy ? quotedShipping : 0;
  const shippingAmount = subsidy ? 0 : quotedShipping;
  if (subsidy) {
    subsidy.shippingAbsorbed = absorbedShipping;
    subsidy.netAmount = roundMoney(markupCollected - absorbedShipping);
  }

  const discountAmount = roundMoney(Math.max(0, Number(input.discountAmount ?? 0)));
  const totalAmount = roundMoney(Math.max(0, itemsTotal + shippingAmount - discountAmount));

  const orderNumber = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const shippingDetails = input.shipping
    ? {
        mode: input.shipping.mode,
        provider: input.shipping.provider,
        service: input.shipping.service,
        name: input.shipping.name ?? null,
        cost: shippingAmount,
        absorbedCost: absorbedShipping,
      }
    : null;

  const [newOrder] = await db
    .insert(orders)
    .values({
      orderNumber,
      customerId: input.customerId,
      fulfillmentSource,
      totalAmount: money(totalAmount),
      shippingAmount: money(shippingAmount),
      discountAmount: money(discountAmount),
      shippingAddress: input.shippingAddress,
      shippingDetails: shippingDetails ?? undefined,
      status: 'pending',
    })
    .returning();

  for (const draft of drafts) {
    await db.insert(orderItems).values({
      orderId: newOrder.id,
      ...draft,
      fulfillmentMode: draft.fulfillmentMode ?? undefined,
    });
  }

  if (subsidy) {
    await recordSubsidyEvent({
      planId: subsidy.planId,
      branchId: cartBranchIds[0] ?? null,
      orderId: newOrder.id,
      targetProductId: subsidy.targetProductId,
      mode: subsidy.mode,
      shippingAbsorbed: absorbedShipping,
      markupCollected,
      markups: subsidy.markups,
    }).catch((err: any) => {
      // The sale is already committed; a ledger hiccup must not turn it into a 500.
      console.warn('[order-create] subsidy ledger write failed:', err?.message);
    });
  }

  notifyOrderEvent(input.customerId, 'created', {
    orderNumber,
    totalAmount: money(totalAmount),
  }).catch(() => {});

  return {
    orderId: newOrder.id,
    orderNumber,
    status: newOrder.status,
    itemsTotal: roundMoney(itemsTotal),
    shippingAmount,
    discountAmount,
    totalAmount,
    fulfillmentSource,
    shipments,
    items: drafts,
    subsidy,
  };
}
