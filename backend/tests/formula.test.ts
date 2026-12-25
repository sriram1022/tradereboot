import {
  describe,
  it,
  expect
} from "vitest";

import {
  validateFormula,
  calculateFormula
} from "../src/services/formula.service";

describe("Formula validation", () => {
  it("accepts the base formula", () => {
    expect(() =>
      validateFormula(
        "cartons * kgPerCarton / 1000"
      )
    ).not.toThrow();
  });

  it("accepts a modified formula", () => {
    expect(() =>
      validateFormula(
        "cartons * (kgPerCarton - 0.5) / 1000"
      )
    ).not.toThrow();
  });

  it("rejects division by zero", () => {
    expect(() =>
      validateFormula(
        "cartons / 0"
      )
    ).toThrow();
  });

  it("rejects constant zero expressions", () => {
    expect(() =>
      validateFormula(
        "cartons / (5 - 5)"
      )
    ).toThrow();
  });

  it("rejects unknown variables", () => {
    expect(() =>
      validateFormula(
        "cartons * unknownVariable"
      )
    ).toThrow();
  });

  it("rejects invalid syntax", () => {
    expect(() =>
      validateFormula(
        "cartons * / 1000"
      )
    ).toThrow();
  });

  it("rejects JavaScript function calls", () => {
    expect(() =>
      validateFormula(
        "Math.round(cartons)"
      )
    ).toThrow();
  });
});

describe("Formula calculation", () => {
  it("calculates 28 MT", () => {
    const result = calculateFormula(
      "cartons * kgPerCarton / 1000",
      {
        cartons: 1400,
        kgPerCarton: 20
      }
    );

    expect(result.toNumber()).toBe(28);
  });

  it("calculates 27 MT", () => {
    const result = calculateFormula(
      "cartons * kgPerCarton / 1000",
      {
        cartons: 1350,
        kgPerCarton: 20
      }
    );

    expect(result.toNumber()).toBe(27);
  });

  it("calculates modified formula", () => {
    const result = calculateFormula(
      "cartons * (kgPerCarton - 0.5) / 1000",
      {
        cartons: 1400,
        kgPerCarton: 20
      }
    );

    expect(result.toNumber()).toBe(27.3);
  });

  it("rejects runtime division by zero", () => {
    expect(() =>
      calculateFormula(
        "cartons / (kgPerCarton - 20)",
        {
          cartons: 1400,
          kgPerCarton: 20
        }
      )
    ).toThrow();
  });

  it("rejects negative cartons", () => {
    expect(() =>
      calculateFormula(
        "cartons * kgPerCarton / 1000",
        {
          cartons: -100,
          kgPerCarton: 20
        }
      )
    ).toThrow();
  });

  it("rejects fractional cartons", () => {
    expect(() =>
      calculateFormula(
        "cartons * kgPerCarton / 1000",
        {
          cartons: 10.5,
          kgPerCarton: 20
        }
      )
    ).toThrow();
  });

  it("rejects negative calculated quantity", () => {
    expect(() =>
      calculateFormula(
        "cartons * (kgPerCarton - 25)",
        {
          cartons: 1400,
          kgPerCarton: 20
        }
      )
    ).toThrow();
  });
});