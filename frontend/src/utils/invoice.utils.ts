import type {
  EditableInvoiceLine,
  InvoiceHeaderInput,
  InvoicePreviewInput
} from "../types/invoice.types";

import type {
  PublishedTemplate
} from "../types/template.types";

export function createInvoiceLine():
  EditableInvoiceLine {

  return {
    rowId: crypto.randomUUID(),
    itemId: "",
    quantity: "1",
    cartons: "",
    kgPerCarton: "",
    manualUnitRateUSD: "",
    manualLineAmountUSD: ""
  };
}

export function createInvoiceHeader():
  InvoiceHeaderInput {

  return {
    destinationCountryId: "",
    loadingPortId: "",
    dischargePortId: "",
    bankId: ""
  };
}

export function formatUSD(
  value: number
): string {

  return new Intl.NumberFormat(
    "en-US",
    {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }
  ).format(value);
}

export function getFieldLabel(
  template: PublishedTemplate,
  key: string,
  fallback: string
): string {

  const fields = template.fields as
    Record<string, string>;

  return fields[key] ?? fallback;
}

export function isWeightBased(
  template: PublishedTemplate
): boolean {

  return template.quantityFormula !== null;
}

function positiveNumber(
  value: string
): boolean {

  return value.trim() !== "" &&
    Number.isFinite(Number(value)) &&
    Number(value) > 0;
}

function positiveInteger(
  value: string
): boolean {

  return positiveNumber(value) &&
    Number.isSafeInteger(Number(value));
}

export function buildPreviewRequest(
  template: PublishedTemplate,
  header: InvoiceHeaderInput,
  lines: EditableInvoiceLine[],
  manualMode: boolean = false
): InvoicePreviewInput | null {

  if (
    !header.destinationCountryId ||
    !header.loadingPortId ||
    !header.dischargePortId ||
    !header.bankId
  ) {
    return null;
  }

  if (lines.length === 0) {
    return null;
  }

  const weightBased =
    isWeightBased(template);

  for (const line of lines) {

    if (!line.itemId) {
      return null;
    }

    if (weightBased) {

      if (
        !positiveInteger(line.cartons) ||
        !positiveNumber(line.kgPerCarton)
      ) {
        return null;
      }

    } else {

      if (!positiveInteger(line.quantity)) {
        return null;
      }
    }

    if (manualMode) {

      const manualValues = [
        line.manualUnitRateUSD,
        line.manualLineAmountUSD
      ];

      for (const value of manualValues) {

        if (
          value.trim() !== "" &&
          (
            !Number.isFinite(Number(value)) ||
            Number(value) < 0
          )
        ) {
          return null;
        }
      }
    }
  }

  const request: InvoicePreviewInput = {

    templateId: template.id,

    ...header,

    lines: lines.map((line) => {

      if (weightBased) {

        return {
          itemId: line.itemId,
          cartons: Number(line.cartons),
          kgPerCarton: Number(
            line.kgPerCarton
          )
        };
      }

      return {
        itemId: line.itemId,
        quantity: Number(line.quantity)
      };
    })
  };

  if (manualMode) {

    request.overrides = lines.map((line) => ({

      ...(line.manualUnitRateUSD.trim() !== ""
        ? {
            unitRateUSD: Number(
              line.manualUnitRateUSD
            )
          }
        : {}),

      ...(line.manualLineAmountUSD.trim() !== ""
        ? {
            lineAmountUSD: Number(
              line.manualLineAmountUSD
            )
          }
        : {})
    }));
  }

  return request;
}