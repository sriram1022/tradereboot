import type {
  PublishedTemplate
} from "../types/template.types";

import type {
  InvoicePreviewResult
} from "../types/invoice.types";

import {
  formatUSD,
  getFieldLabel
} from "../utils/invoice.utils";

interface Props {
  template: PublishedTemplate;
  result: InvoicePreviewResult | null;
}

export default function InvoiceTotals({
  template,
  result
}: Props) {

  const hasDiscount =
    template.pricingId === "discount";

  return (

    <div className="dynamic-invoice-totals">

      {hasDiscount && (

        <>

          <div className="invoice-total-row">

            <span>
              {getFieldLabel(
                template,
                "subtotalUSD",
                "Subtotal"
              )}
            </span>

            <strong>
              {result
                ? formatUSD(result.subtotalUSD)
                : "—"}
            </strong>

          </div>

          <div className="invoice-total-row">

            <span>
              {getFieldLabel(
                template,
                "discountPct",
                "Discount %"
              )}
            </span>

            <strong>
              {template.discountPct}%
            </strong>

          </div>

          <div className="invoice-total-row">

            <span>
              {getFieldLabel(
                template,
                "discountUSD",
                "Discount"
              )}
            </span>

            <strong>
              {result
                ? `−${formatUSD(result.discountUSD)}`
                : "—"}
            </strong>

          </div>

        </>

      )}

      <div className="invoice-total-row final-total">

        <span>
          {getFieldLabel(
            template,
            "totalUSD",
            "Total"
          )}
        </span>

        <strong>
          {result
            ? formatUSD(result.totalUSD)
            : "—"}
        </strong>

      </div>

    </div>
  );
}