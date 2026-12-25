import { Router } from "express";

import { ZodError } from "zod";

import {
  previewInvoice,
  InvoiceValidationError
} from "../services/invoice.service";

const router = Router();

// POST /api/preview
router.post("/", (req, res) => {
  try {

    const result = previewInvoice(
      req.body
    );

    res.status(200).json(result);

  } catch (error) {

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
      error instanceof
      InvoiceValidationError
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
});

export default router;