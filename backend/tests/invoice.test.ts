import {
  describe,
  it,
  expect,
  vi,
  beforeEach
} from "vitest";

import Decimal from "decimal.js";

import {
  getTemplateById
} from "../src/services/template.service";

import {
  getItemById
} from "../src/services/master.service";

import {
  previewInvoice,
  roundMoney
} from "../src/services/invoice.service";

import type {
  PublishedTemplate
} from "../src/types/template.types";

vi.mock(
  "../src/services/template.service",
  () => ({
    getTemplateById: vi.fn()
  })
);

vi.mock(
  "../src/services/master.service",
  () => ({
    getCountryById: vi.fn(
      (id: string) =>
        ["AE", "OM", "EG"].includes(id)
          ? { id, name: id }
          : undefined
    ),

    getPortById: vi.fn(
      (id: string) =>
        [
          "P01", "P02", "P03",
          "P04", "P06", "P18"
        ].includes(id)
          ? { id, name: id }
          : undefined
    ),

    getBankById: vi.fn(
      (id: string) =>
        ["B01", "B02", "B03"].includes(id)
          ? { id, name: id }
          : undefined
    ),

    getItemById: vi.fn()
  })
);

const template: PublishedTemplate = {
  id: "test-template",
  name: "Calculation Test",
  fields: {},
  layout: {
    bankPosition: "below",
    columns: []
  },
  pricingId: "standard",
  discountPct: 0,
  quantityFormula: null
};

const baseRequest = {
  templateId: "test-template",
  destinationCountryId: "EG",
  loadingPortId: "P06",
  dischargePortId: "P18",
  bankId: "B03"
};

function setTemplate(
  changes: Partial<PublishedTemplate> = {}
) {
  vi.mocked(getTemplateById)
    .mockReturnValue({
      ...template,
      ...changes
    });
}

beforeEach(() => {
  vi.clearAllMocks();

  setTemplate();

  const rates: Record<string, number> = {
    I01: 4.5,
    I02: 2.5,
    I03: 25,
    I04: 12.5,
    I13: 4750,
    I14: 4200
  };

  vi.mocked(getItemById)
    .mockImplementation((id) => {

      if (rates[id] === undefined) {
        return undefined;
      }

      return {
        id,
        name: id,
        unitRateUSD: rates[id]
      };
    });
});

describe("Invoice calculation engine", () => {

  it("calculates Mira total as 740", () => {
    const result = previewInvoice({
      ...baseRequest,
      lines: [
        { itemId: "I01", quantity: 120 },
        { itemId: "I02", quantity: 80 }
      ]
    });

    expect(result.totalUSD).toBe(740);
  });

  it("recalculates Mira total as 650", () => {
    const result = previewInvoice({
      ...baseRequest,
      lines: [
        { itemId: "I01", quantity: 100 },
        { itemId: "I02", quantity: 80 }
      ]
    });

    expect(result.totalUSD).toBe(650);
  });

  it("applies Rivet 5 percent discount", () => {
    setTemplate({
      pricingId: "discount",
      discountPct: 5
    });

    const result = previewInvoice({
      ...baseRequest,
      lines: [
        { itemId: "I03", quantity: 12 },
        { itemId: "I04", quantity: 8 }
      ]
    });

    expect(result.subtotalUSD).toBe(400);
    expect(result.discountUSD).toBe(20);
    expect(result.totalUSD).toBe(380);
  });

  it("applies modified 10 percent discount", () => {
    setTemplate({
      pricingId: "discount",
      discountPct: 10
    });

    const result = previewInvoice({
      ...baseRequest,
      lines: [
        { itemId: "I03", quantity: 12 },
        { itemId: "I04", quantity: 8 }
      ]
    });

    expect(result.totalUSD).toBe(360);
  });

  it("calculates Export total as 133000", () => {
    setTemplate({
      quantityFormula:
        "cartons * kgPerCarton / 1000"
    });

    const result = previewInvoice({
      ...baseRequest,
      lines: [
        {
          itemId: "I13",
          cartons: 1400,
          kgPerCarton: 20
        }
      ]
    });

    expect(result.lines[0].quantity)
      .toBe(28);

    expect(result.totalUSD)
      .toBe(133000);
  });

  it("recalculates Export total as 128250", () => {
    setTemplate({
      quantityFormula:
        "cartons * kgPerCarton / 1000"
    });

    const result = previewInvoice({
      ...baseRequest,
      lines: [
        {
          itemId: "I13",
          cartons: 1350,
          kgPerCarton: 20
        }
      ]
    });

    expect(result.lines[0].quantity)
      .toBe(27);

    expect(result.totalUSD)
      .toBe(128250);
  });

  it("uses an imported quantity formula", () => {
    setTemplate({
      quantityFormula:
        "cartons * (kgPerCarton - 0.5) / 1000"
    });

    const result = previewInvoice({
      ...baseRequest,
      lines: [
        {
          itemId: "I13",
          cartons: 1400,
          kgPerCarton: 20
        }
      ]
    });

    expect(result.lines[0].quantity)
      .toBe(27.3);

    expect(result.totalUSD)
      .toBe(129675);
  });

  it("ignores client-provided prices and totals", () => {
    const result = previewInvoice({
      ...baseRequest,
      totalUSD: 1,
      lines: [
        {
          itemId: "I01",
          quantity: 120,
          unitRateUSD: 0.01,
          lineAmountUSD: 1
        }
      ]
    });

    expect(result.totalUSD).toBe(540);
  });

  it("rejects unknown item IDs", () => {
    expect(() =>
      previewInvoice({
        ...baseRequest,
        lines: [
          { itemId: "I999", quantity: 10 }
        ]
      })
    ).toThrow("Unknown item");
  });

  it("rejects unknown template IDs", () => {
    vi.mocked(getTemplateById)
      .mockReturnValue(undefined);

    expect(() =>
      previewInvoice({
        ...baseRequest,
        lines: [
          { itemId: "I01", quantity: 10 }
        ]
      })
    ).toThrow("Published template not found");
  });

  it("rejects negative quantity", () => {
    expect(() =>
      previewInvoice({
        ...baseRequest,
        lines: [
          { itemId: "I01", quantity: -10 }
        ]
      })
    ).toThrow();
  });

  it("rejects invalid bank ID", () => {
    expect(() =>
      previewInvoice({
        ...baseRequest,
        bankId: "B999",
        lines: [
          { itemId: "I01", quantity: 10 }
        ]
      })
    ).toThrow("Invalid bank account");
  });

  it("rejects runtime division by zero", () => {
    setTemplate({
      quantityFormula:
        "cartons / (kgPerCarton - 20)"
    });

    expect(() =>
      previewInvoice({
        ...baseRequest,
        lines: [
          {
            itemId: "I13",
            cartons: 1400,
            kgPerCarton: 20
          }
        ]
      })
    ).toThrow("Division by zero");
  });

  it("rejects incompatible item pricing units", () => {
    expect(() =>
      previewInvoice({
        ...baseRequest,
        lines: [
          { itemId: "I13", quantity: 10 }
        ]
      })
    ).toThrow("pricing unit");
  });

  it("rounds monetary values half up", () => {
    expect(
      roundMoney(
        new Decimal("10.125")
      ).toNumber()
    ).toBe(10.13);
  });

  it("rounds each line before calculating discount", () => {
    vi.mocked(getItemById)
      .mockReturnValue({
        id: "I01",
        name: "Rounding test",
        unitRateUSD: 10.125
      });

    setTemplate({
      pricingId: "discount",
      discountPct: 5
    });

    const result = previewInvoice({
      ...baseRequest,
      lines: [
        { itemId: "I01", quantity: 1 },
        { itemId: "I01", quantity: 1 }
      ]
    });

    expect(result.lines[0].lineAmountUSD)
      .toBe(10.13);

    expect(result.subtotalUSD)
      .toBe(20.26);

    expect(result.discountUSD)
      .toBe(1.01);

    expect(result.totalUSD)
      .toBe(19.25);
  });

  it("does not round quantity before multiplication", () => {
    setTemplate({
      quantityFormula:
        "cartons * kgPerCarton / 1000"
    });

    const result = previewInvoice({
      ...baseRequest,
      lines: [
        {
          itemId: "I13",
          cartons: 1,
          kgPerCarton: 20.5
        }
      ]
    });

    expect(result.lines[0].quantity)
      .toBe(0.0205);

    expect(result.totalUSD)
      .toBe(97.38);
  });

  it("rejects non-positive formula results", () => {
    setTemplate({
      quantityFormula:
        "cartons * (kgPerCarton - 25)"
    });

    expect(() =>
      previewInvoice({
        ...baseRequest,
        lines: [
          {
            itemId: "I13",
            cartons: 1400,
            kgPerCarton: 20
          }
        ]
      })
    ).toThrow();
  });

});