/// <reference types="vite/client" />

import {
  createWorker,
  PSM
} from "tesseract.js";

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

GlobalWorkerOptions.workerSrc = workerUrl;

export async function extractScannedPdf(
  file: File,
  onProgress?: (message: string) => void
): Promise<ExtractedPdf> {

  if (!file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Please select a PDF file");
  }

  if (file.size > 20 * 1024 * 1024) {
    throw new Error("PDF must be smaller than 20 MB");
  }

  const arrayBuffer = await file.arrayBuffer();

  const loadingTask = getDocument({
    data: new Uint8Array(arrayBuffer)
  });

  let worker:
    Awaited<ReturnType<typeof createWorker>>
    | undefined;

  const blocks: PdfTextBlock[] = [];

  const scale = 2.5;

  try {

    const pdf = await loadingTask.promise;

    if (pdf.numPages > 20) {
      throw new Error(
        "PDF must contain at most 20 pages"
      );
    }

    onProgress?.("Initialising local OCR engine...");

    worker = await createWorker(
      "eng",
      1,
      {
        workerPath: "/ocr/worker.min.js",
        corePath: "/ocr",
        langPath: "/ocr",
        workerBlobURL: false,
        gzip: true,

        logger: (message) => {

          if (
            message.status === "recognizing text"
          ) {

            onProgress?.(
              `Recognising text: ${
                Math.round(message.progress * 100)
              }%`
            );

          } else {

            onProgress?.(message.status);

          }
        }
      }
    );

    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SPARSE_TEXT
    });

    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {

      onProgress?.(
        `Processing page ${pageNumber} of ${pdf.numPages}`
      );

      const page = await pdf.getPage(pageNumber);

      const viewport = page.getViewport({
        scale
      });

      const canvas =
        document.createElement("canvas");

      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error(
          "Unable to create PDF canvas"
        );
      }

      try {

        await page.render({
          canvas,
          canvasContext: context,
          viewport
        }).promise;

        const result = await worker.recognize(
          canvas,
          {},
          {
            blocks: true
          }
        );

        let wordIndex = 0;

        for (const block of result.data.blocks ?? []) {

          for (const paragraph of block.paragraphs) {

            for (const line of paragraph.lines) {

              for (const word of line.words) {

                const text = word.text.trim();

                if (!text) {
                  continue;
                }

                blocks.push({

                  id: `ocr-${pageNumber}-${wordIndex++}`,

                  text,

                  page: pageNumber,

                  x: word.bbox.x0 / scale,

                  y: word.bbox.y1 / scale,

                  width:
                    (word.bbox.x1 - word.bbox.x0) / scale,

                  height:
                    (word.bbox.y1 - word.bbox.y0) / scale,

                  confidence: word.confidence
                });
              }
            }
          }
        }

      } finally {

        canvas.width = 0;
        canvas.height = 0;

        page.cleanup();

      }
    }

    if (blocks.length === 0) {
      throw new Error(
        "OCR could not recognise text in this PDF"
      );
    }

    onProgress?.("OCR completed successfully");

    return {
      fileName: file.name,
      pageCount: pdf.numPages,
      blocks,
      extractionMethod: "ocr"
    };

  } finally {

    try {

      if (worker) {
        await worker.terminate();
      }

    } finally {

      await loadingTask.destroy();

    }
  }
}