import type { BranchAvailability, BranchAvailabilityResult, CartLine } from '../../types/api';

export interface RequiredProduct {
  productId: string;
  slug: string;
  quantity: number;
}

/** Gabungkan baris cart dengan produk yang sama supaya kebutuhan stok dihitung sekali. */
export function requiredProducts(lines: CartLine[]): RequiredProduct[] {
  const map = new Map<string, RequiredProduct>();
  for (const line of lines) {
    if (!line.slug) continue;
    const existing = map.get(line.productId);
    if (existing) {
      existing.quantity += line.quantity;
    } else {
      map.set(line.productId, {
        productId: line.productId,
        slug: line.slug,
        quantity: line.quantity,
      });
    }
  }
  return [...map.values()];
}

/**
 * Cari cabang yang bisa mengirim semua produk di keranjang. Satu checkout hanya melayani satu
 * cabang, jadi irisan ini yang menentukan pilihan cabang yang sah di halaman checkout.
 */
export function commonBranches(
  products: RequiredProduct[],
  results: BranchAvailabilityResult[]
): BranchAvailability[] {
  if (products.length === 0) return [];
  const bySlug = new Map(results.map((result) => [result.productSlug, result]));

  let candidates: BranchAvailability[] | null = null;
  for (const product of products) {
    const result = bySlug.get(product.slug);
    if (!result) return [];
    const eligible = result.branches.filter((branch) => branch.available >= product.quantity);
    if (eligible.length === 0) return [];

    if (candidates === null) {
      candidates = eligible;
    } else {
      const allowed = new Set(eligible.map((branch) => branch.branchId));
      candidates = candidates.filter((branch) => allowed.has(branch.branchId));
    }
  }

  return (candidates ?? []).sort((a, b) => a.name.localeCompare(b.name));
}
