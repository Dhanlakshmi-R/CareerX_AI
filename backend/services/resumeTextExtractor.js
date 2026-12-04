import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import AppError from '../utils/AppError.js';
import { LIMITS } from '../config/scoring.js';

export const SUPPORTED_TYPES = Object.freeze({
  pdf: { extension: 'pdf', mime: 'application/pdf' },
  docx: {
    extension: 'docx',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  },
});

const PDF_HEADER = Buffer.from('%PDF-', 'ascii');
const ZIP_HEADER = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

export const sanitizeDisplayFileName = (name = '') =>
  String(name)
    .replace(/^.*[\\/]/, '')
    .replace(/[\u0000-\u001f<>:"|?*]/g, '')
    .trim()
    .slice(0, 180) || 'resume';

/** Validates both the declared extension and the actual file signature. */
export const detectFileType = (buffer, originalName = '') => {
  const extension = String(originalName).split('.').pop()?.toLowerCase();
  const declared = SUPPORTED_TYPES[extension];

  if (!declared) {
    throw new AppError('Unsupported file type. Upload a PDF or DOCX file.', 400);
  }

  const isPdf = buffer.length >= 5 && buffer.subarray(0, 5).equals(PDF_HEADER);
  const isDocx =
    buffer.length >= 4 &&
    buffer.subarray(0, 4).equals(ZIP_HEADER) &&
    buffer.includes(Buffer.from('word/document.xml', 'utf8'));

  if (extension === 'pdf' && !isPdf) {
    throw new AppError('The file is not a valid PDF document.', 400);
  }
  if (extension === 'docx' && !isDocx) {
    throw new AppError('The file is not a valid DOCX document.', 400);
  }

  return declared;
};

const cleanText = (value) => {
  let text = String(value || '')
    .replace(/\u0000/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();

  if (text.length > LIMITS.maxExtractedChars) {
    text = text.slice(0, LIMITS.maxExtractedChars);
  }
  return text;
};

/** Extracts readable text from an in-memory buffer. Never returns mock text. */
export const extractText = async ({ buffer, fileType }) => {
  let raw = '';

  try {
    if (fileType.extension === 'pdf') {
      const parser = new PDFParse({ data: new Uint8Array(buffer) });
      try {
        const result = await parser.getText({ pageJoiner: '' });
        raw = result?.text || '';
      } finally {
        await parser.destroy().catch(() => {});
      }
    } else {
      const result = await mammoth.extractRawText({ buffer });
      raw = result?.value || '';
    }
  } catch (error) {
    throw new AppError(
      `The uploaded ${fileType.extension.toUpperCase()} could not be read. ` +
        'Make sure the file is not corrupted or password protected.',
      422
    );
  }

  const text = cleanText(raw);
  if (text.replace(/\s/g, '').length < LIMITS.minReadableChars) {
    throw new AppError(
      'No readable text was found in this resume. Avoid scanned images and use a text-based PDF or DOCX.',
      422
    );
  }

  return text;
};
