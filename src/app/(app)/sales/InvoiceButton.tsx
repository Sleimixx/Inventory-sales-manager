"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { IconInvoice } from "@/components/icons";

interface SaleData {
  id: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  cogsPerUnit: number;
  soldAt: string;
}

export default function InvoiceButton({ sale, shopName }: { sale: SaleData; shopName: string }) {
  function generate() {
    const doc = new jsPDF();
    const revenue = sale.quantity * sale.unitPrice;
    const date = new Date(sale.soldAt);

    doc.setFontSize(20);
    doc.text(shopName, 14, 22);

    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text("INVOICE", 14, 30);
    doc.text(`#${sale.id.slice(0, 8).toUpperCase()}`, 14, 35);
    doc.text(`Date: ${date.toLocaleDateString()}`, 14, 42);

    doc.setDrawColor(200);
    doc.line(14, 46, 196, 46);

    autoTable(doc, {
      startY: 52,
      head: [["Item", "Qty", "Unit Price", "Total"]],
      body: [[sale.productName, String(sale.quantity), `$${sale.unitPrice.toFixed(2)}`, `$${revenue.toFixed(2)}`]],
      theme: "grid",
      headStyles: { fillColor: [30, 30, 30] },
      styles: { fontSize: 10 },
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const finalY = ((doc as any).lastAutoTable?.finalY as number) ?? 80;

    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text(`Total: $${revenue.toFixed(2)}`, 196, finalY + 14, { align: "right" });

    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text("Thank you for your purchase!", 14, finalY + 30);

    doc.save(`invoice-${sale.id.slice(0, 8)}.pdf`);
  }

  return (
    <button type="button" onClick={generate} title="Download invoice" aria-label="Download invoice" className="icon-btn">
      <IconInvoice size={17} />
    </button>
  );
}
