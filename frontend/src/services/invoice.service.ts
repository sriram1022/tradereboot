import api from "./api";

import type {
  InvoicePreviewInput,
  InvoicePreviewResult
} from "../types/invoice.types";

export async function calculateInvoice(
  input: InvoicePreviewInput
): Promise<InvoicePreviewResult> {

  const endpoint =
    input.overrides !== undefined
      ? "/preview/manual"
      : "/preview";

  const response =
    await api.post<InvoicePreviewResult>(
      endpoint,
      input
    );

  return response.data;
}