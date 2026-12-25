import type {
  InvoicePrintPreviewProps,
  PrintableInvoiceLine
} from "../types/print.types";

function formatMoney(value: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export default function InvoicePrintPreview({
  invoice,
  onBack
}: InvoicePrintPreviewProps) {

  const { template } = invoice;

  const fields = template.fields;

  const columns = template.layout.columns;

  const isWeightBased =
    template.quantityFormula !== null;

  function getLabel(key: string): string {
    return fields[key] ?? key;
  }

  function renderCell(
    line: PrintableInvoiceLine,
    column: string
  ) {

    switch (column) {

      case "itemId":
        return line.itemName;

      case "cartons":
        return line.cartons ?? "";

      case "kgPerCarton":
        return line.kgPerCarton ?? "";

      case "quantity":
        return isWeightBased
          ? line.quantity.toFixed(3)
          : line.quantity.toString();

      case "unitRateUSD":
        return formatMoney(line.unitRateUSD);

      case "lineAmountUSD":
        return formatMoney(line.lineAmountUSD);

      default:
        return "";
    }
  }

  function renderBankDetails() {

    return (

      <section className="print-bank-section">

        <h3>{getLabel("bankId")}</h3>

        <p>
          <strong>{invoice.bank.name}</strong>
        </p>

        {invoice.bank.beneficiary && (
          <p>
            Beneficiary: {invoice.bank.beneficiary}
          </p>
        )}

        {invoice.bank.accountNumber && (
          <p>
            Account: {invoice.bank.accountNumber}
          </p>
        )}

        {invoice.bank.address && (
          <p>
            Address: {invoice.bank.address}
          </p>
        )}

        {invoice.bank.swiftCode && (
          <p>
            SWIFT: {invoice.bank.swiftCode}
          </p>
        )}

      </section>
    );
  }

  return (

    <div className="invoice-print-container">

      <div className="print-toolbar no-print">

        <div>

          <h2>Invoice Print Preview</h2>

          <p>
            Review your invoice before printing.
          </p>

        </div>

        <div className="print-toolbar-actions">

          <button onClick={onBack}>
            Back to Invoice
          </button>

          <button
            onClick={() => window.print()}
          >
            Print / Save as PDF
          </button>

        </div>

      </div>

      <article
        id="printable-invoice"
        className="printable-invoice"
      >

        <header className="print-invoice-header">

          <h1>{template.name}</h1>

          <p>COMMERCIAL INVOICE</p>

        </header>

        <section className="print-header-grid">

          <div className="print-field">

            <span>
              {getLabel("destinationCountryId")}
            </span>

            <strong>
              {invoice.destinationCountry}
            </strong>

          </div>

          <div className="print-field">

            <span>Currency</span>

            <strong>USD</strong>

          </div>

          <div className="print-field">

            <span>
              {getLabel("loadingPortId")}
            </span>

            <strong>
              {invoice.loadingPort}
            </strong>

          </div>

          <div className="print-field">

            <span>
              {getLabel("dischargePortId")}
            </span>

            <strong>
              {invoice.dischargePort}
            </strong>

          </div>

        </section>

        {template.layout.bankPosition === "above" &&
          renderBankDetails()
        }

        <table className="print-items-table">

          <thead>

            <tr>

              {columns.map((column) => (

                <th key={column}>
                  {getLabel(column)}
                </th>

              ))}

            </tr>

          </thead>

          <tbody>

            {invoice.lines.map((line, index) => (

              <tr key={`${line.itemId}-${index}`}>

                {columns.map((column) => (

                  <td
                    key={column}
                    className={
                      column === "itemId"
                        ? "print-item-description"
                        : "print-number"
                    }
                  >

                    {renderCell(line, column)}

                  </td>

                ))}

              </tr>

            ))}

          </tbody>

        </table>

        {template.layout.bankPosition === "below" &&
          renderBankDetails()
        }

        <section className="print-totals">

          <div className="print-total-row">

            <span>Subtotal (USD)</span>

            <strong>
              {formatMoney(invoice.subtotalUSD)}
            </strong>

          </div>

          {invoice.discountPct > 0 && (

            <div className="print-total-row">

              <span>
                Discount ({invoice.discountPct}%)
              </span>

              <strong>
                -{formatMoney(invoice.discountUSD)}
              </strong>

            </div>

          )}

          <div className="print-grand-total">

            <span>{getLabel("totalUSD")}</span>

            <strong>
              USD {formatMoney(invoice.totalUSD)}
            </strong>

          </div>

        </section>

      </article>

    </div>
  );
}