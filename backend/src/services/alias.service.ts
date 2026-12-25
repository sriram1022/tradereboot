import {
  getAliases,
  getFields
} from "./master.service";

export function normalizeLabel(
  label: string
): string {
  return label
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[:.]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchLabel(label: string) {
  const normalized = normalizeLabel(label);

  const matches = getAliases().filter(
    (alias) =>
      normalizeLabel(alias.label) === normalized
  );

  if (matches.length === 0) {
    return {
      label,
      fieldKey: null,
      status: "unmatched",
      field: null
    };
  }

  const uniqueKeys = new Set(
    matches.map((alias) => alias.fieldKey)
  );

  if (
    matches.some((alias) =>
      alias.action === "review"
    ) ||
    uniqueKeys.size !== 1
  ) {
    return {
      label,
      fieldKey: null,
      status: "review",
      field: null
    };
  }

  const fieldKey = matches[0].fieldKey;

  const field = getFields().find(
    (definition) =>
      definition.fieldKey === fieldKey
  );

  if (!field) {
    return {
      label,
      fieldKey: null,
      status: "review",
      field: null
    };
  }

  return {
    label,
    fieldKey,
    status: "matched",
    field
  };
}