"use client";

import { deleteSale } from "./actions";
import { IconTrash } from "@/components/icons";

export default function DeleteSaleButton({ saleId }: { saleId: string }) {
  return (
    <form
      action={deleteSale}
      onSubmit={(e) => {
        if (!confirm("Delete this sale? Inventory stock will be restored. This can't be undone.")) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="saleId" value={saleId} />
      <button type="submit" title="Delete sale" aria-label="Delete sale" className="icon-btn hover:bg-red-50 hover:text-loss">
        <IconTrash size={17} />
      </button>
    </form>
  );
}
