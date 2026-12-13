"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";

export type SaleState = { error?: string; ok?: boolean };

// Thrown inside a transaction to roll it back while carrying a message that
// is safe to show the user (as opposed to an unexpected/internal error).
class SaleError extends Error {}

function n(v: FormDataEntryValue | null, fallback = 0) {
  const x = parseFloat(String(v ?? ""));
  return Number.isFinite(x) ? x : fallback;
}

export async function recordSale(_prev: SaleState, formData: FormData): Promise<SaleState> {
  const user = await requireUser();
  const productionId = String(formData.get("productionId") || "");
  const quantity     = Math.max(1, Math.trunc(n(formData.get("quantity"))));
  const unitPrice    = n(formData.get("unitPrice"));

  if (!productionId || !quantity) return { error: "Pick a production run and a quantity." };

  try {
    await prisma.$transaction(async (tx) => {
      const run = await tx.productionRun.findFirst({
        where: { id: productionId, userId: user.id },
        include: { sales: true },
      });
      if (!run) throw new SaleError("That production run no longer exists.");
      const sold = run.sales.reduce((s, x) => s + x.quantity, 0);
      const avail = run.quantity - sold;
      if (quantity > avail) throw new SaleError(`Only ${avail} available in this run.`);

      await tx.sale.create({
        data: {
          userId: user.id,
          productionId: run.id,
          quantity,
          unitPrice,
          cogsPerUnit: run.cogsPerUnit,
        },
      });
    });
  } catch (e) {
    if (e instanceof SaleError) return { error: e.message };
    console.error("recordSale failed", e);
    return { error: "We couldn't record the sale. Please try again." };
  }

  revalidatePath("/sales");
  revalidatePath("/produce");
  revalidatePath("/");
  return { ok: true };
}

export async function recordItemSale(_prev: SaleState, formData: FormData): Promise<SaleState> {
  const user = await requireUser();
  const itemId    = String(formData.get("itemId") || "");
  const quantity  = Math.max(1, Math.trunc(n(formData.get("quantity"))));
  const unitPrice = n(formData.get("unitPrice"));

  if (!itemId || !quantity) return { error: "Pick an item and a quantity." };

  try {
    await prisma.$transaction(async (tx) => {
      const item = await tx.item.findFirst({
        where: { id: itemId, userId: user.id },
      });
      if (!item) throw new SaleError("That item no longer exists.");
      if (quantity > item.stock) throw new SaleError(`Only ${item.stock} in stock for ${item.name}.`);

      // Deduct the sold units from inventory and freeze the item's current
      // unit cost as the sale's COGS, mirroring how production snapshots COGS.
      await tx.item.update({
        where: { id: item.id },
        data: { stock: { decrement: quantity } },
      });

      await tx.sale.create({
        data: {
          userId: user.id,
          itemId: item.id,
          quantity,
          unitPrice,
          cogsPerUnit: item.unitCost,
        },
      });
    });
  } catch (e) {
    if (e instanceof SaleError) return { error: e.message };
    console.error("recordItemSale failed", e);
    return { error: "We couldn't record the sale. Please try again." };
  }

  revalidatePath("/sales");
  revalidatePath("/inventory");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteSale(formData: FormData) {
  const user = await requireUser();
  const saleId = String(formData.get("saleId") || "");
  if (!saleId) return;

  await prisma.$transaction(async (tx) => {
    const sale = await tx.sale.findFirst({ where: { id: saleId, userId: user.id } });
    if (!sale) return;

    // Inventory sales deducted item stock when recorded, so restore it.
    // Production sales didn't touch item stock (stock was consumed at
    // production time); deleting the sale just frees the run's availability.
    if (sale.itemId) {
      await tx.item.update({
        where: { id: sale.itemId },
        data: { stock: { increment: sale.quantity } },
      });
    }

    await tx.sale.delete({ where: { id: sale.id } });
  });

  revalidatePath("/sales");
  revalidatePath("/inventory");
  revalidatePath("/produce");
  revalidatePath("/");
}
