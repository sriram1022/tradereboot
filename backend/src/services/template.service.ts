import { randomUUID } from "node:crypto";

import { appDb } from "../database";

import {
  templateSchema
} from "../schemas/template.schema";

import type {
  PublishedTemplate
} from "../types/template.types";

interface TemplateRow {
  id: string;
  name: string;
  definition_json: string;
  created_at: string;
}

// Publish a validated template
export function publishTemplate(
  input: unknown
): PublishedTemplate {
  // Validate before writing to database
  const validated = templateSchema.parse(input);

  const template: PublishedTemplate = {
    id: randomUUID(),
    ...validated
  };

  const statement = appDb.prepare(`
    INSERT INTO templates (
      id,
      name,
      definition_json,
      created_at
    )
    VALUES (?, ?, ?, ?)
  `);

  statement.run(
    template.id,
    template.name,
    JSON.stringify(template),
    new Date().toISOString()
  );

  return template;
}

// Retrieve all published templates
export function getAllTemplates():
  PublishedTemplate[] {

  const rows = appDb.prepare(`
    SELECT *
    FROM templates
    ORDER BY created_at DESC, id DESC
  `).all() as TemplateRow[];

  return rows.map(
    (row) =>
      JSON.parse(
        row.definition_json
      ) as PublishedTemplate
  );
}

// Retrieve one template
export function getTemplateById(
  id: string
): PublishedTemplate | undefined {

  const row = appDb.prepare(`
    SELECT *
    FROM templates
    WHERE id = ?
  `).get(id) as TemplateRow | undefined;

  if (!row) {
    return undefined;
  }

  return JSON.parse(
    row.definition_json
  ) as PublishedTemplate;
}

// Import JSON as a new template
export function importTemplate(
  input: unknown
): PublishedTemplate {
  return publishTemplate(input);
}