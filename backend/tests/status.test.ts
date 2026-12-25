import {
  describe,
  it,
  expect
} from "vitest";

const BASE_URL =
  "http://127.0.0.1:3000";

describe("Backend status API", () => {

  it("returns HTTP 200", async () => {

    const response = await fetch(
      `${BASE_URL}/api/status`
    );

    expect(response.status).toBe(200);
  });

  it("returns a non-empty boot ID", async () => {

    const response = await fetch(
      `${BASE_URL}/api/status`
    );

    const data = await response.json();

    expect(typeof data.bootId).toBe("string");

    expect(data.bootId.length)
      .toBeGreaterThan(0);
  });

  it("keeps the boot ID stable", async () => {

    const firstResponse = await fetch(
      `${BASE_URL}/api/status`
    );

    const secondResponse = await fetch(
      `${BASE_URL}/api/status`
    );

    const first = await firstResponse.json();

    const second = await secondResponse.json();

    expect(first.bootId).toBe(second.bootId);
  });

});