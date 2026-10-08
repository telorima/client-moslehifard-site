// src/common/lib/files/index.ts
/**
 * Pure byte-level work on stored files that are not images: which part of a file a request
 * asks for (prompt 26), what an uploaded video is (prompt 26), and whether an upload is a PDF
 * (prompt 27) — which is why these are not in `lib/images`.
 *
 * SERVER-SAFE BY CONTRACT, like `common/lib/images`: nothing here touches `node:fs`,
 * `next/*` or `process.env`. The module that does is `common/services/upload-store.ts`.
 */
export { parseByteRange, type ByteRangeDecision } from './range';
export {
  PDF_SNIFF_BYTES,
  sniffPdf,
  sniffVideo,
  VIDEO_SNIFF_BYTES,
  type SniffedPdf,
  type SniffedVideo,
} from './sniff';
