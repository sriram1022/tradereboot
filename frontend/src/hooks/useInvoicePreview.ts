import {
  useEffect,
  useState
} from "react";

import axios from "axios";

import {
  calculateInvoice
} from "../services/invoice.service";

import type {
  InvoicePreviewInput,
  InvoicePreviewResult
} from "../types/invoice.types";

interface PreviewState {
  requestKey: string;
  result: InvoicePreviewResult | null;
  error: string;
  loading: boolean;
}

function getErrorMessage(
  error: unknown
): string {

  if (axios.isAxiosError(error)) {

    const data = error.response?.data;

    if (Array.isArray(data?.errors)) {

      return data.errors.map(
        (item: {
          field: string;
          message: string;
        }) =>
          `${item.field}: ${item.message}`
      ).join("\n");
    }

    return data?.message ??
      error.message;
  }

  return error instanceof Error
    ? error.message
    : "Unable to calculate invoice";
}

export function useInvoicePreview(
  request: InvoicePreviewInput | null
) {

  const requestKey = request
    ? JSON.stringify(request)
    : "";

  const [state, setState] =
    useState<PreviewState>({
      requestKey: "",
      result: null,
      error: "",
      loading: false
    });

  useEffect(() => {

    if (!requestKey) {
      return;
    }

    let active = true;

    const timer = window.setTimeout(
      async () => {

        setState({
          requestKey,
          result: null,
          error: "",
          loading: true
        });

        try {

          const input = JSON.parse(
            requestKey
          ) as InvoicePreviewInput;

          const response = await calculateInvoice(
            input
          );

          if (active) {
            setState({
              requestKey,
              result: response,
              error: "",
              loading: false
            });
          }

        } catch (error) {

          if (active) {
            setState({
              requestKey,
              result: null,
              error: getErrorMessage(error),
              loading: false
            });
          }
        }

      },
      350
    );

    return () => {
      active = false;
      window.clearTimeout(timer);
    };

  }, [requestKey]);

  if (!requestKey) {

    return {
      result: null,
      error: "",
      loading: false
    };
  }

  if (state.requestKey !== requestKey) {

    return {
      result: null,
      error: "",
      loading: true
    };
  }

  return {
    result: state.result,
    error: state.error,
    loading: state.loading
  };
}