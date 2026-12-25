import api from "./api";

import type {
  InvoicePreviewInput,
  InvoicePreviewResult
} from "../types/invoice.types";

export async function calculateInvoice(
  input: InvoicePreviewInput
): Promise<InvoicePreviewResult> {

  const response =
    await api.post<InvoicePreviewResult>(
      "/preview",
      input
    );

  return response.data;
}