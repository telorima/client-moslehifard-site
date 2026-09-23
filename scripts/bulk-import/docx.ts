// scripts/bulk-import/docx.ts
/**
 * Reads the text of a .docx without a dependency.
 *
 * A .docx is a zip archive, and the body text is `word/document.xml` inside it. This file
 * reads the zip's central directory, inflates that one entry with `node:zlib`, and walks the
 * XML for paragraphs and table rows in document order.
 *
 * Only what a spec sheet needs is handled: stored and deflated entries (the two methods Word
 * writes), paragraphs, tabs, line breaks, and tables. A two-cell table row whose first cell
 * has no colon is read as `label: value`, so a sheet laid out as a table parses the same way
 * as one written as `Label: value` lines.
 */
import { readFile } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

/** Every entry of a zip archive, by name, inflated on demand. */
function readZipEntry(zip: Buffer, wanted: string): Buffer | null {
  // The end-of-central-directory record sits in the last 22 bytes plus an optional comment
  // of up to 64 KB, so scan backwards from the end for its signature.
  let eocd = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 22 - 0xffff); i--) {
    if (zip.readUInt32LE(i) === EOCD_SIGNATURE) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('not a zip archive (no end-of-central-directory record)');

  const entries = zip.readUInt16LE(eocd + 10);
  let offset = zip.readUInt32LE(eocd + 16);

  for (let n = 0; n < entries; n++) {
    if (zip.readUInt32LE(offset) !== CENTRAL_SIGNATURE) throw new Error('corrupt zip directory');
    const method = zip.readUInt16LE(offset + 10);
    const compressedSize = zip.readUInt32LE(offset + 20);
    const nameLength = zip.readUInt16LE(offset + 28);
    const extraLength = zip.readUInt16LE(offset + 30);
    const commentLength = zip.readUInt16LE(offset + 32);
    const localOffset = zip.readUInt32LE(offset + 42);
    const name = zip.toString('utf8', offset + 46, offset + 46 + nameLength);
    offset += 46 + nameLength + extraLength + commentLength;

    if (name !== wanted) continue;

    if (zip.readUInt32LE(localOffset) !== LOCAL_SIGNATURE) throw new Error('corrupt zip entry');
    const localName = zip.readUInt16LE(localOffset + 26);
    const localExtra = zip.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + localName + localExtra;
    const data = zip.subarray(start, start + compressedSize);

    if (method === 0) return Buffer.from(data);
    if (method === 8) return inflateRawSync(data);
    throw new Error(`unsupported zip compression method ${method}`);
  }
  return null;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/** The visible text of one `<w:p>`: runs, tabs and breaks. */
function paragraphText(xml: string): string {
  let out = '';
  const token = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:(?:br|cr)(?:\s[^>]*)?\/>/g;
  for (const match of xml.matchAll(token)) {
    if (match[1] !== undefined) out += decodeEntities(match[1]);
    else if (match[0].startsWith('<w:tab')) out += '\t';
    else out += '\n';
  }
  return out;
}

function tableLines(xml: string): string[] {
  const lines: string[] = [];
  for (const row of xml.match(/<w:tr[\s>][\s\S]*?<\/w:tr>/g) ?? []) {
    const cells = (row.match(/<w:tc[\s>][\s\S]*?<\/w:tc>/g) ?? []).map(cell =>
      (cell.match(/<w:p[\s>][\s\S]*?<\/w:p>/g) ?? []).map(paragraphText).join(' ').trim(),
    );
    const [label, value, ...rest] = cells;
    if (cells.length === 2 && label && !/[:：]/.test(label)) lines.push(`${label}: ${value ?? ''}`);
    else if (cells.length > 0) lines.push([label, value, ...rest].filter(Boolean).join('\t'));
  }
  return lines;
}

/**
 * The document's lines in order — one per paragraph, one per table row. Empty paragraphs
 * are kept as `''` so a caller can tell sections apart if it wants to.
 */
export async function readDocxLines(filePath: string): Promise<string[]> {
  const zip = await readFile(filePath);
  const document = readZipEntry(zip, 'word/document.xml');
  if (!document) throw new Error('word/document.xml is missing — is this really a .docx?');

  const xml = document.toString('utf8');
  const lines: string[] = [];
  const block = /<w:tbl>[\s\S]*?<\/w:tbl>|<w:p[\s>][\s\S]*?<\/w:p>/g;
  for (const match of xml.matchAll(block)) {
    if (match[0].startsWith('<w:tbl>')) lines.push(...tableLines(match[0]));
    else lines.push(...paragraphText(match[0]).split('\n'));
  }
  return lines;
}
