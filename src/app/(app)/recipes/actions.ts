"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { UserError, nonNeg, type FormState } from "@/lib/form";

function qtyValue(v: FormDataEntryValue | null): number {
  const x = parseFloat(String(v ?? ""));
  return Number.isFinite(x) ? x : 0;
}

export async function upsertRecipe(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();

  try {
    const id        = (formData.get("id") as string) || null;
    const name      = String(formData.get("name") || "").trim();
    const salePrice = nonNeg(formData.get("salePrice"), "Sale price", 0);
    const notes     = String(formData.get("notes") || "") || null;

    if (!name) throw new UserError("Give the recipe a name.");

    const items: { itemId: string; qty: number }[] = [];
    for (const [key, value] of formData.entries()) {
      if (!key.startsWith("item_")) continue;
      const v = qtyValue(value as FormDataEntryValue);
      if (v <= 0) continue;
      items.push({ itemId: key.slice(5), qty: v });
    }
    if (items.length === 0) throw new UserError("Add at least one item with a quantity above 0.");

    const ownedCount = await prisma.item.count({
      where: { userId: user.id, id: { in: items.map((x) => x.itemId) } },
    });
    if (ownedCount !== items.length) throw new UserError("One of the chosen items no longer exists.");

    await prisma.$transaction(async (tx) => {
      let recipeId = id;
      if (recipeId) {
        const existing = await tx.recipe.findFirst({ where: { id: recipeId, userId: user.id } });
        if (!existing) throw new UserError("Recipe not found.");
        await tx.recipe.update({ where: { id: existing.id }, data: { name, salePrice, notes } });
        await tx.recipeItem.deleteMany({ where: { recipeId: existing.id } });
        recipeId = existing.id;
      } else {
        const created = await tx.recipe.create({ data: { userId: user.id, name, salePrice, notes } });
        recipeId = created.id;
      }
      await tx.recipeItem.createMany({ data: items.map((x) => ({ ...x, recipeId: recipeId! })) });
    });
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    console.error("upsertRecipe failed", e);
    return { error: "We couldn't save the recipe. Please try again." };
  }

  revalidatePath("/recipes");
  redirect("/recipes");
}

export async function deleteRecipe(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();

  try {
    const id = String(formData.get("id") || "");
    const recipe = await prisma.recipe.findFirst({ where: { id, userId: user.id } });
    if (!recipe) throw new UserError("Recipe not found.");
    const used = await prisma.productionRun.count({ where: { recipeId: recipe.id } });
    if (used > 0) throw new UserError("This recipe has production runs, so it can't be deleted.");
    await prisma.recipe.delete({ where: { id: recipe.id } });
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    console.error("deleteRecipe failed", e);
    return { error: "We couldn't delete the recipe. Please try again." };
  }

  revalidatePath("/recipes");
  return { ok: true };
}
