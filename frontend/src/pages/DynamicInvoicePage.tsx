import InvoicePrintPreview
  from "../components/InvoicePrintPreview";

import type {
  PrintableInvoice
} from "../types/print.types";


import {
  useEffect,
  useMemo,
  useState
} from "react";

import type {
  PublishedTemplate
} from "../types/template.types";

import type {
  DropdownOption,
  EditableInvoiceLine,
  InvoiceHeaderInput,
  InvoiceMasterOptions
} from "../types/invoice.types";

import {
  fetchInvoiceMasters
} from "../services/invoice-master.service";

import {
  createInvoiceLine,
  createInvoiceHeader,
  buildPreviewRequest,
  getFieldLabel,
  isWeightBased,
  formatUSD
} from "../utils/invoice.utils";

import {
  useInvoicePreview
} from "../hooks/useInvoicePreview";

import InvoiceTotals
  from "../components/InvoiceTotals";

interface Props {
  template: PublishedTemplate;
  onBack: () => void;
}

interface SelectProps {
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
}

function InvoiceSelect({
  label,
  value,
  options,
  onChange
}: SelectProps) {

  return (

    <label className="invoice-select-field">

      <span>{label}</span>

      <select
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
      >

        <option value="">
          Select {label}
        </option>

        {options.map((option) => (

          <option
            key={option.id}
            value={option.id}
          >
            {option.label}
          </option>

        ))}

      </select>

    </label>
  );
}

export default function DynamicInvoicePage({
  template,
  onBack
}: Props) {

  // Master data state
  const [masters, setMasters] =
    useState<InvoiceMasterOptions | null>(
      null
    );

  const [masterError, setMasterError] =
    useState("");

  const [manualMode, setManualMode] =
  useState(false);

  const [printInvoice, setPrintInvoice] =
  useState<PrintableInvoice | null>(null);

  // Invoice header state
  const [header, setHeader] =
    useState<InvoiceHeaderInput>(
      createInvoiceHeader
    );

  // Invoice item rows
  const [lines, setLines] =
    useState<EditableInvoiceLine[]>(
      () => [createInvoiceLine()]
    );

  const weightBased =
    isWeightBased(template);

    const compatibleItems = useMemo(() => {
  return (masters?.items ?? []).filter(
    (item) =>
      item.pricingUnit ===
      (weightBased ? "MT" : "unit")
  );
}, [masters, weightBased]);

useEffect(() => {
  if (!masters) return;

  setLines((previous) => {
    const updated = previous.map((line) => {
      const isCompatible =
        compatibleItems.some(
          (item) => item.id === line.itemId
        );

      if (isCompatible) {
        return line;
      }

     return {
  ...line,
  itemId: compatibleItems[0]?.id ?? "",
  manualUnitRateUSD: "",
  manualLineAmountUSD: ""
};
    });

    return updated.every(
      (line, index) => line === previous[index]
    )
      ? previous
      : updated;
  });
}, [masters, compatibleItems]);

  // Load master data
  useEffect(() => {

    let active = true;

    fetchInvoiceMasters()

      .then((data) => {

        if (active) {
          setMasters(data);
        }

      })

      .catch((error) => {

        console.error(
          "Master data loading failed:",
          error
        );

        if (active) {
          setMasterError(
            "Unable to load invoice master data"
          );
        }

      });

    return () => {
      active = false;
    };

  }, []);

  // Prepare request for backend
 const previewRequest = useMemo(() => {

  if (!masters) {
    return null;
  }

  const allItemsCompatible = lines.every(
    (line) =>
      compatibleItems.some(
        (item) => item.id === line.itemId
      )
  );

  if (!allItemsCompatible) {
    return null;
  }

  return buildPreviewRequest(
    template,
    header,
    lines,
    manualMode
  );

}, [
  template,
  header,
  lines,
  masters,
  compatibleItems,
  manualMode
]);
  // Automatic backend calculation
  const {
    result,
    error,
    loading
  } = useInvoicePreview(
    previewRequest
  );

  function updateHeader(
    key: keyof InvoiceHeaderInput,
    value: string
  ) {

    setHeader((previous) => ({
      ...previous,
      [key]: value
    }));
  }

  function updateLine(
  rowId: string,
  key: Exclude<
    keyof EditableInvoiceLine,
    "rowId"
  >,
  value: string
) {

  setLines((previous) =>
    previous.map((line) => {

      if (line.rowId !== rowId) {
        return line;
      }

      const updated = {
        ...line,
        [key]: value
      };

      if (key === "itemId") {

        updated.manualUnitRateUSD = "";
        updated.manualLineAmountUSD = "";
      }

      if (
        key === "manualUnitRateUSD" ||
        key === "quantity" ||
        key === "cartons" ||
        key === "kgPerCarton"
      ) {
        updated.manualLineAmountUSD = "";
      }

      return updated;
    })
  );
}

 function addLine() {
  if (compatibleItems.length === 0) {
    return;
  }

  setLines((previous) => [
    ...previous,
    {
      ...createInvoiceLine(),
      itemId: compatibleItems[0].id
    }
  ]);
}

  function removeLine(
    rowId: string
  ) {

    setLines((previous) => {

      if (previous.length === 1) {
        return previous;
      }

      return previous.filter(
        (line) => line.rowId !== rowId
      );

    });
  }

  function label(
    key: string,
    fallback: string
  ) {

    return getFieldLabel(
      template,
      key,
      fallback
    );
  }

  // Default labels are only fallbacks
  const columnLabels:
    Record<string, string> = {

      itemId: "Item",
      cartons: "Cartons",
      kgPerCarton: "Kg per carton",
      quantity: "Quantity",
      unitRateUSD: "Rate",
      lineAmountUSD: "Amount"
    };

    function handlePrintInvoice() {

  if (
    !masters ||
    !result ||
    !previewRequest ||
    loading ||
    error ||
    result.lines.length !== lines.length
  ) {
    return;
  }

  function getOptionLabel(
    options: DropdownOption[],
    id: string
  ): string {
    return options.find(
      (option) => option.id === id
    )?.label ?? id;
  }

  const selectedBank = masters.banks.find(
    (bank) => bank.id === header.bankId
  );

  const printableLines = lines.map(
    (line, index) => {

      const calculatedLine = result.lines[index];

      return {
        itemId: line.itemId,

        itemName: getOptionLabel(
          masters.items,
          line.itemId
        ),

        ...(weightBased
          ? {
              cartons: Number(line.cartons),
              kgPerCarton: Number(line.kgPerCarton)
            }
          : {}),

        quantity: calculatedLine.quantity,

        unitRateUSD: calculatedLine.unitRateUSD,

        lineAmountUSD: calculatedLine.lineAmountUSD
      };
    }
  );

  const subtotalCents = result.lines.reduce(
    (sum, line) =>
      sum + Math.round(line.lineAmountUSD * 100),
    0
  );

  const totalCents = Math.round(
    result.totalUSD * 100
  );

  const invoice: PrintableInvoice = {

    template: template,

    destinationCountry: getOptionLabel(
      masters.countries,
      header.destinationCountryId
    ),

    loadingPort: getOptionLabel(
      masters.ports,
      header.loadingPortId
    ),

    dischargePort: getOptionLabel(
      masters.ports,
      header.dischargePortId
    ),

    bank: {
      name: selectedBank?.label ?? header.bankId
    },

    lines: printableLines,

    subtotalUSD: subtotalCents / 100,

    discountPct: template.discountPct,

    discountUSD:
      (subtotalCents - totalCents) / 100,

    totalUSD: result.totalUSD
  };

  setPrintInvoice(invoice);
}

  function renderBankSection() {

    if (!masters) {
      return null;
    }

    

    return (

      <div className="invoice-bank-section">

        <InvoiceSelect
          label={label(
            "bankId",
            "Bank"
          )}

          value={header.bankId}

          options={masters.banks}

          onChange={(value) =>
            updateHeader("bankId", value)
          }
        />

      </div>
    );
  }

  // Render each column dynamically
  function renderCell(
    column: string,
    line: EditableInvoiceLine,
    index: number
  ) {

    const calculatedLine =
      result?.lines[index];

    switch (column) {

      case "itemId":

        return (

          <select
            aria-label={`Item ${index + 1}`}

            value={line.itemId}

            onChange={(event) =>
              updateLine(
                line.rowId,
                "itemId",
                event.target.value
              )
            }
          >

            <option value="">
              Select item
            </option>

           {compatibleItems.map((item) => (

              <option
                key={item.id}
                value={item.id}
              >
                {item.label}
              </option>

            ))}

          </select>
        );

      case "cartons":

        return (

          <input
            aria-label={`Cartons ${index + 1}`}
            type="number"
            min="1"
            step="1"

            value={line.cartons}

            onChange={(event) =>
              updateLine(
                line.rowId,
                "cartons",
                event.target.value
              )
            }
          />
        );

      case "kgPerCarton":

        return (

          <input
            aria-label={`Kg per carton ${index + 1}`}
            type="number"
            min="0"
            step="any"

            value={line.kgPerCarton}

            onChange={(event) =>
              updateLine(
                line.rowId,
                "kgPerCarton",
                event.target.value
              )
            }
          />
        );

      case "quantity":

        if (weightBased) {

          return (

            <span className="invoice-readonly">

              {calculatedLine
                ? calculatedLine.quantity
                    .toFixed(3)
                : "—"}

            </span>
          );
        }

        return (

          <input
            aria-label={`Quantity ${index + 1}`}
            type="number"
            min="1"
            step="1"

            value={line.quantity}

            onChange={(event) =>
              updateLine(
                line.rowId,
                "quantity",
                event.target.value
              )
            }
          />
        );

      case "unitRateUSD":

  return (
    <input
      type="number"
      min="0"
      step="any"

      value={
        manualMode
          ? line.manualUnitRateUSD
          : result?.lines[index]?.unitRateUSD ?? ""
      }

      placeholder={
        result?.lines[index]?.unitRateUSD
          ?.toFixed(2) ?? ""
      }

      readOnly={!manualMode}

      onChange={(event) =>
        updateLine(
          line.rowId,
          "manualUnitRateUSD",
          event.target.value
        )
      }

      title={
        manualMode
          ? "Enter custom unit price"
          : "Price from master data"
      }
    />
  );

      case "lineAmountUSD":

  return (
    <input
      type="number"
      min="0"
      step="0.01"

      value={
        manualMode
          ? line.manualLineAmountUSD
          : result?.lines[index]?.lineAmountUSD ?? ""
      }

      placeholder={
        result?.lines[index]?.lineAmountUSD
          ?.toFixed(2) ?? ""
      }

      readOnly={!manualMode}

      onChange={(event) =>
        updateLine(
          line.rowId,
          "manualLineAmountUSD",
          event.target.value
        )
      }

      title={
        manualMode
          ? "Enter custom line amount"
          : "Automatically calculated amount"
      }
    />
  );

      default:
        return "—";
    }
  }

  if (masterError) {

    return (

      <section className="dynamic-invoice">

        <button onClick={onBack}>
          Back to templates
        </button>

        <p role="alert">
          {masterError}
        </p>

      </section>
    );
  }

  if (!masters) {

    return (

      <section className="dynamic-invoice">

        <button onClick={onBack}>
          Back to templates
        </button>

        <p>Loading master data...</p>

      </section>
    );
  }

  if (printInvoice) {
  return (
    <InvoicePrintPreview
      invoice={printInvoice}
      onBack={() => setPrintInvoice(null)}
    />
  );
}

  return (

    <section className="dynamic-invoice">

      <div className="invoice-toolbar">

        <button
          className="invoice-secondary-button"
          onClick={onBack}
        >
          Back to templates
        </button>

        <button
          className="invoice-secondary-button"

          onClick={() => {

            setManualMode(false);

            setHeader(
              createInvoiceHeader()
            );

           setLines([
  {
    ...createInvoiceLine(),
    itemId: compatibleItems[0]?.id ?? ""
  }
]);

          }}
        >
          Reset invoice
        </button>
        <button
  type="button"
  className="print-button no-print"
  disabled={
    !result ||
    !previewRequest ||
    loading ||
    !!error
  }
  onClick={handlePrintInvoice}
>
  Print Invoice
</button>

      </div>

      <div className="invoice-document">

        <header className="invoice-document-header">

          <div>

            <h2>COMMERCIAL INVOICE</h2>

            <p>{template.name}</p>

          </div>

          <span className="invoice-currency">
            USD
          </span>

        </header>

        {/* Header master selections */}

        <div className="invoice-header-grid">

          <InvoiceSelect

            label={label(
              "destinationCountryId",
              "Destination Country"
            )}

            value={
              header.destinationCountryId
            }

            options={masters.countries}

            onChange={(value) =>
              updateHeader(
                "destinationCountryId",
                value
              )
            }
          />

          <InvoiceSelect

            label={label(
              "loadingPortId",
              "Port of Loading"
            )}

            value={header.loadingPortId}

            options={masters.ports}

            onChange={(value) =>
              updateHeader(
                "loadingPortId",
                value
              )
            }
          />

          <InvoiceSelect

            label={label(
              "dischargePortId",
              "Port of Discharge"
            )}

            value={header.dischargePortId}

            options={masters.ports}

            onChange={(value) =>
              updateHeader(
                "dischargePortId",
                value
              )
            }
          />

        </div>

        {/* Bank above item table */}

        {template.layout.bankPosition ===
          "above" && renderBankSection()}

        {/* Dynamic item table */}

        <div className="manual-price-control">

  <label>
    <input
      type="checkbox"
      checked={manualMode}
      onChange={(event) => {

        const enabled =
          event.target.checked;

        setManualMode(enabled);

        if (!enabled) {

          setLines((previous) =>
            previous.map((line) => ({
              ...line,
              manualUnitRateUSD: "",
              manualLineAmountUSD: ""
            }))
          );
        }
      }}
    />

    Allow manual price override

  </label>

  {manualMode && (
    <p>
      Manual pricing enabled.
      You can edit unit price and amount.
      Clear an override to restore automatic pricing.
    </p>
  )}

</div>

        <div className="dynamic-table-wrapper">

          <table className="dynamic-invoice-table">

            <thead>

              <tr>

                {template.layout.columns.map(
                  (column) => (

                    <th key={column}>

                      {label(
                        column,
                        columnLabels[column] ??
                          column
                      )}

                    </th>

                  )
                )}

                <th className="invoice-actions">
                  Action
                </th>

              </tr>

            </thead>

            <tbody>

              {lines.map((line, index) => (

                <tr key={line.rowId}>

                  {template.layout.columns.map(
                    (column) => (

                      <td key={column}>

                        {renderCell(
                          column,
                          line,
                          index
                        )}

                      </td>

                    )
                  )}

                  <td className="invoice-actions">

                    <button
                      className="invoice-remove-button"

                      disabled={lines.length === 1}

                      onClick={() =>
                        removeLine(line.rowId)
                      }
                    >
                      Remove
                    </button>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

        <button
          className="invoice-add-button"
          onClick={addLine}
           disabled={compatibleItems.length === 0}
        >
          + Add item
        </button>

        {/* Bank below item table */}

        {template.layout.bankPosition ===
          "below" && renderBankSection()}

        {/* Quantity formula */}

        {weightBased && (

          <div className="invoice-formula-info">

            <strong>
              Quantity formula
            </strong>

            <code>
              {template.quantityFormula}
            </code>

          </div>

        )}

        {/* Backend calculation status */}

        <div
          className="invoice-calculation-status"
          aria-live="polite"
        >

          {!previewRequest && (
            <p>
              Complete all required selections
              and enter valid quantities.
            </p>
          )}

          {loading && (
            <p>Calculating invoice...</p>
          )}

          {error && (

            <pre
              className="invoice-error"
              role="alert"
            >
              {error}
            </pre>

          )}

          {result && !loading && (

            <p className="invoice-success">
              Invoice calculated successfully
            </p>

          )}

        </div>

        {/* Invoice totals */}

        <InvoiceTotals
          template={template}
          result={result}
        />

      </div>

    </section>
  );
}