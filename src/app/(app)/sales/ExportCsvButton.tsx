"use client";

import { IconDownload } from "@/components/icons";

export type CsvRow = {
  date: string;
  product: string;
  source: string;
  quantity: number;
  unitPrice: number;
  revenue: number;
  cogs: number;
  profit: number;
};

function cell(v: string | number) {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function ExportCsvButton({ rows }: { rows: CsvRow[] }) {
  function download() {
    const head = ["Date", "Product", "Source", "Quantity", "Unit price", "Revenue", "COGS", "Profit"];
    const lines = rows.map((r) =>
      [r.date, r.product, r.source, r.quantity, r.unitPrice.toFixed(2), r.revenue.toFixed(2), r.cogs.toFixed(2), r.profit.toFixed(2)]
        .map(cell)
        .join(","),
    );
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button type="button" onClick={download} disabled={rows.length === 0} className="btn-secondary h-10 px-3.5 text-[13px] font-medium">
      <IconDownload size={16} /> Export CSV
    </button>
  );
}
