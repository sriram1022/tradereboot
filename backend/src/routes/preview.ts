import { Router } from "express";

import type {
  Request,
  Response
} from "express";

import { ZodError } from "zod";

import {
  previewInvoice,
  previewManualInvoice,
  InvoiceValidationError
} from "../services/invoice.service";

const router = Router();

// Shared error handling
function handlePreviewError(
  error: unknown,
  res: Response
): void {

  // Request schema validation errors
  if (error instanceof ZodError) {

    res.status(400).json({
      message: "Invoice validation failed",

      errors: error.issues.map(
        (issue) => ({
          field: issue.path.join("."),
          message: issue.message
        })
      )
    });

    return;
  }

  // Business validation errors
  if (
    error instanceof InvoiceValidationError
  ) {

    res.status(400).json({
      message: "Invoice validation failed",

      errors: [
        {
          field: error.field,
          message: error.message
        }
      ]
    });

    return;
  }

  // Unexpected server errors
  console.error(
    "Invoice preview error:",
    error
  );

  res.status(500).json({
    message:
      "Unable to calculate invoice preview"
  });
}

// POST /api/preview
router.post("/", (req: Request, res: Response) => {

  try {

    const result = previewInvoice(
      req.body
    );

    res.status(200).json(result);

  } catch (error) {

    handlePreviewError(error, res);

  }
});


// POST /api/preview/manual
router.post("/manual", (req: Request, res: Response) => {

  try {

    const result = previewManualInvoice(
      req.body
    );

    res.status(200).json(result);

  } catch (error) {

    handlePreviewError(error, res);

  }
});

export default router;