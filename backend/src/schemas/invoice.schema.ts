import { z } from "zod";

const positiveWholeNumber = z.number()
  .finite()
  .int()
  .positive()
  .max(Number.MAX_SAFE_INTEGER);

const positiveNumber = z.number()
  .finite()
  .positive();

export const invoiceLineSchema = z.object({
  itemId: z.string().trim().min(1),

  quantity: positiveWholeNumber.optional(),

  cartons: positiveWholeNumber.optional(),

  kgPerCarton: positiveNumber.optional()
});

export const invoicePreviewSchema = z.object({
  templateId: z.string().trim().min(1),

  destinationCountryId:
    z.string().trim().min(1),

  loadingPortId:
    z.string().trim().min(1),

  dischargePortId:
    z.string().trim().min(1),

  bankId:
    z.string().trim().min(1),

  lines: z.array(invoiceLineSchema)
    .min(1, "At least one item is required")
    .max(500)
});