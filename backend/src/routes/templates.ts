import { Router } from "express";
import { ZodError } from "zod";

import type { Response } from "express";

import {
  getAllTemplates,
  getTemplateById,
  publishTemplate,
  importTemplate
} from "../services/template.service";

const router = Router();

function handleError(
  error: unknown,
  res: Response
) {
  if (error instanceof ZodError) {
    res.status(400).json({
      message: "Template validation failed",

      errors: error.issues.map(
        (issue) => ({
          field: issue.path.join("."),
          message: issue.message
        })
      )
    });

    return;
  }

  console.error(error);

  res.status(500).json({
    message: "Unable to process template"
  });
}

// GET /api/templates
router.get("/", (_req, res) => {
  try {
    res.status(200).json(
      getAllTemplates()
    );
  } catch (error) {
    handleError(error, res);
  }
});

// POST /api/templates
router.post("/", (req, res) => {
  try {
    const template = publishTemplate(
      req.body
    );

    res.status(200).json(template);
  } catch (error) {
    handleError(error, res);
  }
});

// POST /api/templates/import
router.post("/import", (req, res) => {
  try {
    const template = importTemplate(
      req.body
    );

    res.status(200).json(template);
  } catch (error) {
    handleError(error, res);
  }
});

// GET /api/templates/:id/export
router.get("/:id/export", (req, res) => {
  try {
    const template = getTemplateById(
      req.params.id
    );

    if (!template) {
      res.status(404).json({
        message: "Template not found"
      });

      return;
    }

    res.attachment(
      `template-${template.id}.json`
    );

    res.status(200).json(template);
  } catch (error) {
    handleError(error, res);
  }
});

// GET /api/templates/:id
router.get("/:id", (req, res) => {
  try {
    const template = getTemplateById(
      req.params.id
    );

    if (!template) {
      res.status(404).json({
        message: "Template not found"
      });

      return;
    }

    res.status(200).json(template);
  } catch (error) {
    handleError(error, res);
  }
});

export default router;