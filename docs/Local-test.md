# TradeReboot local test

The review runs on your laptop. Start the compiled frontend and one backend process before the demo. Use a single local origin such as `http://127.0.0.1:3000`. Supply the actual address, the absolute path of the static frontend build folder and the start command. Disable hot reload and file watchers. Store uploaded files, templates, logs and invoice data outside that folder.

## What we will do

1. We will give you a name for a new template. Upload the scan. Show the recognised labels and their locations before correcting mistakes. A split view, highlights or a simple list of source labels is fine.
2. Publish and open an invoice immediately. Leave the tab open throughout. Show the page load identifier somewhere unobtrusive, for example the value of `performance.timeOrigin`. It must stay the same through publishing, importing and previewing. Normal React updates are expected.
3. We will read your published JSON from the API, remove its ID and change its name, one field label, the bank position and the formula. Provide an **Import JSON** action that validates this file and publishes it as a new template with its own ID. Template names and numeric constants will vary.
4. We will compare both templates in the UI, server response and print preview. We will also try an invalid formula. Explain a rejection in the UI and keep valid versions intact.
5. Only after these checks will we refresh. Reopen both templates from persistent local storage. For a separate persistence check, we may stop and start the server and confirm both are still available.

## Data

Use either `data/masters.sqlite` or `data/masters.json`. Both contain the same seven tables. The optional SQLite command `sqlite3 demo.sqlite < data/seed.sql` creates a fresh copy in an empty database. TradeReboot-Fields.xlsx documents the fields. It also contains an example you can edit. No Excel import is needed.

Match PDF labels through the aliases and fields tables. Save an invoice’s selected IDs separately from the template. Both Harbour Bank accounts must remain distinguishable, including the one ending 0396. The samples use USD. P06 is Nhava Sheva, P18 is Alexandria and EG is Egypt. Use mock bank B03 for the scan. Its real account information was removed.

Both digital PDFs must attach all five selectors automatically. Keep the relative order of the item columns, the bank position and the main sections. For the scan, use OCR or vision on the uploaded page. Show evidence of at least three correctly recognised dropdown labels and map them automatically. Let users confirm the remaining fields and set the weight formula. A missing or ambiguous required field must block publishing until resolved. A scan cannot establish a pricing policy on its own.

## Local API for the review

Use JSON. Successful checks below return HTTP 200. The frontend and test endpoints must read the same stored records and use the same calculation logic.

### GET /api/status

Return `{"bootId":"a-random-process-id"}`. Generate a fresh unpredictable string once when the backend starts. Keep it in memory for that process. Never persist it or generate it per request.

### GET /api/templates

Return a JSON array of published template objects including their definitions. Use the shape below. You may add fields, groups, positions and other data to describe your actual layout. Import must accept the same shape without an ID. Changing a printed label must preserve its field key. Use the supplied spelling for field keys and formula variables. Save the base expression as shown, allowing differences in whitespace. Do not select hardcoded layouts by client name, filename or file fingerprint.

```json
{
  "id": "server-assigned-string",
  "name": "Sample export",
  "fields": {
    "destinationCountryId": "Country of Final Destination",
    "loadingPortId": "Port of Loading",
    "dischargePortId": "Port of Discharge",
    "bankId": "Bank Name",
    "itemId": "Description of Goods",
    "cartons": "No. of cartons",
    "kgPerCarton": "Kg per carton",
    "quantity": "Quantity (MT)",
    "unitRateUSD": "Rate",
    "lineAmountUSD": "Amount",
    "totalUSD": "Total"
  },
  "layout": {
    "bankPosition": "below",
    "columns": ["itemId", "cartons", "kgPerCarton", "quantity", "unitRateUSD", "lineAmountUSD"]
  },
  "pricingId": "standard",
  "discountPct": 0,
  "quantityFormula": "cartons * kgPerCarton / 1000"
}
```

The example documents the interface. Generate the draft from the upload. Do not return this object for every file. Use `above` or `below` relative to the items. For invoices priced by unit, omit cartons and kgPerCarton from the layout, set quantityFormula to null and take quantity from user input. Use pricingId `discount` and discountPct 5 for a 5% deduction on Rivet.

### POST /api/preview

Resolve the stored template using templateId. Look up the unit rate from the item ID on the server. Ignore any submitted totalUSD and recalculate it. The verifier sends one or more lines.

Request example

```json
{
  "templateId": "server-assigned-string",
  "destinationCountryId": "EG",
  "loadingPortId": "P06",
  "dischargePortId": "P18",
  "bankId": "B03",
  "lines": [{"itemId":"I13","cartons":1400,"kgPerCarton":20}]
}
```

Required response fields

```json
{
  "lines": [{"quantity":28,"unitRateUSD":4750,"lineAmountUSD":133000}],
  "totalUSD":133000
}
```

Use JSON numbers. For unit-based lines, send itemId and quantity. I13 and I14 are priced per metric tonne at USD 4,750 and 4,200 respectively. Other items are priced by unit.

## Formula and input rules

- For the original scan, save the exact expression above. A new client may change the arithmetic, for example to deduct packaging weight before converting kilograms into tonnes. Accept arithmetic using cartons, kgPerCarton, numeric constants, parentheses and +, -, * and /. Keep the expression text in the JSON. No general spreadsheet engine is required.
- Parse only the allowed expression grammar. Never run uploaded code, JSX, scripts, eval or Function. Reject unknown names and invalid syntax. Reject division by zero, including a constant zero divisor at import. Do not silently fall back to a default formula.
- Require positive whole cartons or unit counts. Kg per carton may be fractional. Reject unknown IDs, non-finite values, zero or negative calculated quantities and discount rates outside 0–100%. For invalid preview input return HTTP 400 or 422 with a useful message.
- Calculate each line from unrounded quantity × rate. Round each amount to cents, half up. Sum the rounded lines, round any discount to cents and subtract it once. Format tonnes to three decimal places in the preview.
- Keep the original intact when importing a copy. Do not allow invoice values, old signatures or the source page to become the template background.

## Reference checks

| File | Enter | Expected result |
| --- | --- | --- |
| 01-Mira.pdf | I01 × 120 and I02 × 80 | USD 740.00. Reduce the first quantity to 100 for USD 650.00. |
| 02-Rivet.pdf | I03 × 12 and I04 × 8 | USD 400.00 before discount. At 5% the total is USD 380.00. At 10% it is USD 360.00. |
| 03-Export-Scan.pdf | I13, 1,400 cartons, 20 kg each | 28.000 MT and USD 133,000.00. At 1,350 cartons the result is 27.000 MT and USD 128,250.00. |

The scanned invoice shows 28.840 MT gross and 28.000 MT net. Only net weight is used for the base price. You can omit stamps, dates, identifiers and other unassessed fields. The scan has been redacted. Do not send it to an external service without permission. Use the supplied training copy only.

## Handover

Include a README, source and lockfile, one exported template, test commands and a short list of known gaps. Include tests for a changed formula, an invalid input and a saved template reopened after a restart. Describe how the existing TradeReboot portal would load this template and keep an issued invoice unchanged after a later template edit. The local exercise does not require deployment to TradeReboot.

