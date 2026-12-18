"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { UserError, posInt, nonNeg } from "@/lib/form";

export type SaleState = { error?: string; ok?: boolean };

export async function recordSale(_prev: SaleState, formData: FormData): Promise<SaleState> {
  const user = await requireUser();

  try {
    const productionId = String(formData.get("productionId") || "");
    if (!productionId) throw new UserError("Pick a production run.");
    const quantity  = posInt(formData.get("quantity"), "Quantity");
    const unitPrice = nonNeg(formData.get("unitPrice"), "Unit price");

    await prisma.$transaction(async (tx) => {
      // Lock the run so concurrent sales against it queue up instead of
      // both reading the same "already sold" total.
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "ProductionRun"
        WHERE id = ${productionId} AND "userId" = ${user.id}
        FOR UPDATE`;
      if (locked.length === 0) throw new UserError("That production run no longer exists.");

      const run = await tx.productionRun.findUniqueOrThrow({ where: { id: productionId } });
      const agg = await tx.sale.aggregate({ where: { productionId }, _sum: { quantity: true } });
      const avail = run.quantity - (agg._sum.quantity ?? 0);
      if (quantity > avail) throw new UserError(`Only ${avail} available in this run.`);

      await tx.sale.create({
        data: { userId: user.id, productionId, quantity, unitPrice, cogsPerUnit: run.cogsPerUnit },
      });
    });
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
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

  try {
    const itemId = String(formData.get("itemId") || "");
    if (!itemId) throw new UserError("Pick an item.");
    const quantity  = posInt(formData.get("quantity"), "Quantity");
    const unitPrice = nonNeg(formData.get("unitPrice"), "Unit price");

    await prisma.$transaction(async (tx) => {
      const item = await tx.item.findFirst({ where: { id: itemId, userId: user.id } });
      if (!item) throw new UserError("That item no longer exists.");

      // Atomic check-and-decrement, safe against concurrent sales.
      const { count } = await tx.item.updateMany({
        where: { id: item.id, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });
      if (count === 0) throw new UserError(`Not enough ${item.name} in stock.`);

      // Freeze the item's current unit cost as the sale's COGS.
      await tx.sale.create({
        data: { userId: user.id, itemId: item.id, quantity, unitPrice, cogsPerUnit: item.unitCost },
      });
    });
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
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
