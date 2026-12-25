export type PricingId =
  "standard" | "discount";

export type BankPosition =
  "above" | "below";

export interface TemplateLayout {
  bankPosition: BankPosition;
  columns: string[];
}

export interface TemplateInput {
  name: string;
  fields: Record<string, string>;
  layout: TemplateLayout;
  pricingId: PricingId;
  discountPct: number;
  quantityFormula: string | null;
}

export interface PublishedTemplate
  extends TemplateInput {
  id: string;
}

export interface ValidationError {
  field: string;
  message: string;
}