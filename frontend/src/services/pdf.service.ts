import { extractScannedPdf } from "./ocr.service";

import {
  recogniseLabels,
  fetchRecognitionMasters
} from "./recognition.service";


import {
  getDocument,
  GlobalWorkerOptions
} from "pdfjs-dist";

import workerUrl
  from "pdfjs-dist/build/pdf.worker.min.mjs?url";

import type {
  ExtractedPdf,
  PdfTextBlock
} from "../types/pdf.types";

// Bundle PDF.js worker locally
GlobalWorkerOptions.workerSrc = workerUrl;

export async function extractPdfText(
  file: File
): Promise<ExtractedPdf> {

  if (
    !file.name.toLowerCase().endsWith(".pdf")
  ) {
    throw new Error(
      "Please select a PDF file"
    );
  }

  if (file.size > 20 * 1024 * 1024) {
    throw new Error(
      "PDF must be smaller than 20 MB"
    );
  }

  const arrayBuffer =
    await file.arrayBuffer();

  const loadingTask = getDocument({
  data: new Uint8Array(arrayBuffer)
});

  try {

    const pdf =
      await loadingTask.promise;

    if (pdf.numPages > 20) {
      throw new Error(
        "PDF must contain at most 20 pages"
      );
    }

    const blocks: PdfTextBlock[] = [];

    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {

      const page =
        await pdf.getPage(pageNumber);

      const viewport =
        page.getViewport({ scale: 1 });

      const content =
        await page.getTextContent();

      for (
        let index = 0;
        index < content.items.length;
        index++
      ) {

        const item =
          content.items[index];

        if (!("str" in item)) {
          continue;
        }

        const text = item.str.trim();

        if (!text) {
          continue;
        }

        const [
          x,
          y
        ] = viewport.convertToViewportPoint(
          item.transform[4],
          item.transform[5]
        );

        blocks.push({

          id: `${pageNumber}-${index}`,

          text,

          page: pageNumber,

          x,

          y,

          width: item.width,

          height: item.height
        });
      }
    }

    return {
      fileName: file.name,
      pageCount: pdf.numPages,
      blocks
    };

  } finally {

    await loadingTask.destroy();

  }
}

export async function extractInvoicePdf(
  file: File,
  onProgress?: (message: string) => void
): Promise<ExtractedPdf> {

  onProgress?.("Checking digital PDF text...");

  const digital = await extractPdfText(file);

  const masters = await fetchRecognitionMasters();

  const recognised = recogniseLabels(
    digital,
    masters.aliases,
    masters.fields
  );

  const dropdownKeys = [
    "destinationCountryId",
    "loadingPortId",
    "dischargePortId",
    "bankId",
    "itemId"
  ];

  const matched = new Set(
    recognised
      .filter(
        (label) =>
          label.fieldKey !== null &&
          dropdownKeys.includes(label.fieldKey)
      )
      .map((label) => label.fieldKey)
  );

  if (
    digital.blocks.length > 0 &&
    matched.size === 5
  ) {

    onProgress?.(
      "Digital PDF detected"
    );

    return {
      ...digital,
      extractionMethod: "digital"
    };
  }

  onProgress?.(
    "Insufficient digital labels. Starting OCR..."
  );

  return extractScannedPdf(
    file,
    onProgress
  );
}