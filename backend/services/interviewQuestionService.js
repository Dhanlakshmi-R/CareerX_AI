import InterviewQuestion, {
  QUESTION_CATEGORIES,
  QUESTION_DIFFICULTIES,
} from '../models/InterviewQuestion.js';

const clean = (value, max = 240) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const listFrom = (value, max = 30, maxChars = 120) => {
  const raw = Array.isArray(value) ? value : String(value || '').split(/[\n,;|]+/);
  return [...new Set(raw.map((item) => clean(item, maxChars)).filter(Boolean))].slice(0, max);
};

const CATEGORY_LOOKUP = new Map(
  QUESTION_CATEGORIES.map((category) => [category.toLowerCase(), category])
);
const DIFFICULTY_LOOKUP = new Map(
  QUESTION_DIFFICULTIES.map((difficulty) => [difficulty.toLowerCase(), difficulty])
);

const canonicalCategory = (value) => {
  const key = clean(value, 40).toLowerCase();
  if (CATEGORY_LOOKUP.has(key)) return CATEGORY_LOOKUP.get(key);
  if (['technical', 'tech', 'core', 'subject', 'theory'].includes(key)) return 'Technical';
  if (['coding', 'programming', 'dsa', 'algorithm', 'algorithms'].includes(key)) return 'Coding';
  if (['aptitude', 'quantitative', 'logical', 'reasoning'].includes(key)) return 'Aptitude';
  if (['hr', 'behavioural', 'behavioral', 'soft-skill', 'soft skills'].includes(key)) return 'HR';
  return 'Technical';
};

const canonicalDifficulty = (value) => {
  const key = clean(value, 40).toLowerCase();
  if (DIFFICULTY_LOOKUP.has(key)) return DIFFICULTY_LOOKUP.get(key);
  if (['easy', 'basic', 'beginner', 'entry'].includes(key)) return 'Beginner';
  if (['hard', 'advanced', 'expert'].includes(key)) return 'Advanced';
  return 'Intermediate';
};

export const normalizeQuestionPayload = (body = {}) => {
  const source = isObject(body) ? body : {};
  return {
    question: clean(source.question || source.text || source.title, 1000),
    category: canonicalCategory(source.category || source.type),
    round: clean(source.round || source.interviewRound || source.hiringRound, 120),
    difficulty: canonicalDifficulty(source.difficulty || source.level),
    answer: String(source.answer || source.explanation || source.sampleAnswer || '')
      .trim()
      .slice(0, 6000),
    expectedConcepts: listFrom(
      source.expectedConcepts || source.concepts || source.keyConcepts,
      30,
      120
    ),
  };
};

export const validateQuestionPayload = (payload) => {
  if (!payload.question) return 'Question text is required.';
  if (payload.question.length < 5) return 'Question text must be at least 5 characters.';
  if (!QUESTION_CATEGORIES.includes(payload.category)) {
    return `Category must be one of: ${QUESTION_CATEGORIES.join(', ')}.`;
  }
  if (!QUESTION_DIFFICULTIES.includes(payload.difficulty)) {
    return `Difficulty must be one of: ${QUESTION_DIFFICULTIES.join(', ')}.`;
  }
  return '';
};

const INTERVIEW_TYPE_BY_CATEGORY = {
  Technical: 'technical',
  Coding: 'coding',
  Aptitude: 'technical',
  HR: 'hr',
};

/**
 * Map a stored company question to the shape used by the student preparation
 * workspace and question bank.
 */
export const toStudentQuestion = (record) => {
  const value = record && typeof record.toObject === 'function' ? record.toObject() : record || {};
  const category = canonicalCategory(value.category);
  return {
    id: `company-${String(value._id || value.id || '')}`,
    question: clean(value.question, 1000),
    category,
    round: clean(value.round, 120),
    interviewType: INTERVIEW_TYPE_BY_CATEGORY[category] || 'technical',
    difficulty: canonicalDifficulty(value.difficulty),
    evaluates: 'Company-curated interview question and answer guidance',
    expectedConcepts: listFrom(value.expectedConcepts, 30, 120),
    hint: '',
    answer: String(value.answer || '').slice(0, 6000),
    source: 'Company question bank',
  };
};

const normalizeText = (value) => clean(value, 1200).toLowerCase();

/**
 * Append company-curated questions to a generated question bank without
 * duplicating an existing question. Curated questions are placed first so they
 * are easy to find in the student workspace.
 */
export const mergeCompanyQuestions = (questionBank = [], records = []) => {
  const curated = records.map(toStudentQuestion).filter((entry) => entry.question);
  if (!curated.length) return questionBank;

  const seen = new Set(curated.map((entry) => normalizeText(entry.question)));
  const generated = questionBank.filter((entry) => {
    const key = normalizeText(entry?.question);
    if (!key) return false;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return [...curated, ...generated];
};

export const parseCsvRows = (input) => {
  const text = String(input || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (inQuotes) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += character;
      }
    } else if (character === '"') {
      inQuotes = true;
    } else if (character === ',') {
      row.push(field);
      field = '';
    } else if (character === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (character !== '\r') {
      field += character;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((entry) => entry.some((cell) => String(cell).trim() !== ''));
};

const normalizeHeader = (value) =>
  clean(value, 80)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');

const HEADER_ALIASES = {
  question: 'question',
  questiontext: 'question',
  text: 'question',
  category: 'category',
  type: 'category',
  round: 'round',
  interviewround: 'round',
  hiringround: 'round',
  difficulty: 'difficulty',
  level: 'difficulty',
  answer: 'answer',
  explanation: 'answer',
  sampleanswer: 'answer',
  expectedconcepts: 'expectedConcepts',
  concepts: 'expectedConcepts',
  keyconcepts: 'expectedConcepts',
};

const DEFAULT_ORDER = ['question', 'category', 'round', 'difficulty', 'answer', 'expectedConcepts'];

const headerMapFor = (headerRow) => {
  const mapped = headerRow.map((cell) => HEADER_ALIASES[normalizeHeader(cell)] || '');
  if (!mapped.includes('question')) return null;
  return mapped;
};

/**
 * Parse a CSV question import. Supports quoted values and a header row. When no
 * header row is present, columns are read as:
 * question, category, round, difficulty, answer, expectedConcepts.
 */
export const parseQuestionCsv = (csv) => {
  const rows = parseCsvRows(csv);
  if (!rows.length) return { questions: [], errors: ['The CSV file is empty.'] };

  const headerMap = headerMapFor(rows[0]);
  const dataRows = headerMap ? rows.slice(1) : rows;
  const columns = headerMap || DEFAULT_ORDER;
  const errors = [];
  const questions = [];

  dataRows.forEach((row, index) => {
    const rowNumber = index + (headerMap ? 2 : 1);
    if (!row.some((cell) => String(cell).trim() !== '')) return;
    const raw = {};
    columns.forEach((key, columnIndex) => {
      if (!key) return;
      raw[key] = row[columnIndex] ?? '';
    });
    const payload = normalizeQuestionPayload(raw);
    const error = validateQuestionPayload(payload);
    if (error) {
      errors.push(`Row ${rowNumber}: ${error}`);
      return;
    }
    questions.push(payload);
  });

  return { questions, errors };
};

export const toAdminQuestion = (record) => {
  const value = record && typeof record.toObject === 'function' ? record.toObject() : record || {};
  return {
    id: String(value._id || value.id || ''),
    companyId: String(value.company || ''),
    question: value.question || '',
    category: value.category || 'Technical',
    round: value.round || '',
    difficulty: value.difficulty || 'Intermediate',
    answer: value.answer || '',
    expectedConcepts: value.expectedConcepts || [],
    createdAt: value.createdAt || null,
    updatedAt: value.updatedAt || null,
  };
};

export const listCompanyQuestions = async (companyId, options = {}) => {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(options.limit) || 10));
  const filter = { company: companyId };
  if (options.category && options.category !== 'all') {
    filter.category = canonicalCategory(options.category);
  }
  if (options.difficulty && options.difficulty !== 'all') {
    filter.difficulty = canonicalDifficulty(options.difficulty);
  }
  if (options.round && options.round !== 'all') {
    filter.round = options.round;
  }
  const search = clean(options.search, 160);
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ question: regex }, { answer: regex }, { expectedConcepts: regex }];
  }

  const [questions, total] = await Promise.all([
    InterviewQuestion.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    InterviewQuestion.countDocuments(filter),
  ]);

  return {
    questions: questions.map(toAdminQuestion),
    pagination: {
      page,
      limit,
      total,
      totalPages: total ? Math.ceil(total / limit) : 0,
    },
  };
};

export const companyQuestionRecords = (companyId) =>
  InterviewQuestion.find({ company: companyId }).sort({ createdAt: 1, _id: 1 }).lean();

export { canonicalCategory, canonicalDifficulty };
