export interface InvoiceLineInput {
  itemId: string;
  quantity?: number;
  cartons?: number;
  kgPerCarton?: number;
}

export interface InvoicePreviewInput {
  templateId: string;
  destinationCountryId: string;
  loadingPortId: string;
  dischargePortId: string;
  bankId: string;
  lines: InvoiceLineInput[];
}

export interface InvoiceLineResult {
  quantity: number;
  unitRateUSD: number;
  lineAmountUSD: number;
}

export interface InvoicePreviewResult {
  lines: InvoiceLineResult[];
  subtotalUSD: number;
  discountPct: number;
  discountUSD: number;
  totalUSD: number;
}