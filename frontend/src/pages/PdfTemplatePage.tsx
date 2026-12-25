import {
  useMemo,
  useState
} from "react";

import axios from "axios";

import {
  extractInvoicePdf
} from "../services/pdf.service";

import {
  fetchRecognitionMasters,
  recogniseLabels,
  mergeNearbyBlocks,
  detectDiscount,
  buildTemplateDraft,
  validateRecognition,
  UNIT_COLUMNS,
  WEIGHT_COLUMNS
} from "../services/recognition.service";

import {
  publishTemplate
} from "../services/template.service";

import type {
  ExtractedPdf,
  RecognisedLabel,
  MasterField
} from "../types/pdf.types";

import type {
  PublishedTemplate
} from "../types/template.types";

import PdfRecognitionTable
  from "../components/PdfRecognitionTable";

interface Props {

  onOpenInvoice: (
    template: PublishedTemplate
  ) => void;
}

export default function PdfTemplatePage({
  onOpenInvoice
}: Props) {

  const [name, setName] =
    useState("");

  const [file, setFile] =
    useState<File | null>(null);

  const [document, setDocument] =
    useState<ExtractedPdf | null>(null);

  const [labels, setLabels] =
    useState<RecognisedLabel[]>([]);

  const [fields, setFields] =
    useState<MasterField[]>([]);

  const [discountPct, setDiscountPct] =
    useState("0");

  const [pricingConfirmed, setPricingConfirmed] =
    useState(false);

  const [bankPosition, setBankPosition] =
    useState<"above" | "below" | null>(null);

  const [columnOrder, setColumnOrder] =
    useState<string[] | null>(null);

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [manualBlockId, setManualBlockId] =
    useState("");

  const [manualField, setManualField] =
    useState("");

  const [recognitionComplete, setRecognitionComplete] =
    useState(false);

  const [ocrProgress, setOcrProgress] =
  useState("");

const [quantityMode, setQuantityMode] =
  useState<"unit" | "weight">("unit");

const [quantityFormula, setQuantityFormula] =
  useState("");

const [quantityConfirmed, setQuantityConfirmed] =
  useState(false);

const [manualLabelText, setManualLabelText] =
  useState("");

  function showError(error: unknown) {

    if (axios.isAxiosError(error)) {

      const data = error.response?.data;

      if (Array.isArray(data?.errors)) {

        setError(
          data.errors.map(
            (item: {
              field: string;
              message: string;
            }) =>
              `${item.field}: ${item.message}`
          ).join("\n")
        );

        return;
      }

      setError(
        data?.message ?? error.message
      );

      return;
    }

    setError(
      error instanceof Error
        ? error.message
        : "Unexpected error"
    );
  }

  async function handleRecognise() {

  if (!file) {

    setError("Select a PDF file");

    return;
  }

  setBusy(true);
  setError("");
  setMessage("");
  setOcrProgress("");
  setDocument(null);
  setLabels([]);
  setFields([]);
  setRecognitionComplete(false);
  setPricingConfirmed(false);
  setQuantityConfirmed(false);
  setQuantityMode("unit");
  setQuantityFormula("");
  setBankPosition(null);
  setColumnOrder(null);
  setManualBlockId("");
  setManualField("");

  try {

    const [extracted, masters] =
      await Promise.all([

        extractInvoicePdf(
          file,
          setOcrProgress
        ),

        fetchRecognitionMasters()

      ]);

    setDocument(extracted);
    setFields(masters.fields);

    if (extracted.blocks.length === 0) {

      throw new Error(
        "No readable text found in the PDF"
      );
    }

    const recognised = recogniseLabels(
      extracted,
      masters.aliases,
      masters.fields
    );

    const detectedDiscount = detectDiscount(
      mergeNearbyBlocks(extracted.blocks)
    );

    const hasWeightFields = recognised.some(
      (label) =>
        label.fieldKey === "cartons" ||
        label.fieldKey === "kgPerCarton"
    );

    setQuantityMode(
      hasWeightFields ? "weight" : "unit"
    );

    setQuantityFormula("");

    setLabels(recognised);

    setDiscountPct(
      String(detectedDiscount ?? 0)
    );

    setRecognitionComplete(true);

    setMessage(
      `${
        extracted.extractionMethod === "ocr"
          ? "OCR"
          : "Digital PDF extraction"
      } completed. Found ${recognised.length} labels. ` +
      "Review the mappings and confirm the calculation policy."
    );

  } catch (error) {

    showError(error);

  } finally {

    setBusy(false);

  }
}

  function updateMapping(
    id: string,
    fieldKey: string
  ) {

    setLabels((previous) =>
      previous.map((label) =>

        label.id === id
          ? {
              ...label,

              fieldKey: fieldKey || null,

              status: fieldKey
                ? "manual"
                : "review"
            }
          : label

      )
    );

    setColumnOrder(null);
  }

  function removeMapping(
    id: string
  ) {

    setLabels((previous) =>
      previous.filter(
        (label) => label.id !== id
      )
    );

    setColumnOrder(null);
  }

  const sourceBlocks = useMemo(
    () => document
      ? mergeNearbyBlocks(document.blocks)
      : [],
    [document]
  );

  function addManualMapping() {

    const block = sourceBlocks.find(
      (item) => item.id === manualBlockId
    );

    if (!block || !manualField) {
      return;
    }

    setLabels((previous) => [

      ...previous.filter(
        (label) => label.id !== block.id
      ),

     {
  ...block,
  text: manualLabelText.trim() || block.text,
  fieldKey: manualField,
  status: "manual"
}

    ]);

    setManualBlockId("");
    setManualField("");
    setColumnOrder(null);
    setManualLabelText("");
  }

  const draft = useMemo(() => {

    const generated = buildTemplateDraft(
  name,
  labels,
  discountPct.trim()
    ? Number(discountPct)
    : NaN,
  quantityMode,
  quantityFormula
);

    return {

      ...generated,

      layout: {

        bankPosition:
          bankPosition ??
          generated.layout.bankPosition,

        columns:
          columnOrder ??
          generated.layout.columns

      }
    };

  }, [
  name,
  labels,
  discountPct,
  bankPosition,
  columnOrder,
  quantityMode,
  quantityFormula
]);

  const validationErrors = useMemo(() => {

    const errors = validateRecognition(
  name,
  labels,
  discountPct.trim()
    ? Number(discountPct)
    : NaN,
  quantityMode,
  quantityFormula
);

    if (!pricingConfirmed) {

      errors.push(
        "Confirm the pricing policy"
      );
    }

    if (
  quantityMode === "weight" &&
  !quantityConfirmed
) {
  errors.push(
    "Confirm the weight-based quantity formula"
  );
}

    const itemHeader = labels.find(
      (label) =>
        label.fieldKey === "itemId"
    );

    if (itemHeader && !columnOrder) {

      const inconsistentColumns = labels.some(
        (label) =>
          label.fieldKey !== null &&
         (
  quantityMode === "weight"
    ? WEIGHT_COLUMNS
    : UNIT_COLUMNS
).includes(label.fieldKey) &&
          (
            label.page !== itemHeader.page ||
            Math.abs(label.y - itemHeader.y) > 8
          )
      );

      if (inconsistentColumns) {

        errors.push(
          "Column positions are uncertain. " +
          "Confirm the item column order."
        );
      }
    }

    return errors;

  }, [
  name,
  labels,
  discountPct,
  pricingConfirmed,
  columnOrder,
  quantityMode,
  quantityFormula,
  quantityConfirmed
]);

  function moveColumn(
    index: number,
    direction: number
  ) {

    const next = [
      ...draft.layout.columns
    ];

    const target = index + direction;

    if (
      target < 0 ||
      target >= next.length
    ) {
      return;
    }

    [
      next[index],
      next[target]
    ] = [
      next[target],
      next[index]
    ];

    setColumnOrder(next);
  }

  async function handlePublish() {

    if (
      !recognitionComplete ||
      validationErrors.length > 0
    ) {

      setError(
        "Resolve all recognition errors before publishing"
      );

      return;
    }

    setBusy(true);
    setError("");

    try {

      const published =
        await publishTemplate(draft);

      onOpenInvoice(published);

    } catch (error) {

      showError(error);

    } finally {

      setBusy(false);

    }
  }

  return (

    <section className="pdf-template-page">

      <h2>Create Template from PDF</h2>

      <p>
        Upload a digital invoice to recognise
        its labels and generate a template.
      </p>

      <div className="pdf-upload-grid">

        <label>

          <span>Template name</span>

          <input

            value={name}

            disabled={busy}

            placeholder="Enter a new template name"

            onChange={(event) =>
              setName(event.target.value)
            }
          />

        </label>

        <label>

          <span>Upload PDF invoice</span>

          <input

            type="file"

            accept=".pdf,application/pdf"

            disabled={busy}

            onChange={(event) => {

              setFile(
                event.target.files?.[0] ??
                null
              );

              setDocument(null);
              setLabels([]);
              setRecognitionComplete(false);
              setPricingConfirmed(false);
              setError("");
              setMessage("");

            }}
          />

        </label>

      </div>

      <button

        disabled={busy || !file}

        onClick={handleRecognise}
      >

        {busy
          ? "Processing..."
          : "Extract and Recognise PDF"}

      </button>
      {busy && ocrProgress && (

  <div
    className="ocr-progress"
    role="status"
  >

    <strong>Processing PDF</strong>

    <p>{ocrProgress}</p>

  </div>

)}

      {error && (

        <pre
          className="invoice-error"
          role="alert"
        >
          {error}
        </pre>

      )}

      {message && (

        <p className="invoice-success">
          {message}
        </p>

      )}

      {document && (

        <div className="pdf-document-summary">

          <p>
            File: {document.fileName}
          </p>

          <p>
            Pages: {document.pageCount}
          </p>

          <p>
            Extracted text blocks:
            {" "}{document.blocks.length}
          </p>

          <p>
  Extraction method:{" "}
  <strong>
    {document.extractionMethod === "ocr"
      ? "Scanned PDF — OCR"
      : "Digital PDF"}
  </strong>
</p>

        </div>

      )}

      {recognitionComplete && (

        <>

          <h3>Recognised Labels</h3>

          <p>
            Review automatic mappings before
            publishing the template.
          </p>

          <PdfRecognitionTable

            labels={labels}

            fields={fields}

            onChange={updateMapping}

            onRemove={removeMapping}
          />

          <div className="pdf-manual-mapping">

            <input

  type="text"

  value={manualLabelText}

  placeholder="Correct printed label if necessary"

  onChange={(event) =>
    setManualLabelText(event.target.value)
  }

/>

            <h3>Add Missing Mapping</h3>

            <select

              value={manualBlockId}

              onChange={(event) =>
                setManualBlockId(
                  event.target.value
                )
              }
            >

              <option value="">
                Select extracted source text
              </option>

              {sourceBlocks.map((block) => (

                <option
                  key={block.id}
                  value={block.id}
                >

                  {block.text}
                  {" — Page "}{block.page}

                </option>

              ))}

            </select>

            <select

              value={manualField}

              onChange={(event) =>
                setManualField(
                  event.target.value
                )
              }
            >

              <option value="">
                Select field key
              </option>

              {fields
                .filter(
                  (field) =>
                    field.scope !== "Template" ||
                    field.fieldKey === "discountPct"
                )
                .map((field) => (

                  <option
                    key={field.fieldKey}
                    value={field.fieldKey}
                  >
                    {field.fieldKey}
                  </option>

                ))}

            </select>

            <button

              disabled={
                busy ||
                !manualBlockId ||
                !manualField
              }

              onClick={addManualMapping}
            >
              Add Mapping
            </button>

          </div>

          <div className="pdf-layout-settings">

            <h3>Layout Settings</h3>

            <label>

              Bank position

              <select

                value={
                  draft.layout.bankPosition
                }

                onChange={(event) =>
                  setBankPosition(
                    event.target.value as
                      "above" | "below"
                  )
                }
              >

                <option value="above">
                  Above items
                </option>

                <option value="below">
                  Below items
                </option>

              </select>

            </label>

            <h4>Item Column Order</h4>

            {draft.layout.columns.map(
              (column, index) => (

                <div
                  className="pdf-column-row"
                  key={column}
                >

                  <span>

                    {index + 1}.{" "}

                    {draft.fields[column] ??
                      column}

                  </span>

                  <button

                    disabled={index === 0}

                    onClick={() =>
                      moveColumn(index, -1)
                    }
                  >
                    ↑
                  </button>

                  <button

                    disabled={
                      index ===
                      draft.layout.columns.length - 1
                    }

                    onClick={() =>
                      moveColumn(index, 1)
                    }
                  >
                    ↓
                  </button>

                </div>

              )
            )}

            <button
              onClick={() =>
                setColumnOrder([
                  ...draft.layout.columns
                ])
              }
            >
              Confirm Column Order
            </button>

          </div>

          <div className="pdf-quantity-settings">

  <h3>Quantity Calculation Settings</h3>

  <label>

    Quantity calculation mode

    <select

      value={quantityMode}

      onChange={(event) => {

        const mode = event.target.value as
          "unit" | "weight";

        setQuantityMode(mode);
        setQuantityConfirmed(false);
        setColumnOrder(null);

        if (mode === "unit") {
          setQuantityFormula("");
        }

      }}
    >

      <option value="unit">
        Unit-based quantity
      </option>

      <option value="weight">
        Weight-based quantity (MT)
      </option>

    </select>

  </label>

  {quantityMode === "weight" && (

    <>

      <label>

        Quantity formula

        <input

          type="text"

          value={quantityFormula}

          placeholder="cartons * kgPerCarton / 1000"

          onChange={(event) => {

            setQuantityFormula(
              event.target.value
            );

            setQuantityConfirmed(false);

          }}
        />

      </label>

      <p>
        Available variables: cartons, kgPerCarton
      </p>

      <p>
        Supported operators: +, -, *, / and parentheses.
      </p>

      <label className="pdf-confirm-pricing">

        <input

          type="checkbox"

          checked={quantityConfirmed}

          onChange={(event) =>
            setQuantityConfirmed(
              event.target.checked
            )
          }
        />

        I confirm the quantity calculation formula.

      </label>

    </>

  )}

</div>

          <div className="pdf-pricing-settings">

            <h3>Pricing Settings</h3>

            <label>

              Discount percentage

              <input

                type="number"

                min="0"

                max="100"

                step="any"

                value={discountPct}

                onChange={(event) => {

                  setDiscountPct(
                    event.target.value
                  );

                  setPricingConfirmed(false);

                }}
              />

            </label>

            <p>
              Pricing policy: {draft.pricingId}
            </p>

            <label className="pdf-confirm-pricing">

              <input

                type="checkbox"

                checked={pricingConfirmed}

                onChange={(event) =>
                  setPricingConfirmed(
                    event.target.checked
                  )
                }
              />

              I confirm the pricing policy
              and discount percentage.

            </label>

          </div>

          <details>

            <summary>
              View All Extracted Text
            </summary>

            <pre className="json-preview">

              {sourceBlocks.map(
                (block) =>

                  `Page ${block.page} ` +
                  `[${block.x.toFixed(1)}, ` +
                  `${block.y.toFixed(1)}] ` +
                  block.text

              ).join("\n")}

            </pre>

          </details>

          <h3>Generated Template JSON</h3>

          <pre className="json-preview">

            {JSON.stringify(
              draft,
              null,
              2
            )}

          </pre>

          {validationErrors.length > 0 && (

            <div className="template-errors">

              <strong>
                Resolve before publishing
              </strong>

              <ul>

                {validationErrors.map(
                  (error, index) => (

                    <li key={index}>
                      {error}
                    </li>

                  )
                )}

              </ul>

            </div>

          )}

          <button

            disabled={
              busy ||
              validationErrors.length > 0
            }

            onClick={handlePublish}
          >

            {busy
              ? "Publishing..."
              : "Publish and Open Invoice"}

          </button>

        </>

      )}

    </section>
  );
}