"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";

function n(v: FormDataEntryValue | null, fallback = 0) {
  const x = parseFloat(String(v ?? ""));
  return Number.isFinite(x) ? x : fallback;
}

export async function recordSale(formData: FormData) {
  const user = await requireUser();
  const productionId = String(formData.get("productionId"));
  const quantity     = Math.max(1, Math.trunc(n(formData.get("quantity"))));
  const unitPrice    = n(formData.get("unitPrice"));

  if (!productionId || !quantity) throw new Error("Missing fields.");

  await prisma.$transaction(async (tx) => {
    const run = await tx.productionRun.findFirst({
      where: { id: productionId, userId: user.id },
      include: { sales: true },
    });
    if (!run) throw new Error("Production run not found");
    const sold = run.sales.reduce((s, x) => s + x.quantity, 0);
    const avail = run.quantity - sold;
    if (quantity > avail) throw new Error(`Only ${avail} available in this run.`);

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

  revalidatePath("/sales");
  revalidatePath("/produce");
  revalidatePath("/");
}

export async function recordItemSale(formData: FormData) {
  const user = await requireUser();
  const itemId    = String(formData.get("itemId"));
  const quantity  = Math.max(1, Math.trunc(n(formData.get("quantity"))));
  const unitPrice = n(formData.get("unitPrice"));

  if (!itemId || !quantity) throw new Error("Missing fields.");

  await prisma.$transaction(async (tx) => {
    const item = await tx.item.findFirst({
      where: { id: itemId, userId: user.id },
    });
    if (!item) throw new Error("Item not found");
    if (quantity > item.stock) throw new Error(`Only ${item.stock} in stock for ${item.name}.`);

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

  revalidatePath("/sales");
  revalidatePath("/inventory");
  revalidatePath("/");
}
