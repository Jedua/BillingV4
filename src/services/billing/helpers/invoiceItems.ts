import { InvoiceItem } from "../../../models/invoice_item.model";

interface InvoiceItemInput {
  IdInvoice: number;
  Description: string;
  Quantity: number;
  UnitPrice: number;
  Amount: number;
  UnitCode: string;
  UnitName?: string;
  ProductKey?: string;
  Discount?: number;
  Taxes?: any;
}

export async function createInvoiceItems(items: InvoiceItemInput[]) {
  if (!items.length) return;
  await InvoiceItem.bulkCreate(
    items.map(item => ({
      ...item,
      Taxes: item.Taxes ? JSON.stringify(item.Taxes) : null,
      UnitName: item.UnitName ?? null,
      ProductKey: item.ProductKey ?? null,
      Discount: item.Discount ?? null,
    }))
  );
}
