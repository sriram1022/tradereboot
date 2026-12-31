import Decimal from "decimal.js";

import {
  getCountryById,
  getPortById,
  getBankById,
  getItemById,
  getItemPricingUnit
} from "./master.service";

import {
  getTemplateById
} from "./template.service";

import {
  calculateFormula
} from "./formula.service";

import {
  invoicePreviewSchema,
  manualInvoicePreviewSchema
} from "../schemas/invoice.schema";

import type {
  InvoicePreviewResult,
  InvoiceLineResult
} from "../types/invoice.types";

// Custom error for invalid invoice inputs
export class InvoiceValidationError
  extends Error {

  constructor(
    public field: string,
    message: string
  ) {
    super(message);
    this.name = "InvoiceValidationError";
  }
}

// Round financial values to cents
export function roundMoney(
  value: Decimal
): Decimal {
  return value.toDecimalPlaces(
    2,
    Decimal.ROUND_HALF_UP
  );
}

// Convert Decimal to a valid JSON number
function toFiniteNumber(
  value: Decimal,
  field: string
): number {
  const result = value.toNumber();

  if (
    !value.isFinite() ||
    !Number.isFinite(result)
  ) {
    throw new InvoiceValidationError(
      field,
      "Calculated value is too large or invalid"
    );
  }

  return result;
}

export interface ManualPriceOverride {
  unitRateUSD?: number;
  lineAmountUSD?: number;
}



// Main invoice calculation function
export function previewInvoice(
  input: unknown,
  overrides: ManualPriceOverride[] = []
): InvoicePreviewResult {

  // STEP 1: Validate request structure
  const data = invoicePreviewSchema.parse(
    input
  );

  // STEP 2: Retrieve published template
  const template = getTemplateById(
    data.templateId
  );

  if (!template) {
    throw new InvoiceValidationError(
      "templateId",
      "Published template not found"
    );
  }

  // STEP 3: Validate master IDs
  const country = getCountryById(
    data.destinationCountryId
  );

  if (!country) {
    throw new InvoiceValidationError(
      "destinationCountryId",
      "Invalid destination country"
    );
  }

  const loadingPort = getPortById(
    data.loadingPortId
  );

  if (!loadingPort) {
    throw new InvoiceValidationError(
      "loadingPortId",
      "Invalid loading port"
    );
  }

  const dischargePort = getPortById(
    data.dischargePortId
  );

  if (!dischargePort) {
    throw new InvoiceValidationError(
      "dischargePortId",
      "Invalid discharge port"
    );
  }

  const bank = getBankById(
    data.bankId
  );

  if (!bank) {
    throw new InvoiceValidationError(
      "bankId",
      "Invalid bank account"
    );
  }

  // STEP 4: Determine quantity mode
  const isWeightBased =
    template.quantityFormula !== null;

  let subtotal = new Decimal(0);

  const calculatedLines:
    InvoiceLineResult[] = [];

  // STEP 5: Process every invoice line
  for (
    let index = 0;
    index < data.lines.length;
    index++
  ) {
    const line = data.lines[index];

    const fieldPrefix = `lines.${index}`;

    // Retrieve authoritative item rate
    const item = getItemById(
      line.itemId
    );

    if (!item) {
      throw new InvoiceValidationError(
        `${fieldPrefix}.itemId`,
        `Unknown item: ${line.itemId}`
      );
    }

    // Official assessment master data:
    // I13 and I14 are priced per MT.
    const isWeightItem =
  getItemPricingUnit(item.id) === "MT";

    if (isWeightBased !== isWeightItem) {
      throw new InvoiceValidationError(
        `${fieldPrefix}.itemId`,
        "Item pricing unit does not match template quantity mode"
      );
    }

    const override = overrides[index];

const rate = new Decimal(
  override?.unitRateUSD ??
  item.unitRateUSD
);

    if (
      !rate.isFinite() ||
      rate.lt(0)
    ) {
      throw new InvoiceValidationError(
        `${fieldPrefix}.itemId`,
        "Invalid master item rate"
      );
    }

    let quantity: Decimal;

    // STEP 6: Calculate quantity
    if (template.quantityFormula !== null) {

      if (
        line.cartons === undefined ||
        line.kgPerCarton === undefined
      ) {
        throw new InvoiceValidationError(
          fieldPrefix,
          "Cartons and kg per carton are required"
        );
      }

      try {
        quantity = calculateFormula(
          template.quantityFormula,
          {
            cartons: line.cartons,
            kgPerCarton: line.kgPerCarton
          }
        );
      } catch (error) {
        throw new InvoiceValidationError(
          `${fieldPrefix}.quantity`,
          error instanceof Error
            ? error.message
            : "Unable to calculate quantity"
        );
      }

    } else {

      if (line.quantity === undefined) {
        throw new InvoiceValidationError(
          `${fieldPrefix}.quantity`,
          "Quantity is required"
        );
      }

      quantity = new Decimal(
        line.quantity
      );
    }

    // Validate calculated quantity
    if (
      !quantity.isFinite() ||
      quantity.lte(0) ||
      quantity.toNumber() <= 0
    ) {
      throw new InvoiceValidationError(
        `${fieldPrefix}.quantity`,
        "Quantity must be positive and finite"
      );
    }

    // STEP 7: Calculate and round line amount
    const lineAmount =
  override?.lineAmountUSD !== undefined
    ? roundMoney(
        new Decimal(override.lineAmountUSD)
      )
    : roundMoney(
        quantity.times(rate)
      );

if (
  !lineAmount.isFinite() ||
  lineAmount.lt(0)
) {
  throw new InvoiceValidationError(
    `${fieldPrefix}.lineAmountUSD`,
    "Amount must be non-negative and finite"
  );
}

    // STEP 8: Add rounded line amount
    subtotal = subtotal.plus(lineAmount);

    calculatedLines.push({
      quantity: toFiniteNumber(
        quantity,
        `${fieldPrefix}.quantity`
      ),

      unitRateUSD: toFiniteNumber(
        rate,
        `${fieldPrefix}.unitRateUSD`
      ),

      lineAmountUSD: toFiniteNumber(
        lineAmount,
        `${fieldPrefix}.lineAmountUSD`
      )
    });
  }

  // STEP 9: Determine discount
  const discountPct =
    template.pricingId === "discount"
      ? template.discountPct
      : 0;

  if (
    !Number.isFinite(discountPct) ||
    discountPct < 0 ||
    discountPct > 100
  ) {
    throw new InvoiceValidationError(
      "discountPct",
      "Discount must be between 0 and 100"
    );
  }

  // STEP 10: Calculate discount once
  const discountAmount = roundMoney(
    subtotal
      .times(discountPct)
      .dividedBy(100)
  );

  // STEP 11: Calculate final total
  const total = subtotal.minus(
    discountAmount
  );

  // STEP 12: Return calculated invoice
  return {
    lines: calculatedLines,

    subtotalUSD: toFiniteNumber(
      subtotal,
      "subtotalUSD"
    ),

    discountPct,

    discountUSD: toFiniteNumber(
      discountAmount,
      "discountUSD"
    ),

    totalUSD: toFiniteNumber(
      total,
      "totalUSD"
    )
  };
}

export function previewManualInvoice(
  input: unknown
): InvoicePreviewResult {

  const data =
    manualInvoicePreviewSchema.parse(input);

  const { overrides, ...invoice } = data;

  return previewInvoice(
    invoice,
    overrides
  );
}