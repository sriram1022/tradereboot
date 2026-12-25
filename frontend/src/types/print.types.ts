import type {
  PublishedTemplate
} from "./template.types";

export interface PrintableInvoiceLine {
  itemId: string;
  itemName: string;
  cartons?: number;
  kgPerCarton?: number;
  quantity: number;
  unitRateUSD: number;
  lineAmountUSD: number;
}

export interface PrintableBank {
  name: string;
  accountNumber?: string;
  address?: string;
  swiftCode?: string;
  beneficiary?: string;
}

export interface PrintableInvoice {
  template: PublishedTemplate;

  destinationCountry: string;
  loadingPort: string;
  dischargePort: string;

  bank: PrintableBank;

  lines: PrintableInvoiceLine[];

  subtotalUSD: number;
  discountPct: number;
  discountUSD: number;
  totalUSD: number;
}

export interface InvoicePrintPreviewProps {
  invoice: PrintableInvoice;
  onBack: () => void;
}