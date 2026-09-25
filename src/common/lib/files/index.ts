// src/common/lib/files/index.ts
/**
 * Pure byte-level work on stored files that are not images: which part of a file a request
 * asks for (prompt 26), and what an uploaded video is (prompt 26). Prompt 27 adds the PDF
 * sniff here, which is why these are not in `lib/images`.
 *
 * SERVER-SAFE BY CONTRACT, like `common/lib/images`: nothing here touches `node:fs`,
 * `next/*` or `process.env`. The module that does is `common/services/upload-store.ts`.
 */
export { parseByteRange, type ByteRangeDecision } from './range';
export { sniffVideo, VIDEO_SNIFF_BYTES, type SniffedVideo } from './sniff';
