export interface PdfTextBlock {
  id: string;
  text: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  confidence?: number;
}

export interface ExtractedPdf {
  fileName: string;
  pageCount: number;
  blocks: PdfTextBlock[];
  extractionMethod?: "digital" | "ocr";
}

export interface MasterAlias {
  label: string;
  fieldKey: string | null;
  action: "bind" | "review";
}

export interface MasterField {
  fieldKey: string;
  scope: string;
  control: string;
  sourceTable: string | null;
  behaviour: string;
}

export interface RecognisedLabel
  extends PdfTextBlock {

  fieldKey: string | null;

  status:
    | "matched"
    | "review"
    | "manual";
}

export interface RecognisedTemplateDraft {
  name: string;

  fields: Record<string, string>;

  layout: {
    bankPosition: "above" | "below";
    columns: string[];
  };

  pricingId: "standard" | "discount";

  discountPct: number;

  quantityFormula: string | null;
}