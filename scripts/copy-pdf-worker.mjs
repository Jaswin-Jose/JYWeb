/**
 * Copies pdf.js's worker into public/ so the browser can load it from a
 * stable URL.
 *
 * The alternative — `new URL('pdfjs-dist/build/pdf.worker.min.mjs',
 * import.meta.url)` — depends on the bundler rewriting that URL, which
 * behaves differently across webpack, Turbopack and dev vs production. A
 * plain file in public/ works identically everywhere.
 *
 * Runs automatically before `dev` and `build`, so the copy can never drift
 * from the installed pdfjs-dist version. The copy is gitignored.
 */
import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);

try {
  const pdfjsEntry = require.resolve("pdfjs-dist/package.json");
  const source = join(dirname(pdfjsEntry), "build", "pdf.worker.min.mjs");
  const target = join(process.cwd(), "public", "pdf.worker.min.mjs");

  await mkdir(dirname(target), { recursive: true });
  await copyFile(source, target);
  console.log("pdf.js worker → public/pdf.worker.min.mjs");
} catch (error) {
  // The books admin page is the only thing that needs this; failing the whole
  // build over it would be disproportionate.
  console.warn(
    "Could not copy the pdf.js worker — book uploads will not work.",
    error.message,
  );
}
