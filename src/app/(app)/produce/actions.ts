"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { UserError, posInt } from "@/lib/form";

export type ProduceState = { error?: string; ok?: boolean };

export async function runProduction(_prev: ProduceState, formData: FormData): Promise<ProduceState> {
  const user = await requireUser();

  try {
    const recipeId = String(formData.get("recipeId") || "");
    if (!recipeId) throw new UserError("Pick a recipe.");
    const quantity = posInt(formData.get("quantity"), "Quantity");

    await prisma.$transaction(async (tx) => {
      const r = await tx.recipe.findFirst({
        where: { id: recipeId, userId: user.id },
        include: { items: { include: { item: { include: { category: true } } } } },
      });
      if (!r) throw new UserError("Recipe not found.");
      if (r.items.length === 0) throw new UserError("Recipe has no items.");

      const cogs = r.items.reduce((s, ri) => s + ri.qty * ri.item.unitCost, 0);

      for (const ri of r.items) {
        const need = ri.qty * quantity;
        // Atomic check-and-decrement: no row matches if stock is short,
        // even when another request changed it a moment ago.
        const { count } = await tx.item.updateMany({
          where: { id: ri.itemId, userId: user.id, stock: { gte: need } },
          data: { stock: { decrement: need } },
        });
        if (count === 0) {
          throw new UserError(`Not enough ${ri.item.name} (need ${need} ${ri.item.category.unit}).`);
        }
      }

      await tx.productionRun.create({
        data: { userId: user.id, recipeId: r.id, quantity, cogsPerUnit: cogs },
      });
    });
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    console.error("runProduction failed", e);
    return { error: "We couldn't record the production run. Please try again." };
  }

  revalidatePath("/produce");
  revalidatePath("/sales");
  revalidatePath("/inventory");
  revalidatePath("/");
  return { ok: true };
}
