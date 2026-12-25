import {
  describe,
  it,
  expect,
  beforeAll
} from "vitest";

const BASE_URL =
  "http://127.0.0.1:3000";

interface TestTemplate {
  id: string;
  name: string;
  pricingId: string;
  discountPct: number;
  quantityFormula: string | null;
}

let templates: TestTemplate[] = [];

let exportTemplate: TestTemplate;

beforeAll(async () => {

  const response = await fetch(
    `${BASE_URL}/api/templates`
  );

  expect(response.status).toBe(200);

  templates = await response.json();

  const found = templates.find(
  (template) =>
    template.name === "Sample Export Invoice" &&
    template.quantityFormula?.replace(/\s+/g, "") ===
      "cartons*kgPerCarton/1000" &&
    template.pricingId === "standard" &&
    template.discountPct === 0
);

  if (!found) {
    throw new Error(
      "Publish the original scanned export template before running tests."
    );
  }

  exportTemplate = found;
});

async function preview(
  cartons: number,
  kgPerCarton: number,
  itemId = "I13"
) {

  return fetch(`${BASE_URL}/api/preview`, {

    method: "POST",

    headers: {
      "Content-Type": "application/json"
    },

    body: JSON.stringify({

      templateId: exportTemplate.id,

      destinationCountryId: "EG",

      loadingPortId: "P06",

      dischargePortId: "P18",

      bankId: "B03",

      lines: [
        {
          itemId,
          cartons,
          kgPerCarton
        }
      ]

    })

  });
}

describe("Published templates", () => {

  it("returns published templates", () => {

    expect(Array.isArray(templates)).toBe(true);

    expect(templates.length).toBeGreaterThan(0);

  });

  it("assigns unique template IDs", () => {

    const ids = templates.map(
      (template) => template.id
    );

    expect(new Set(ids).size)
      .toBe(ids.length);

  });

});

describe("Weight-based invoice calculation", () => {

  it("calculates 1400 cartons correctly", async () => {

    const response = await preview(1400, 20);

    expect(response.status).toBe(200);

    const result = await response.json();

    expect(result.lines[0].quantity).toBe(28);

    expect(result.lines[0].unitRateUSD).toBe(4750);

    expect(result.lines[0].lineAmountUSD)
      .toBe(133000);

    expect(result.totalUSD).toBe(133000);

  });

  it("recalculates 1350 cartons correctly", async () => {

    const response = await preview(1350, 20);

    expect(response.status).toBe(200);

    const result = await response.json();

    expect(result.lines[0].quantity).toBe(27);

    expect(result.totalUSD).toBe(128250);

  });

  it("accepts fractional kg per carton", async () => {

    const response = await preview(1400, 20.5);

    expect(response.status).toBe(200);

    const result = await response.json();

    expect(result.lines[0].quantity).toBe(28.7);

    expect(result.totalUSD).toBe(136325);

  });

  it("rejects zero cartons", async () => {

    const response = await preview(0, 20);

    expect([400, 422])
      .toContain(response.status);

  });

  it("rejects negative cartons", async () => {

    const response = await preview(-100, 20);

    expect([400, 422])
      .toContain(response.status);

  });

  it("rejects fractional cartons", async () => {

    const response = await preview(10.5, 20);

    expect([400, 422])
      .toContain(response.status);

  });

  it("rejects zero weight", async () => {

    const response = await preview(1400, 0);

    expect([400, 422])
      .toContain(response.status);

  });

  it("rejects negative weight", async () => {

    const response = await preview(1400, -20);

    expect([400, 422])
      .toContain(response.status);

  });

  it("rejects unknown item IDs", async () => {

    const response = await preview(
      1400,
      20,
      "INVALID_ITEM"
    );

    expect([400, 422])
      .toContain(response.status);

  });

});