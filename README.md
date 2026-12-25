# TradeReboot - Dynamic Invoice Template Builder

## Project Overview

TradeReboot is a local invoice template generation
application that extracts invoice labels from digital
and scanned PDFs, maps them to master data fields,
and generates reusable invoice templates.

The application supports dynamic invoice generation,
server-side pricing, safe arithmetic formulas,
JSON import/export and printable invoice previews.

## Technology Stack

- React
- TypeScript
- Vite
- Node.js
- Express
- SQLite / supplied master data
- PDF.js
- Tesseract.js
- Decimal.js
- Vitest

## Installation

Install frontend dependencies:

    cd frontend
    npm ci

Install backend dependencies:

    cd ../backend
    npm ci

## Development Mode

Start the backend:

    cd backend
    npm run dev

Start the frontend in another terminal:

    cd frontend
    npm run dev

Frontend development URL:

    http://localhost:5173

## Production Build

Build the frontend:

    cd frontend
    npm run build

Build the backend:

    cd ../backend
    npm run build

Start the application:

    npm start

## Assessment Environment

Application URL:

    http://127.0.0.1:3000

Static frontend build directory:

    D:\crio\tradereboot\frontend\dist

Backend working directory:

    D:\crio\tradereboot\backend

Backend start command:

    npm start

The production application uses a single Express
process to serve both the compiled frontend
and backend APIs.

No development watchers or hot reload are used.

## PDF Processing

Digital PDFs are processed using PDF.js text
extraction with positional information.

Scanned PDFs are rendered and processed using
local Tesseract OCR.

Recognised labels are mapped to canonical fields
using master data aliases.

Users review missing or ambiguous mappings
before publishing a template.

## Template Management

Published templates have server-generated IDs.

Templates store:

- Printed field labels
- Canonical field mappings
- Item column order
- Bank position
- Pricing policy
- Discount percentage
- Quantity formula

JSON import validates the submitted definition
and creates a new published template ID.

The original template remains unchanged.

## Calculation Engine

Invoice calculations are performed on the backend.

Item rates are resolved from master data.

Weight-based quantity uses a validated arithmetic
formula, for example:

    cartons * kgPerCarton / 1000

Submitted totals are not trusted.

Invalid formulas and invoice inputs are rejected.

Line amounts are rounded to two decimal places.
Discount is applied once to the subtotal.

## API Endpoints

GET /api/status

Returns the current backend process boot ID.

GET /api/templates

Returns published template definitions.

POST /api/preview

Calculates an invoice using a stored template
and selected master data values.

## Testing

Start the backend on port 3000.

In a separate terminal:

    cd backend
    npm test

The test suite covers formula validation,
invoice calculation, status API and preview API.

Preview integration tests require a published
standard weight-based test template.

## Reference Calculations

Mira:

    I01 x 120 and I02 x 80 = USD 740

Rivet:

    Subtotal USD 400
    Discount 5%
    Total USD 380

Export Scan:

    1400 cartons x 20 kg = 28 MT
    28 x 4750 = USD 133000

## Persistence

Published template definitions are stored locally
and can be reopened after browser refresh
and backend restart.

## Future Portal Integration

A future portal can retrieve published templates
through the template API and render invoice forms
using their canonical field definitions.

An issued invoice should store an immutable
snapshot of the template, selected master data
values, calculated line amounts and final total.

Later template changes must not modify
previously issued invoices.

## Known Limitations

OCR accuracy depends on scan quality.

Ambiguous or missing labels require user review.

Scanned invoice pricing rules require explicit
user confirmation.

The application preserves relevant invoice layout
and field order rather than reproducing every
visual detail of the source PDF.

Portal deployment is outside the current scope.

## Data Privacy

Only the supplied training documents and local
master data are used.

PDF extraction and OCR are performed locally.