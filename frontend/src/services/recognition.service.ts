import api from "./api";

import type {
  ExtractedPdf,
  PdfTextBlock,
  MasterAlias,
  MasterField,
  RecognisedLabel,
  RecognisedTemplateDraft
} from "../types/pdf.types";

export const REQUIRED_FIELDS = [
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

export const UNIT_COLUMNS = [
  "itemId",
  "quantity",
  "unitRateUSD",
  "lineAmountUSD"
];

export const WEIGHT_COLUMNS = [
  "itemId",
  "cartons",
  "kgPerCarton",
  "quantity",
  "unitRateUSD",
  "lineAmountUSD"
];

export async function fetchRecognitionMasters() {

  const [aliases, fields] =
    await Promise.all([

      api.get<MasterAlias[]>(
        "/masters/aliases"
      ),

      api.get<MasterField[]>(
        "/masters/fields"
      )

    ]);

  return {
    aliases: aliases.data,
    fields: fields.data
  };
}

function normalize(text: string): string {

  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[:.]+$/, "")
    .trim();
}

// Merge nearby text fragments on the same row.
// Some PDFs store one label as several text items.

export function mergeNearbyBlocks(
  blocks: PdfTextBlock[]
): PdfTextBlock[] {

  const sorted = [...blocks].sort(
    (a, b) =>
      a.page - b.page ||
      a.y - b.y ||
      a.x - b.x
  );

  const rows: PdfTextBlock[][] = [];

  for (const block of sorted) {

    const row = rows.find(
      (items) =>
        items[0].page === block.page &&
        Math.abs(items[0].y - block.y) <= 3
    );

    if (row) {
      row.push(block);
    } else {
      rows.push([block]);
    }
  }

  const merged: PdfTextBlock[] = [];

  for (const row of rows) {

    row.sort((a, b) => a.x - b.x);

    let current: PdfTextBlock | null = null;

    for (const block of row) {

      if (!current) {
        current = { ...block };
        continue;
      }

      const gap =
        block.x -
        (current.x + current.width);

      if (gap >= -2 && gap <= 8) {

        current.text += " " + block.text;

        current.width =
          Math.max(
            current.x + current.width,
            block.x + block.width
          ) - current.x;

        current.height = Math.max(
          current.height,
          block.height
        );

      } else {

        merged.push(current);
        current = { ...block };

      }
    }

    if (current) {
      merged.push(current);
    }
  }

  return merged;
}

function buildOcrCandidates(
  blocks: PdfTextBlock[]
): PdfTextBlock[] {

  const sorted = [...blocks].sort(
    (a, b) =>
      a.page - b.page ||
      a.y - b.y ||
      a.x - b.x
  );

  const rows: PdfTextBlock[][] = [];

  for (const block of sorted) {

    const row = rows.find(
      (items) =>
        items[0].page === block.page &&
        Math.abs(items[0].y - block.y) <=
          Math.max(4, block.height * 0.5)
    );

    if (row) {
      row.push(block);
    } else {
      rows.push([block]);
    }
  }

  const candidates: PdfTextBlock[] = [];

  for (const row of rows) {

    row.sort((a, b) => a.x - b.x);

    for (let start = 0; start < row.length; start++) {

      const first = row[start];

      let text = "";

      let right = first.x;

      let confidence = 100;

      for (
        let end = start;
        end < Math.min(start + 8, row.length);
        end++
      ) {

        const word = row[end];

        const gap = word.x - right;

        if (
          end > start &&
          gap > Math.max(12, word.height * 1.5)
        ) {
          break;
        }

        text += (text ? " " : "") + word.text;

        right = word.x + word.width;

        confidence = Math.min(
          confidence,
          word.confidence ?? 100
        );

        candidates.push({
          ...first,
          id: `${first.id}-candidate-${end - start}`,
          text,
          width: right - first.x,
          confidence
        });
      }
    }
  }

  return candidates;
}

export function recogniseLabels(
  document: ExtractedPdf,
  aliases: MasterAlias[],
  fields: MasterField[]
): RecognisedLabel[] {

  const fieldKeys = new Set(
    fields.map((field) => field.fieldKey)
  );

  const aliasMap = new Map(
    aliases.map((alias) => [
      normalize(alias.label),
      alias
    ])
  );

 const blocks = document.extractionMethod === "ocr"
  ? buildOcrCandidates(document.blocks)
  : mergeNearbyBlocks(document.blocks);

  const results: RecognisedLabel[] = [];

  for (const block of blocks) {

    // Handle labels such as Discount (5%).
    // The percentage is extracted separately.

    const lookupText = block.text.replace(
      /\s*\(\s*\d+(?:\.\d+)?\s*%\s*\)\s*$/,
      ""
    );

    const alias =
      aliasMap.get(normalize(block.text)) ??
      aliasMap.get(normalize(lookupText));

    if (!alias) {
      continue;
    }

    const validBinding =
      alias.action === "bind" &&
      alias.fieldKey !== null &&
      fieldKeys.has(alias.fieldKey);

    results.push({

      ...block,

      fieldKey: validBinding
        ? alias.fieldKey
        : null,

      status: validBinding
        ? "matched"
        : "review"

    });
  }

  if (document.extractionMethod !== "ocr") {
  return results;
}

const unique: RecognisedLabel[] = [];

const ordered = [...results].sort(
  (a, b) => b.text.length - a.text.length
);

for (const candidate of ordered) {

  const overlaps = unique.some((existing) =>

    existing.page === candidate.page &&

    Math.abs(existing.y - candidate.y) <= 5 &&

    existing.x < candidate.x + candidate.width &&

    candidate.x < existing.x + existing.width

  );

  if (!overlaps) {
    unique.push(candidate);
  }
}

return unique.sort(
  (a, b) =>
    a.page - b.page ||
    a.y - b.y ||
    a.x - b.x
);
}

export function detectDiscount(
  blocks: PdfTextBlock[]
): number | null {

  const percentages = new Set<number>();

  for (const block of blocks) {

    const match = block.text.match(
      /^discount\s*\(?\s*(\d+(?:\.\d+)?)\s*%\s*\)?$/i
    );

    if (match) {
      percentages.add(Number(match[1]));
    }
  }

  if (percentages.size !== 1) {
    return null;
  }

  const percentage =
    [...percentages][0];

  if (
    !Number.isFinite(percentage) ||
    percentage < 0 ||
    percentage > 100
  ) {
    return null;
  }

  return percentage;
}

export function buildTemplateDraft(
  name: string,
  labels: RecognisedLabel[],
  discountPct: number,
  quantityMode: "unit" | "weight" = "unit",
  quantityFormula: string = ""
): RecognisedTemplateDraft {

  const fields: Record<string, string> = {};

  const allowedColumns =
    quantityMode === "weight"
      ? WEIGHT_COLUMNS
      : UNIT_COLUMNS;

  for (const label of labels) {

    if (!label.fieldKey) {
      continue;
    }

    if (
      quantityMode === "unit" &&
      (
        label.fieldKey === "cartons" ||
        label.fieldKey === "kgPerCarton"
      )
    ) {
      continue;
    }

    fields[label.fieldKey] = label.text;
  }

  const columns = labels

    .filter(
      (label) =>
        label.fieldKey !== null &&
        allowedColumns.includes(label.fieldKey)
    )

    .sort(
      (a, b) =>
        a.page - b.page ||
        a.x - b.x
    )

    .map(
      (label) => label.fieldKey!
    );

  const bank = labels.find(
    (label) => label.fieldKey === "bankId"
  );

  const item = labels.find(
    (label) => label.fieldKey === "itemId"
  );

  const bankPosition =
    bank && item &&
    (
      bank.page < item.page ||
      (
        bank.page === item.page &&
        bank.y < item.y
      )
    )
      ? "above"
      : "below";

  return {

    name: name.trim(),

    fields,

    layout: {
      bankPosition,
      columns: [...new Set(columns)]
    },

    pricingId:
      discountPct > 0
        ? "discount"
        : "standard",

    discountPct,

    quantityFormula:
      quantityMode === "weight"
        ? quantityFormula
        : null
  };
}

export function validateRecognition(
  name: string,
  labels: RecognisedLabel[],
  discountPct: number,
  quantityMode: "unit" | "weight" = "unit",
  quantityFormula: string = ""
): string[] {

  const errors: string[] = [];

  if (!name.trim()) {
    errors.push(
      "Enter a template name"
    );
  }

  const requiredFields =
  quantityMode === "weight"
    ? [
        ...REQUIRED_FIELDS,
        "cartons",
        "kgPerCarton"
      ]
    : REQUIRED_FIELDS;

for (const key of requiredFields) {

    const matches = labels.filter(
      (label) => label.fieldKey === key
    );

    if (matches.length === 0) {

      errors.push(
        `Missing required field: ${key}`
      );

    } else if (matches.length > 1) {

      errors.push(
        `Ambiguous field: ${key}. Keep one mapping.`
      );
    }
  }

  for (const label of labels) {

    if (label.status === "review") {

      errors.push(
        `Review label: ${label.text}`
      );
    }
  }

  if (
    !Number.isFinite(discountPct) ||
    discountPct < 0 ||
    discountPct > 100
  ) {

    errors.push(
      "Discount must be between 0 and 100"
    );
  }

  if (
  quantityMode === "weight" &&
  !quantityFormula.trim()
) {
  errors.push(
    "Enter a quantity formula for the weight-based invoice"
  );
}

if (
  quantityMode === "unit" &&
  labels.some(
    (label) =>
      label.fieldKey === "cartons" ||
      label.fieldKey === "kgPerCarton"
  )
) {
  errors.push(
    "Select weight-based mode or remove the weight mappings"
  );
}

  return errors;
}