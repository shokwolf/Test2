import JSZip from 'jszip';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
import * as XLSX from 'xlsx';

// Configure local Vite-bundled worker for PDF.js (works 100% offline in Windows PWA)
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

export type TextEncodingOption = 'auto' | 'utf-8' | 'windows-1256' | 'windows-1252';

export interface ExcelSheetData {
  name: string;
  rows: string[][];
}

export interface PowerPointSlideData {
  slideNumber: number;
  paragraphs: string[];
}

export interface ZipEntryInfo {
  name: string;
  size: number;
  isDir: boolean;
}

export interface ParsedDocumentPreview {
  mode: 'pdf' | 'word_html' | 'excel' | 'powerpoint' | 'image' | 'text' | 'zip' | 'unsupported';
  html?: string;
  text?: string;
  detectedEncoding?: Exclude<TextEncodingOption, 'auto'>;
  sheets?: ExcelSheetData[];
  slides?: PowerPointSlideData[];
  zipEntries?: ZipEntryInfo[];
  pdfExtractedPages?: string[];
}

export function decodeSmartBuffer(
  buffer: ArrayBuffer,
  preferred: TextEncodingOption = 'auto',
): {text: string; encoding: Exclude<TextEncodingOption, 'auto'>} {
  const bytes = new Uint8Array(buffer);

  if (preferred !== 'auto') {
    try {
      return {
        text: new TextDecoder(preferred).decode(bytes),
        encoding: preferred,
      };
    } catch {
      return {
        text: new TextDecoder('utf-8').decode(bytes),
        encoding: 'utf-8',
      };
    }
  }

  // Check BOM markers first
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return {text: new TextDecoder('utf-8').decode(bytes.subarray(3)), encoding: 'utf-8'};
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return {text: new TextDecoder('utf-16le').decode(bytes.subarray(2)), encoding: 'utf-8'};
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return {text: new TextDecoder('utf-16be').decode(bytes.subarray(2)), encoding: 'utf-8'};
  }

  // Try strict UTF-8
  try {
    const utf8Text = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
    return {text: utf8Text, encoding: 'utf-8'};
  } catch {
    // Non-UTF8 single-byte file: distinguish Arabic Windows-1256 vs Western Windows-1252
    let arabicByteScore = 0;
    let highByteCount = 0;
    const sampleLimit = Math.min(bytes.length, 8192);
    for (let i = 0; i < sampleLimit; i++) {
      const b = bytes[i];
      if (b >= 0x80) {
        highByteCount++;
        if (b >= 0xc1 && b <= 0xfa) arabicByteScore++;
      }
    }
    const chosen: Exclude<TextEncodingOption, 'auto'> =
      highByteCount > 0 && arabicByteScore / highByteCount >= 0.45
        ? 'windows-1256'
        : 'windows-1252';
    try {
      return {text: new TextDecoder(chosen).decode(bytes), encoding: chosen};
    } catch {
      return {text: new TextDecoder('utf-8').decode(bytes), encoding: 'utf-8'};
    }
  }
}

function stripRtfToText(rtf: string): string {
  // Detect RTF codepage (\ansicpg1256 for Arabic, \ansicpg1252 for Western/English)
  const cpgMatch = rtf.match(/\\ansicpg(\d+)/);
  const codepage = cpgMatch?.[1] === '1252' ? 'windows-1252' : 'windows-1256';

  const decodedHex = rtf.replace(/\\'([0-9a-fA-F]{2})/g, (_, hex: string) => {
    const code = parseInt(hex, 16);
    try {
      return new TextDecoder(codepage).decode(new Uint8Array([code]));
    } catch {
      return String.fromCharCode(code);
    }
  });
  return decodedHex
    .replace(/\\u(-?\d+)\??/g, (_, num: string) => {
      const code = parseInt(num, 10);
      return String.fromCharCode(code < 0 ? code + 65536 : code);
    })
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\line/g, '\n')
    .replace(/\\tab/g, '\t')
    .replace(/\{\\\*\\[^}]*\}/g, '')
    .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function isReadableDocChar(code: number): boolean {
  return (
    (code >= 0x0020 && code <= 0x007e) || // Printable ASCII & symbols
    (code >= 0x00a0 && code <= 0x024f) || // Latin-1 / Extended English & symbols
    (code >= 0x0600 && code <= 0x06ff) || // Arabic + Arabic-Indic digits + symbols
    (code >= 0x0750 && code <= 0x077f) || // Arabic Supplement
    (code >= 0x2000 && code <= 0x206f) || // General Punctuation
    (code >= 0xfb50 && code <= 0xfdff) || // Arabic Presentation Forms-A
    (code >= 0xfe70 && code <= 0xfeff) || // Arabic Presentation Forms-B
    code === 0x000d ||
    code === 0x000a ||
    code === 0x0009
  );
}

function extractReadableStringsFromLegacyDoc(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunks: string[] = [];
  let current = '';

  // 1. UTF-16LE runs (Arabic + English + Symbols + Numbers)
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const code = bytes[i] | (bytes[i + 1] << 8);
    if (isReadableDocChar(code)) {
      current += code === 0x000d ? '\n' : String.fromCharCode(code);
    } else {
      if (current.trim().length >= 4) {
        chunks.push(current.trim());
      }
      current = '';
    }
  }
  if (current.trim().length >= 4) chunks.push(current.trim());

  // 2. Fallback single-byte ASCII/Windows-1256 runs for older English/Arabic .doc streams
  if (chunks.length < 3) {
    let asciiRun = '';
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      if ((b >= 0x20 && b <= 0x7e) || b === 0x0d || b === 0x0a) {
        asciiRun += b === 0x0d ? '\n' : String.fromCharCode(b);
      } else {
        if (asciiRun.trim().length >= 8 && /[a-zA-Z0-9]{3,}/.test(asciiRun)) {
          chunks.push(asciiRun.trim());
        }
        asciiRun = '';
      }
    }
    if (asciiRun.trim().length >= 8 && /[a-zA-Z0-9]{3,}/.test(asciiRun)) {
      chunks.push(asciiRun.trim());
    }
  }

  return Array.from(new Set(chunks)).join('\n').slice(0, 50000);
}

export async function parseExcelBlob(
  blob: Blob,
  extension = 'xlsx',
): Promise<{
  sheets: ExcelSheetData[];
  searchText: string;
}> {
  const buffer = await blob.arrayBuffer();
  const ext = extension.toLowerCase();
  const workbook =
    ext === 'csv'
      ? XLSX.read(decodeSmartBuffer(buffer, 'auto').text, {type: 'string'})
      : XLSX.read(buffer, {type: 'array'});

  const sheets: ExcelSheetData[] = [];
  const textParts: string[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {header: 1, defval: ''});
    const rows = rawRows.map((row) =>
      Array.isArray(row) ? row.map((cell) => (cell == null ? '' : String(cell))) : [],
    );
    sheets.push({name: sheetName, rows});

    textParts.push(`[${sheetName}]`);
    for (const r of rows.slice(0, 600)) {
      const line = r.filter(Boolean).join(' ');
      if (line) textParts.push(line);
    }
  }

  return {
    sheets,
    searchText: textParts.join('\n').slice(0, 60000),
  };
}

export async function extractPdfPagesText(blob: Blob): Promise<{
  pages: string[];
  searchText: string;
}> {
  try {
    const buffer = await blob.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({data: new Uint8Array(buffer)});
    const pdf = await loadingTask.promise;
    const pages: string[] = [];
    const maxPages = Math.min(pdf.numPages, 60);
    for (let i = 1; i <= maxPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean);
      pages.push(strings.join(' '));
    }
    return {
      pages,
      searchText: pages.join('\n').slice(0, 60000),
    };
  } catch {
    return {pages: [], searchText: ''};
  }
}

export async function parsePowerPointBlob(blob: Blob): Promise<{
  slides: PowerPointSlideData[];
  searchText: string;
}> {
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const na = parseInt(a.match(/\d+/)?.[0] || '0', 10);
      const nb = parseInt(b.match(/\d+/)?.[0] || '0', 10);
      return na - nb;
    });

  const parser = new DOMParser();
  const slides: PowerPointSlideData[] = [];
  const allText: string[] = [];

  for (let i = 0; i < slideFiles.length; i++) {
    const xml = await zip.files[slideFiles[i]].async('text');
    const doc = parser.parseFromString(xml, 'application/xml');
    const pNodes = Array.from(doc.getElementsByTagName('a:p'));
    const paragraphs: string[] = [];
    for (const p of pNodes) {
      const tNodes = Array.from(p.getElementsByTagName('a:t'));
      const line = tNodes.map((n) => n.textContent || '').join('').trim();
      if (line) paragraphs.push(line);
    }
    slides.push({slideNumber: i + 1, paragraphs});
    allText.push(...paragraphs);
  }

  return {
    slides,
    searchText: allText.join('\n').slice(0, 50000),
  };
}

export async function parseOdtBlob(blob: Blob): Promise<string> {
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  const contentFile = zip.files['content.xml'];
  if (!contentFile) return '';
  const xml = await contentFile.async('text');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const pNodes = Array.from(doc.getElementsByTagName('text:p'));
  return pNodes
    .map((n) => (n.textContent || '').trim())
    .filter(Boolean)
    .join('\n');
}

export async function extractSearchableTextForAnyFile(
  blob: Blob,
  extension: string,
  mimeType: string,
): Promise<string> {
  const ext = extension.toLowerCase();
  try {
    if (ext === 'docx') {
      const res = await mammoth.extractRawText({arrayBuffer: await blob.arrayBuffer()});
      return (res.value || '').trim().slice(0, 60000);
    }
    if (ext === 'doc') {
      return extractReadableStringsFromLegacyDoc(await blob.arrayBuffer());
    }
    if (ext === 'rtf') {
      return stripRtfToText(decodeSmartBuffer(await blob.arrayBuffer(), 'windows-1252').text).slice(
        0,
        60000,
      );
    }
    if (ext === 'odt') {
      return (await parseOdtBlob(blob)).slice(0, 60000);
    }
    if (['xlsx', 'xls', 'xlsm', 'xlsb', 'csv', 'ods'].includes(ext)) {
      const res = await parseExcelBlob(blob, ext);
      return res.searchText;
    }
    if (ext === 'pptx') {
      const res = await parsePowerPointBlob(blob);
      return res.searchText;
    }
    if (ext === 'pdf' || mimeType === 'application/pdf') {
      const res = await extractPdfPagesText(blob);
      return res.searchText;
    }
    if (ext === 'zip') {
      const zip = await JSZip.loadAsync(await blob.arrayBuffer());
      return Object.keys(zip.files).join('\n').slice(0, 30000);
    }
    if (
      ['txt', 'log', 'json', 'xml', 'html', 'htm', 'md', 'eml', 'ini', 'sql'].includes(ext) ||
      mimeType.startsWith('text/')
    ) {
      return decodeSmartBuffer(await blob.arrayBuffer(), 'auto').text.slice(0, 60000);
    }
  } catch {
    return '';
  }
  return '';
}

export async function parseDocumentForPreview(
  blob: Blob,
  extension: string,
  mimeType: string,
  encoding: TextEncodingOption = 'auto',
): Promise<ParsedDocumentPreview> {
  const ext = extension.toLowerCase();

  if (ext === 'pdf' || mimeType === 'application/pdf') {
    const pdfRes = await extractPdfPagesText(blob);
    return {mode: 'pdf', pdfExtractedPages: pdfRes.pages};
  }

  if (
    ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tif', 'tiff', 'svg'].includes(ext) ||
    mimeType.startsWith('image/')
  ) {
    return {mode: 'image'};
  }

  if (['xlsx', 'xls', 'xlsm', 'xlsb', 'csv', 'ods'].includes(ext)) {
    const res = await parseExcelBlob(blob, ext);
    return {mode: 'excel', sheets: res.sheets};
  }

  if (ext === 'docx') {
    const buffer = await blob.arrayBuffer();
    const [htmlRes, rawRes] = await Promise.all([
      mammoth.convertToHtml({arrayBuffer: buffer}),
      mammoth.extractRawText({arrayBuffer: buffer}),
    ]);
    if (htmlRes.value) return {mode: 'word_html', html: htmlRes.value, text: rawRes.value};
    return {mode: 'text', text: rawRes.value};
  }

  if (ext === 'doc') {
    const text = extractReadableStringsFromLegacyDoc(await blob.arrayBuffer());
    return text ? {mode: 'text', text} : {mode: 'unsupported'};
  }

  if (ext === 'rtf') {
    const text = stripRtfToText(decodeSmartBuffer(await blob.arrayBuffer(), 'windows-1252').text);
    return {mode: 'text', text};
  }

  if (ext === 'odt') {
    const text = await parseOdtBlob(blob);
    return {mode: 'text', text};
  }

  if (ext === 'pptx') {
    const res = await parsePowerPointBlob(blob);
    return {mode: 'powerpoint', slides: res.slides};
  }

  if (ext === 'zip') {
    const zip = await JSZip.loadAsync(await blob.arrayBuffer());
    const entries: ZipEntryInfo[] = Object.values(zip.files).map((f) => ({
      name: f.name,
      size: 0,
      isDir: f.dir,
    }));
    return {mode: 'zip', zipEntries: entries};
  }

  if (
    ['txt', 'log', 'json', 'xml', 'html', 'htm', 'md', 'eml', 'ini', 'sql'].includes(ext) ||
    mimeType.startsWith('text/')
  ) {
    const buf = await blob.arrayBuffer();
    const decoded = decodeSmartBuffer(buf, encoding);
    return {mode: 'text', text: decoded.text, detectedEncoding: decoded.encoding};
  }

  return {mode: 'unsupported'};
}
