export interface InvoiceLineInput {
  itemId: string;
  quantity?: number;
  cartons?: number;
  kgPerCarton?: number;
}

export interface ManualPriceOverride {
  unitRateUSD?: number;
  lineAmountUSD?: number;
}

export interface InvoicePreviewInput {
  templateId: string;
  destinationCountryId: string;
  loadingPortId: string;
  dischargePortId: string;
  bankId: string;
  lines: InvoiceLineInput[];
  overrides?: ManualPriceOverride[];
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

// Editable invoice row
export interface EditableInvoiceLine {
  rowId: string;
  itemId: string;
  quantity: string;
  cartons: string;
  kgPerCarton: string;

  manualUnitRateUSD: string;
  manualLineAmountUSD: string;
}

// Editable invoice header
export interface InvoiceHeaderInput {
  destinationCountryId: string;
  loadingPortId: string;
  dischargePortId: string;
  bankId: string;
}

export interface DropdownOption {
  id: string;
  label: string;
}

export interface InvoiceMasterOptions {
  countries: DropdownOption[];
  ports: DropdownOption[];
  banks: DropdownOption[];
  items: ItemDropdownOption[];
} 

export interface ItemDropdownOption
  extends DropdownOption {
  pricingUnit: "unit" | "MT";
}