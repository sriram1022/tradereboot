import {
  useEffect,
  useState
} from "react";

import axios from "axios";

import {
  fetchTemplates
} from "../services/template.service";

import {
  calculateInvoice
} from "../services/invoice.service";

import type {
  PublishedTemplate
} from "../types/template.types";

import type {
  InvoicePreviewInput,
  InvoicePreviewResult
} from "../types/invoice.types";

export default function InvoiceTestPage() {

  const [templates, setTemplates] =
    useState<PublishedTemplate[]>([]);

  const [templateId, setTemplateId] =
    useState("");

  const [inputText, setInputText] =
    useState("");

  const [result, setResult] =
    useState<InvoicePreviewResult | null>(
      null
    );

  const [error, setError] =
    useState("");

  const [busy, setBusy] =
    useState(false);

  useEffect(() => {
    void loadTemplates();
  }, []);

  async function loadTemplates() {
    try {
      const data = await fetchTemplates();

      setTemplates(data);

    } catch {
      setError(
        "Unable to load published templates"
      );
    }
  }

  const selectedTemplate =
    templates.find(
      (template) =>
        template.id === templateId
    );

  function loadSample(
    scenario: "mira" | "rivet" | "export"
  ) {
    let sample: Omit<
      InvoicePreviewInput,
      "templateId"
    >;

    if (scenario === "mira") {
      sample = {
        destinationCountryId: "AE",
        loadingPortId: "P01",
        dischargePortId: "P03",
        bankId: "B01",
        lines: [
          {
            itemId: "I01",
            quantity: 120
          },
          {
            itemId: "I02",
            quantity: 80
          }
        ]
      };

    } else if (scenario === "rivet") {
      sample = {
        destinationCountryId: "OM",
        loadingPortId: "P02",
        dischargePortId: "P04",
        bankId: "B02",
        lines: [
          {
            itemId: "I03",
            quantity: 12
          },
          {
            itemId: "I04",
            quantity: 8
          }
        ]
      };

    } else {
      sample = {
        destinationCountryId: "EG",
        loadingPortId: "P06",
        dischargePortId: "P18",
        bankId: "B03",
        lines: [
          {
            itemId: "I13",
            cartons: 1400,
            kgPerCarton: 20
          }
        ]
      };
    }

    setInputText(
      JSON.stringify(sample, null, 2)
    );

    setResult(null);
    setError("");
  }

  async function handleCalculate() {
    setBusy(true);
    setError("");
    setResult(null);

    try {
      if (!templateId) {
        throw new Error(
          "Select a published template"
        );
      }

      const parsed =
        JSON.parse(inputText);

      const response =
        await calculateInvoice({
          ...parsed,
          templateId
        });

      setResult(response);

    } catch (err) {

      if (axios.isAxiosError(err)) {

        const data = err.response?.data;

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

        } else {
          setError(
            data?.message ??
            "Unable to calculate invoice"
          );
        }

      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Unexpected error"
        );
      }

    } finally {
      setBusy(false);
    }
  }

  function formatUSD(value: number) {
    return new Intl.NumberFormat(
      "en-US",
      {
        style: "currency",
        currency: "USD"
      }
    ).format(value);
  }

  return (
    <section className="invoice-test">

      <h2>Invoice Calculation Test</h2>

      <p>
        Test server-side calculations
        using published templates.
      </p>

      <label className="master-field">

        <span>Select Template</span>

        <select
          value={templateId}
          disabled={busy}
          onChange={(event) => {
            setTemplateId(
              event.target.value
            );

            setResult(null);
            setError("");
          }}
        >
          <option value="">
            Select a template
          </option>

          {templates.map((template) => (
            <option
              key={template.id}
              value={template.id}
            >
              {template.name}
            </option>
          ))}
        </select>

      </label>

      <button
        disabled={busy}
        onClick={loadTemplates}
      >
        Refresh Template List
      </button>

      {selectedTemplate && (
        <div className="invoice-template-info">

          <p>
            Pricing:{" "}
            {selectedTemplate.pricingId}
          </p>

          <p>
            Discount:{" "}
            {selectedTemplate.discountPct}%
          </p>

          <p>
            Formula:{" "}
            {selectedTemplate.quantityFormula
              ?? "Unit quantity"}
          </p>

        </div>
      )}

      <div className="template-actions">

        <button
          disabled={busy}
          onClick={() => loadSample("mira")}
        >
          Load Mira Inputs
        </button>

        <button
          disabled={busy}
          onClick={() => loadSample("rivet")}
        >
          Load Rivet Inputs
        </button>

        <button
          disabled={busy}
          onClick={() => loadSample("export")}
        >
          Load Export Inputs
        </button>

      </div>

      <textarea
        className="invoice-input-editor"
        value={inputText}
        disabled={busy}
        onChange={(event) => {
          setInputText(event.target.value);
          setResult(null);
          setError("");
        }}
        rows={16}
        spellCheck={false}
        placeholder="Enter invoice input JSON"
      />

      <button
        disabled={
          busy ||
          !templateId ||
          !inputText.trim()
        }
        onClick={handleCalculate}
      >
        {busy
          ? "Calculating..."
          : "Calculate Invoice"}
      </button>

      {error && (
        <pre
          className="template-errors"
          role="alert"
        >
          {error}
        </pre>
      )}

      {result && (
        <div className="invoice-result">

          <h3>Calculation Result</h3>

          <div className="invoice-table-wrapper">

            <table className="invoice-table">

              <thead>
                <tr>
                  <th>Line</th>
                  <th>Quantity</th>
                  <th>Unit Rate</th>
                  <th>Amount</th>
                </tr>
              </thead>

              <tbody>
                {result.lines.map(
                  (line, index) => (
                    <tr key={index}>

                      <td>{index + 1}</td>

                      <td>
                        {selectedTemplate
                          ?.quantityFormula
                          ? line.quantity.toFixed(3)
                          : line.quantity}
                      </td>

                      <td>
                        {formatUSD(
                          line.unitRateUSD
                        )}
                      </td>

                      <td>
                        {formatUSD(
                          line.lineAmountUSD
                        )}
                      </td>

                    </tr>
                  )
                )}
              </tbody>

            </table>

          </div>

          <div className="invoice-summary">

            <p>
              Subtotal:
              <strong>
                {formatUSD(
                  result.subtotalUSD
                )}
              </strong>
            </p>

            <p>
              Discount ({result.discountPct}%):
              <strong>
                {formatUSD(
                  result.discountUSD
                )}
              </strong>
            </p>

            <p className="invoice-grand-total">
              Total:
              <strong>
                {formatUSD(
                  result.totalUSD
                )}
              </strong>
            </p>

          </div>

          <h3>API Response</h3>

          <pre className="json-preview">
            {JSON.stringify(
              result,
              null,
              2
            )}
          </pre>

        </div>
      )}

    </section>
  );
}