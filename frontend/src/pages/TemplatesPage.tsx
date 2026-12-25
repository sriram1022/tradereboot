import {
  useEffect,
  useRef,
  useState
} from "react";

import axios from "axios";

import {
  fetchTemplates,
  publishTemplate,
  importTemplate,
  exportTemplate
} from "../services/template.service";

import type {
  PublishedTemplate,
  ValidationError
} from "../types/template.types";



interface TemplatesPageProps {
  onOpenInvoice: (
    template: PublishedTemplate
  ) => void;
}

export default function TemplatesPage({
  onOpenInvoice
}: TemplatesPageProps) {
  const [templates, setTemplates] =
    useState<PublishedTemplate[]>([]);

  const [selected, setSelected] =
    useState<PublishedTemplate | null>(null);

  const [jsonText, setJsonText] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [busy, setBusy] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [errors, setErrors] =
    useState<ValidationError[]>([]);

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  function showError(error: unknown) {
    if (axios.isAxiosError(error)) {
      const data = error.response?.data;

      if (Array.isArray(data?.errors)) {
        setErrors(data.errors);
        return;
      }

      setErrors([
        {
          field: "",
          message:
            data?.message ??
            "Unable to complete request"
        }
      ]);

      return;
    }

    setErrors([
      {
        field: "",
        message:
          error instanceof Error
            ? error.message
            : "Unexpected error"
      }
    ]);
  }

  useEffect(() => {
    fetchTemplates()
      .then(setTemplates)
      .catch(showError)
      .finally(() => {
        setLoading(false);
      });
  }, []);

  async function handlePublish() {
    setErrors([]);
    setMessage("");
    setBusy(true);

    try {
      const definition =
        JSON.parse(jsonText);

      const template =
        await publishTemplate(definition);

      setTemplates((previous) => [
        template,
        ...previous
      ]);

      setSelected(template);

      setMessage(
        "Template published successfully"
      );

      setJsonText("");
      onOpenInvoice(template);
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  async function handleImport(file: File) {
    setErrors([]);
    setMessage("");
    setBusy(true);

    try {
      if (file.size > 1024 * 1024) {
        throw new Error(
          "JSON file must be smaller than 1 MB"
        );
      }

      const text = await file.text();

      const definition = JSON.parse(text);

      const template =
        await importTemplate(definition);

      setTemplates((previous) => [
        template,
        ...previous
      ]);

      setSelected(template);

      setMessage(
        "JSON imported and published successfully"
      );
      onOpenInvoice(template);
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function handleExport(id: string) {
    setErrors([]);
    setMessage("");

    try {
      await exportTemplate(id);
    } catch (error) {
      showError(error);
    }
  }

  function loadAsDraft(
    template: PublishedTemplate
  ) {
    const { id, ...definition } = template;

    void id;

    setJsonText(
      JSON.stringify(
        {
          ...definition,
          name: `${definition.name} Copy`
        },
        null,
        2
      )
    );

    setErrors([]);
    setMessage(
      "Template copied into a new draft"
    );
  }

  return (
    <section className="template-manager">
      <div className="template-toolbar">
        <div>
          <h2>Invoice Templates</h2>
          <p>
            Manage published invoice templates
          </p>
        </div>

        <button
          disabled={busy || loading}
          onClick={() =>
            fileInputRef.current?.click()
          }
        >
          Import JSON
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            const file =
              event.target.files?.[0];

            if (file) {
              void handleImport(file);
            }
          }}
        />
      </div>

      {message && (
        <div
          className="template-success"
          role="status"
        >
          {message}
        </div>
      )}

      {errors.length > 0 && (
        <div
          className="template-errors"
          role="alert"
        >
          <strong>
            Unable to process template
          </strong>

          <ul>
            {errors.map((error, index) => (
              <li key={index}>
                {error.field
                  ? `${error.field}: `
                  : ""}
                {error.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <h3>Published Templates</h3>

      {loading ? (
        <p>Loading templates...</p>
      ) : templates.length === 0 ? (
        <p>No published templates found.</p>
      ) : (
        <div className="template-list">
          {templates.map((template) => (
            <article
              key={template.id}
              className="published-template"
            >
              <h3>{template.name}</h3>

              <p>
                Pricing: {template.pricingId}
              </p>

              <p>
                Bank position:{" "}
                {template.layout.bankPosition}
              </p>

              <p>
                Discount:{" "}
                {template.discountPct}%
              </p>

              <p className="template-id">
                ID: {template.id}
              </p>

              <div className="template-actions">
                <button
                  onClick={() =>
                    setSelected(template)
                  }
                >
                  View JSON
                </button>

                <button
                  onClick={() =>
                    handleExport(template.id)
                  }
                >
                  Export JSON
                </button>

                <button
                  onClick={() =>
                    loadAsDraft(template)
                  }
                >
                  Copy as Draft
                </button>
                <button
  onClick={() =>
    onOpenInvoice(template)
  }
>
  Open Invoice
</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div className="template-definition">
          <div className="template-toolbar">
            <h3>
              {selected.name} — Definition
            </h3>

            <button
              onClick={() => setSelected(null)}
            >
              Close
            </button>
          </div>

          <pre className="json-preview">
            {JSON.stringify(
              selected,
              null,
              2
            )}
          </pre>
        </div>
      )}

      <div className="template-editor">
        <h3>Publish Template Definition</h3>

        <p>
          Paste a valid template definition
          without an ID.
        </p>

        <textarea
          value={jsonText}
          onChange={(event) =>
            setJsonText(event.target.value)
          }
          placeholder="Paste template JSON here..."
          rows={18}
          spellCheck={false}
        />

        <button
          disabled={
            busy ||
            loading ||
            !jsonText.trim()
          }
          onClick={handlePublish}
        >
          {busy
            ? "Processing..."
            : "Publish Template"}
        </button>
      </div>
    </section>
  );
}