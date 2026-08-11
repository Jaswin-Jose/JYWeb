"use client";

/**
 * Converts a PDF into web-ready page images **in the admin's own browser**.
 *
 * Why here and not on the server: rasterising a 30-page book takes far longer
 * than Vercel's function timeout allows, and uploading the raw PDF instead
 * would mean every reader downloads ~28 MB and burns the Supabase egress
 * budget. Doing it client-side costs no server compute, has no timeout, and
 * uploads only the finished ~200 KB pages.
 *
 * This mirrors scripts/build-books.sh exactly, including splitting landscape
 * two-page spreads down the gutter, so uploaded books look identical to the
 * ones compiled at build time.
 */

/** Each finished page ends up this wide. */
const PAGE_WIDTH = 1400;
const QUALITY = 0.78;

export type ConvertProgress = {
  stage: "loading" | "rendering" | "done";
  page: number;
  totalPdfPages: number;
  producedPages: number;
};

export type ConvertedPage = { blob: Blob; index: number };

export type ConvertResult = {
  pages: ConvertedPage[];
  /** width / height of one finished page. */
  aspect: number;
};

async function getPdfjs() {
  // Loaded lazily so the ~1 MB library never reaches readers — only admins
  // who actually open the upload form pay for it.
  const pdfjs = await import("pdfjs-dist");
  // Served from public/, put there by scripts/copy-pdf-worker.mjs. A literal
  // path behaves the same in dev and production, unlike a bundler-rewritten
  // `new URL(..., import.meta.url)`.
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  return pdfjs;
}

function canvasToWebp(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error("The browser could not encode a page image.")),
      "image/webp",
      QUALITY,
    );
  });
}

export async function pdfToPageImages(
  file: File,
  onProgress?: (p: ConvertProgress) => void,
): Promise<ConvertResult> {
  const pdfjs = await getPdfjs();

  onProgress?.({
    stage: "loading",
    page: 0,
    totalPdfPages: 0,
    producedPages: 0,
  });

  const data = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data }).promise;

  const pages: ConvertedPage[] = [];
  let aspect = 0;
  let produced = 0;

  for (let n = 1; n <= pdf.numPages; n++) {
    onProgress?.({
      stage: "rendering",
      page: n,
      totalPdfPages: pdf.numPages,
      producedPages: produced,
    });

    const page = await pdf.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const isSpread = base.width > base.height;

    // Render spreads at double width so each half still lands at PAGE_WIDTH.
    const targetWidth = isSpread ? PAGE_WIDTH * 2 : PAGE_WIDTH;
    const viewport = page.getViewport({ scale: targetWidth / base.width });

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not get a 2D canvas context.");

    // Scanned pages can have transparent margins; a white ground keeps them
    // from turning black once encoded.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvas, canvasContext: context, viewport }).promise;

    if (isSpread) {
      const half = Math.floor(canvas.width / 2);
      for (const side of [0, 1]) {
        const slice = document.createElement("canvas");
        slice.width = half;
        slice.height = canvas.height;
        slice
          .getContext("2d")!
          .drawImage(canvas, side * half, 0, half, canvas.height, 0, 0, half, canvas.height);

        pages.push({ blob: await canvasToWebp(slice), index: produced++ });
        if (!aspect) aspect = half / canvas.height;
      }
    } else {
      pages.push({ blob: await canvasToWebp(canvas), index: produced++ });
    }

    page.cleanup();
  }

  // A book of only portrait pages (no spreads) takes its ratio from page one.
  if (!aspect) {
    const first = await pdf.getPage(1);
    const v = first.getViewport({ scale: 1 });
    aspect = v.width / v.height;
  }

  onProgress?.({
    stage: "done",
    page: pdf.numPages,
    totalPdfPages: pdf.numPages,
    producedPages: produced,
  });

  return { pages, aspect };
}
