import { z } from "zod";

import {
  getFields,
  getPricingById
} from "../services/master.service";

import {
  validateFormula
} from "../services/formula.service";

const requiredFields = [
  "destinationCountryId",
  "loadingPortId",
  "dischargePortId",
  "bankId",
  "itemId",
  "quantity",
  "unitRateUSD",
  "lineAmountUSD",
  "totalUSD"
];

const requiredColumns = [
  "itemId",
  "quantity",
  "unitRateUSD",
  "lineAmountUSD"
];

export const templateSchema = z.object({
  name: z.string().trim().min(1).max(150),

  fields: z.record(
    z.string(),
    z.string().trim().min(1).max(200)
  ),

  layout: z.object({
    bankPosition: z.enum([
      "above",
      "below"
    ]),

    columns: z.array(
      z.string()
    ).min(1).max(20)
  }).strict(),

  pricingId: z.enum([
    "standard",
    "discount"
  ]),

  discountPct: z.number()
    .finite()
    .min(0)
    .max(100),

  quantityFormula: z.string()
    .min(1)
    .max(500)
    .nullable()

}).strict().superRefine((data, ctx) => {
  const definitions = getFields();

  const knownFields = new Set(
    definitions.map(
      (field) => field.fieldKey
    )
  );

  const lineFields = new Set(
    definitions
      .filter(
        (field) => field.scope === "Line"
      )
      .map(
        (field) => field.fieldKey
      )
  );

  function addError(
    path: string[],
    message: string
  ) {
    ctx.addIssue({
      code: "custom",
      path,
      message
    });
  }

  // Reject unknown field identifiers
  for (const key of Object.keys(data.fields)) {
    if (!knownFields.has(key)) {
      addError(
        ["fields", key],
        `Unknown field key: ${key}`
      );
    }
  }

  // Ensure mandatory fields are mapped
  for (const key of requiredFields) {
    if (!Object.hasOwn(data.fields, key)) {
      addError(
        ["fields", key],
        `Required field is missing: ${key}`
      );
    }
  }

  // Validate item column order
  const columns = data.layout.columns;

  if (
    new Set(columns).size !== columns.length
  ) {
    addError(
      ["layout", "columns"],
      "Duplicate columns are not allowed"
    );
  }

  for (const column of columns) {
    if (!lineFields.has(column)) {
      addError(
        ["layout", "columns"],
        `Invalid line column: ${column}`
      );
    }

    if (!Object.hasOwn(data.fields, column)) {
      addError(
        ["layout", "columns"],
        `Missing label for column: ${column}`
      );
    }
  }

  for (const column of requiredColumns) {
    if (!columns.includes(column)) {
      addError(
        ["layout", "columns"],
        `Required column missing: ${column}`
      );
    }
  }

  // Validate pricing
  if (!getPricingById(data.pricingId)) {
    addError(
      ["pricingId"],
      "Unknown pricing type"
    );
  }

  if (
    data.pricingId === "standard" &&
    data.discountPct !== 0
  ) {
    addError(
      ["discountPct"],
      "Standard pricing requires zero discount"
    );
  }

  // Validate quantity mode
  if (data.quantityFormula !== null) {
    for (const key of [
      "cartons",
      "kgPerCarton"
    ]) {
      if (!Object.hasOwn(data.fields, key)) {
        addError(
          ["fields", key],
          `Weight pricing requires ${key}`
        );
      }

      if (!columns.includes(key)) {
        addError(
          ["layout", "columns"],
          `Weight pricing requires column ${key}`
        );
      }
    }

    try {
      validateFormula(
        data.quantityFormula
      );
    } catch (error) {
      addError(
        ["quantityFormula"],
        error instanceof Error
          ? error.message
          : "Invalid quantity formula"
      );
    }
  } else {
    if (
      columns.includes("cartons") ||
      columns.includes("kgPerCarton")
    ) {
      addError(
        ["layout", "columns"],
        "Unit pricing cannot contain carton columns"
      );
    }
  }
});