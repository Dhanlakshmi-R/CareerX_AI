import {
  ANSWER_EVALUATION_NOTE,
  COMPANY_INTELLIGENCE_ALGORITHM_VERSION,
  COMPANY_INTELLIGENCE_ENGINE,
} from '../config/companyIntelligence.js';

const plain = (value) => (value && typeof value.toObject === 'function' ? value.toObject() : value);
const clean = (value, max = 2000) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
const normalize = (value = '') =>
  clean(value, 8000)
    .toLowerCase()
    .replace(/[^a-z0-9+#./\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(value)));

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'because', 'but', 'by', 'can', 'could', 'do', 'does',
  'for', 'from', 'has', 'have', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'me', 'my', 'of',
  'on', 'or', 'our', 'so', 'that', 'the', 'their', 'them', 'then', 'there', 'these', 'they', 'this',
  'to', 'was', 'we', 'were', 'what', 'when', 'where', 'which', 'who', 'why', 'will', 'with', 'would',
  'you', 'your', 'about', 'also', 'just', 'more', 'most', 'some', 'such', 'than', 'very', 'using',
]);

const ALIASES = {
  'time complexity': ['time complexity', 'complexity', 'big o', 'o(n)', 'o(log n)', 'runtime', 'efficient'],
  'space complexity': ['space complexity', 'memory usage', 'extra space', 'o(1) space', 'memory'],
  'hash map': ['hash map', 'hashmap', 'hash table', 'dictionary', 'map', 'key value'],
  'linked list': ['linked list', 'node', 'pointer', 'next pointer'],
  'edge cases': ['edge case', 'empty input', 'null', 'duplicate', 'boundary'],
  'query plan': ['query plan', 'explain plan', 'execution plan', 'index scan'],
  'index': ['index', 'indexed', 'indexing', 'b-tree', 'composite index'],
  'indexes': ['index', 'indexes', 'indexed', 'indexing'],
  'nested loops': ['nested loop', 'nested loops', 'quadratic', 'o(n^2)', 'two loops'],
  'encapsulation': ['encapsulation', 'private fields', 'hide data', 'getter', 'setter'],
  'inheritance': ['inheritance', 'extends', 'subclass', 'parent class'],
  'polymorphism': ['polymorphism', 'overriding', 'overloading', 'many forms'],
  'abstraction': ['abstraction', 'abstract class', 'interface', 'hide implementation'],
  'composition': ['composition', 'has-a', 'has a', 'delegation'],
  'joins': ['join', 'joins', 'inner join', 'left join', 'right join'],
  'group by': ['group by', 'groupby', 'aggregate', 'aggregation'],
  'having': ['having', 'filter groups', 'after aggregation'],
  'window function': ['window function', 'over partition', 'row_number', 'rank()', 'partition by'],
  'process': ['process', 'processes', 'separate memory', 'independent'],
  'thread': ['thread', 'threads', 'shared memory', 'lightweight'],
  'deadlock': ['deadlock', 'circular wait', 'lock ordering', 'starvation'],
  'dns': ['dns', 'domain name', 'name resolution', 'resolver'],
  'tcp': ['tcp', 'three-way handshake', 'handshake', 'connection'],
  'tls': ['tls', 'ssl', 'certificate', 'https'],
  'http': ['http', 'request', 'response', 'status code'],
  'requirements': ['requirement', 'requirements', 'clarify', 'scope', 'constraints'],
  'api': ['api', 'endpoint', 'interface', 'rest'],
  'database schema': ['schema', 'table', 'collection', 'data model'],
  'load balancing': ['load balancer', 'load balancing', 'reverse proxy', 'distribution'],
  'caching': ['cache', 'caching', 'redis', 'memcached'],
  'scalability': ['scale', 'scalability', 'horizontal', 'vertical', 'traffic'],
  'failure handling': ['failure', 'failover', 'retry', 'fallback', 'degraded'],
  'reproduce': ['reproduce', 'reproduction', 'replicate', 'steps to reproduce'],
  'logs': ['log', 'logs', 'logging', 'log line'],
  'metrics': ['metric', 'metrics', 'monitoring', 'dashboard'],
  'traces': ['trace', 'traces', 'tracing', 'request id'],
  'root cause': ['root cause', 'underlying cause', 'why', 'five whys'],
  'verification': ['verify', 'verification', 'test', 'confirm', 'validate'],
  'idempotency': ['idempotent', 'idempotency', 'same result', 'duplicate request'],
  'pagination': ['pagination', 'page', 'limit', 'offset', 'cursor'],
  'validation': ['validate', 'validation', 'schema', 'reject invalid'],
  'ownership checks': ['ownership', 'owner', 'user id', 'authorization check', 'tenant'],
  'least privilege': ['least privilege', 'minimum permission', 'minimal access', 'scope'],
  'authentication': ['authentication', 'login', 'identity', 'who you are'],
  'authorization': ['authorization', 'permission', 'role', 'what you can access'],
  'transaction': ['transaction', 'commit', 'rollback', 'atomic'],
  'atomicity': ['atomic', 'atomicity', 'all or nothing'],
  'consistency': ['consistency', 'consistent', 'valid state'],
  'isolation': ['isolation', 'concurrent', 'serializable'],
  'durability': ['durability', 'persisted', 'survive failure'],
  'cache hit': ['cache hit', 'hit rate', 'served from cache'],
  'cache miss': ['cache miss', 'not in cache', 'fallback to database'],
  'ttl': ['ttl', 'time to live', 'expiry', 'expires'],
  'invalidation': ['invalidate', 'invalidation', 'stale', 'refresh cache'],
  'statelessness': ['stateless', 'statelessness', 'no session on server'],
  'horizontal scaling': ['horizontal scaling', 'scale out', 'more instances', 'replicas'],
  'microservices': ['microservice', 'microservices', 'service boundary', 'independent deploy'],
  'message queue': ['message queue', 'queue', 'kafka', 'rabbitmq', 'sqs'],
  'retry': ['retry', 'retries', 'backoff', 'dead letter'],
  'observability': ['observability', 'logs', 'metrics', 'traces', 'alert'],
  'unit test': ['unit test', 'unit tests', 'isolated test'],
  'integration test': ['integration test', 'integration tests', 'end to end', 'e2e'],
  'mocks': ['mock', 'mocks', 'stub', 'fake'],
  'scope': ['scope', 'scoping', 'variable scope', 'lexical'],
  'closure': ['closure', 'closes over', 'captured variable', 'lexical scope'],
  'prototype': ['prototype', 'prototypal', 'inheritance chain'],
  'async': ['async', 'asynchronous', 'await', 'promise'],
  'promise': ['promise', 'then', 'await', 'resolve', 'reject'],
  'event loop': ['event loop', 'call stack', 'task queue', 'microtask'],
  'call stack': ['call stack', 'stack frame', 'execution stack'],
  'task queue': ['task queue', 'macrotask', 'settimeout'],
  'microtask queue': ['microtask', 'microtask queue', 'promise queue'],
  'rendering': ['render', 'rendering', 'paint', 'layout'],
  'component': ['component', 'components', 'reusable ui'],
  'props': ['props', 'properties', 'input data'],
  'state': ['state', 'usestate', 'data that changes'],
  're-render': ['re-render', 'rerender', 'render again', 'unnecessary render'],
  'memo': ['memo', 'react memo', 'memoization'],
  'usememo': ['usememo', 'use memo', 'memoized value'],
  'usecallback': ['usecallback', 'use callback', 'memoized function'],
  'profiling': ['profiler', 'profiling', 'react devtools', 'performance profile'],
  'context': ['context', 'usecontext', 'provider'],
  'reducer': ['reducer', 'usereducer', 'dispatch', 'action'],
  'server state': ['server state', 'react query', 'cached server data', 'fetch cache'],
  'types': ['type', 'types', 'typescript', 'type annotation'],
  'interfaces': ['interface', 'interfaces', 'type contract'],
  'generics': ['generic', 'generics', 'type parameter'],
  'narrowing': ['narrowing', 'type guard', 'typeof', 'instanceof'],
  'keyboard': ['keyboard', 'tab', 'enter', 'escape', 'arrow keys'],
  'focus': ['focus', 'focus trap', 'focus visible', 'active element'],
  'aria roles': ['aria', 'role', 'aria-expanded', 'aria-controls', 'screen reader'],
  'screen reader': ['screen reader', 'voiceover', 'nvda', 'assistive technology'],
  'contrast': ['contrast', 'colour contrast', 'color contrast', 'wcag'],
  'core web vitals': ['core web vitals', 'lcp', 'cls', 'inp', 'fid'],
  'lcp': ['lcp', 'largest contentful paint', 'largest content'],
  'bundle size': ['bundle size', 'bundle', 'minify', 'tree shake', 'tree-shaking'],
  'code splitting': ['code splitting', 'lazy load', 'dynamic import', 'split chunk'],
  'images': ['image', 'images', 'compression', 'webp', 'avif', 'lazy loading'],
  'loading': ['loading', 'spinner', 'skeleton', 'pending'],
  'empty state': ['empty state', 'no results', 'no data'],
  'error state': ['error state', 'error message', 'failed request', 'failure ui'],
  'cancellation': ['cancel', 'cancellation', 'abort controller', 'abort'],
  'resources': ['resource', 'resources', 'noun', 'uri', 'endpoint'],
  'http methods': ['get', 'post', 'put', 'patch', 'delete', 'http method'],
  'status codes': ['status code', '200', '201', '400', '401', '403', '404', '500'],
  'statelessness': ['stateless', 'statelessness', 'no client state'],
  'schema validation': ['schema', 'validation', 'joi', 'zod', 'validate'],
  'sanitization': ['sanitize', 'sanitization', 'escape', 'clean input'],
  'error response': ['error response', 'error body', 'consistent error'],
  'logging': ['log', 'logging', 'logger'],
  'selectivity': ['selectivity', 'selective', 'many rows', 'few rows'],
  'write cost': ['write cost', 'slower writes', 'insert cost', 'update cost'],
  'embedding': ['embed', 'embedding', 'nested document', 'subdocument'],
  'referencing': ['reference', 'referencing', 'foreign key', 'separate collection'],
  'access patterns': ['access pattern', 'query pattern', 'how data is read'],
  'indexes': ['index', 'indexes', 'indexed'],
  'cache hit or miss': ['cache hit', 'cache miss', 'hit rate'],
  'session store': ['session store', 'redis session', 'shared session'],
  'backpressure': ['backpressure', 'queue full', 'slow consumer'],
  'dead letter queue': ['dead letter', 'dlq', 'failed message'],
  'request id': ['request id', 'correlation id', 'trace id'],
  'alerting': ['alert', 'alerting', 'pager', 'notification'],
  'privacy': ['privacy', 'personal data', 'pii', 'redact'],
  'domain boundaries': ['domain boundary', 'bounded context', 'business capability'],
  'independent deployment': ['independent deploy', 'deploy separately', 'release independently'],
  'network failure': ['network failure', 'timeout', 'partial failure', 'unavailable'],
  'complexity': ['complexity', 'simple', 'complicated', 'operational cost'],
  'requirements': ['requirement', 'requirements', 'clarify', 'scope'],
  'trade-off': ['trade-off', 'tradeoff', 'trade off', 'alternative', 'limitation'],
  'trade-offs': ['trade-off', 'tradeoff', 'trade off', 'alternative', 'limitation'],
  'example': ['example', 'for instance', 'for example', 'such as', 'in my project'],
  'result': ['result', 'outcome', 'impact', 'improved', 'reduced', 'increased'],
  'situation': ['situation', 'context', 'at the time', 'we were'],
  'task': ['task', 'goal', 'responsible', 'needed to'],
  'action': ['action', 'i did', 'i built', 'i implemented', 'i decided', 'i coordinated'],
  'reflection': ['reflection', 'learned', 'would do differently', 'takeaway'],
  'learning': ['learned', 'learning', 'lesson', 'improved'],
  'teamwork': ['team', 'teammate', 'collaborated', 'collaboration'],
  'deadline': ['deadline', 'time pressure', 'on time', 'schedule'],
  'disagreement': ['disagreement', 'disagree', 'conflict', 'different opinion'],
  'listening': ['listened', 'listening', 'understood their point', 'heard'],
  'resolution': ['resolved', 'resolution', 'agreed', 'compromise'],
  'mistake': ['mistake', 'error', 'wrong', 'bug'],
  'ownership': ['owned', 'ownership', 'took responsibility', 'accountable'],
  'correction': ['corrected', 'fixed', 'remedied', 'resolved'],
  'feedback': ['feedback', 'critique', 'review comment'],
  'reaction': ['reaction', 'responded', 'initially', 'felt'],
  'improvement': ['improved', 'improvement', 'changed', 'better'],
  'priorities': ['priority', 'priorities', 'urgent', 'important'],
  'communication': ['communicated', 'communication', 'updated', 'told'],
  'background': ['background', 'education', 'degree', 'experience'],
  'relevant skills': ['skills', 'technologies', 'tools', 'strengths'],
  'projects': ['project', 'projects', 'built'],
  'motivation': ['motivated', 'motivation', 'interested', 'excited'],
  'role fit': ['fit', 'role', 'position', 'responsibilities'],
  'company research': ['research', 'website', 'careers page', 'public information'],
  'products or services': ['product', 'products', 'service', 'services', 'platform'],
  'technology areas': ['technology', 'technologies', 'cloud', 'ai', 'data'],
  'specific motivation': ['specifically', 'because', 'particular', 'especially'],
  'strength': ['strength', 'good at', 'strong'],
  'evidence': ['evidence', 'example', 'project', 'result'],
  'improvement area': ['improvement', 'weakness', 'grow', 'develop'],
  'action taken': ['took action', 'practised', 'practiced', 'learned', 'worked on'],
  'self-awareness': ['self-aware', 'aware', 'realise', 'realize'],
  'short-term goal': ['next', 'short term', 'first', 'immediate'],
  'role progression': ['progress', 'senior', 'lead', 'grow into'],
  'company context': ['company', 'team', 'business'],
  'realistic plan': ['realistic', 'plan', 'steps', 'timeline'],
  'learning approach': ['learn', 'course', 'documentation', 'practice', 'experiment'],
  'research': ['research', 'read', 'documentation', 'search'],
  'asking for help': ['ask', 'help', 'mentor', 'teammate'],
  'product or service': ['product', 'service', 'platform'],
  'public information': ['public', 'website', 'documentation', 'careers page'],
  'curiosity': ['curious', 'learn more', 'explore', 'interested'],
  'specific example': ['specific', 'for example', 'instance'],
};

const conceptVariants = (concept) => {
  const key = normalize(concept);
  const variants = new Set([key]);
  for (const [aliasKey, aliasValues] of Object.entries(ALIASES)) {
    if (key === aliasKey || key.includes(aliasKey) || aliasKey.includes(key)) {
      for (const value of aliasValues) variants.add(normalize(value));
    }
  }
  return [...variants].filter((value) => value.length >= 3);
};

const wordMatches = (text, word) => new RegExp(`(^|\\s)${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`, 'i').test(text);

const matchesConcept = (concept, answerText) => {
  const key = normalize(concept);
  if (!key) return false;
  const variants = conceptVariants(concept);
  if (variants.some((variant) => answerText.includes(variant))) return true;
  const words = key.split(' ').filter((word) => word.length > 3 && !STOP_WORDS.has(word));
  if (words.length >= 2) {
    const matched = words.filter((word) => wordMatches(answerText, word)).length;
    return matched >= Math.ceil(words.length * 0.6);
  }
  if (words.length === 1) return wordMatches(answerText, words[0]);
  return false;
};

const questionKeywords = (question) =>
  uniqueWords(
    normalize(question)
      .split(' ')
      .filter((word) => word.length > 3 && !STOP_WORDS.has(word))
  );

function uniqueWords(words) {
  return [...new Set(words)];
}

const unique = (items) => [...new Set(items.filter(Boolean))];

const countWords = (text) => (normalize(text) ? normalize(text).split(' ').length : 0);

const lengthScore = (words, min = 50, ideal = 140, max = 340) => {
  if (!words) return 0;
  if (words < min) return clamp((words / min) * 65);
  if (words <= ideal) return clamp(65 + ((words - min) / Math.max(1, ideal - min)) * 25);
  if (words <= max) return clamp(90 - ((words - ideal) / Math.max(1, max - ideal)) * 20);
  return 60;
};

const sentenceStats = (text) => {
  const sentences = String(text || '')
    .split(/[.!?]+/)
    .map((entry) => entry.trim())
    .filter((entry) => entry.split(/\s+/).length >= 3);
  const lengths = sentences.map((entry) => entry.split(/\s+/).length);
  const average = lengths.length ? lengths.reduce((sum, value) => sum + value, 0) / lengths.length : 0;
  return { count: sentences.length, average };
};

const FILLERS = ['basically', 'actually', 'literally', 'you know', 'kind of', 'sort of', 'like i said', 'um', 'uh'];

const detect = (text) => {
  const lower = normalize(text);
  const words = countWords(text);
  const sentences = sentenceStats(text);
  const fillerCount = FILLERS.reduce(
    (total, filler) => total + (lower.split(new RegExp(`\\b${filler}\\b`, 'g')).length - 1),
    0
  );
  const uniqueSet = new Set(lower.split(' ').filter(Boolean));
  const uniqueRatio = words ? uniqueSet.size / words : 0;
  const connectors = [
    'because', 'therefore', 'however', 'first', 'then', 'finally', 'as a result', 'for example',
    'for instance', 'this means', 'so that', 'trade-off', 'tradeoff', 'limitation', 'instead',
  ].filter((connector) => lower.includes(connector)).length;
  return {
    lower,
    words,
    sentences,
    fillerCount,
    uniqueRatio,
    connectors,
    hasExample: /for example|for instance|such as|in my project|i built|we built|i implemented|e\.g\.|in one project|during my internship/i.test(text),
    hasNumbers: /\b\d+(\.\d+)?%?\b/.test(text),
    hasProject: /project|internship|work experience|team|built|implemented|developed/i.test(text),
    hasStructure: /first|second|third|then|next|finally|step|situation|task|action|result|because|therefore/i.test(text),
    hasExplanation: /because|so that|therefore|which means|the reason|this allows|this helps|trade-off|tradeoff|limitation/i.test(text),
    hasTradeoff: /trade-off|tradeoff|limitation|downside|alternative|cost|instead|but /i.test(text),
    star: {
      situation: /\bsituation\b|\bcontext\b|at the time|we were|when i was/i.test(text),
      task: /\btask\b|\bgoal\b|responsible|needed to|had to/i.test(text),
      action: /\baction\b|i did|i built|i implemented|i decided|i coordinated|i worked|i wrote/i.test(text),
      result: /\bresult\b|outcome|impact|improved|reduced|increased|delivered|learned|achieved/i.test(text),
    },
  };
};

const scoreStar = (signals) => {
  const values = Object.values(signals);
  const count = values.filter(Boolean).length;
  return clamp((count / 4) * 100);
};

const buildBetterResponse = ({ question, type, missingConcepts, expectedConcepts }) => {
  const concepts = expectedConcepts.slice(0, 5).join(', ');
  if (type === 'behavioral') {
    return `A stronger answer would use STAR: (Situation) briefly set the context; (Task) state your responsibility; (Action) explain the specific steps you took; (Result) give the outcome and what you learned. For this question, make sure you cover: ${concepts}. Use a real example you can defend and avoid inventing metrics.`;
  }
  if (type === 'hr') {
    return `A stronger answer would be specific and honest: state your motivation, connect it to a real skill or experience, mention something concrete about the company or role, and finish with the contribution you want to make. Cover: ${concepts}.${missingConcepts.length ? ` The current answer did not clearly address: ${missingConcepts.slice(0, 3).join(', ')}.` : ''}`;
  }
  if (type === 'project') {
    return `A stronger project answer would follow this order: the problem and users, your specific role, the architecture and technologies, the hardest challenge, how you tested it, and the result or lesson. Cover: ${concepts}. Use only work you actually did.`;
  }
  return `A stronger technical answer would: 1) define the key idea; 2) explain how it works; 3) apply it to a concrete example; 4) state one trade-off or limitation. For this question, make sure you cover: ${concepts}.${missingConcepts.length ? ` The current answer did not clearly mention: ${missingConcepts.slice(0, 3).join(', ')}.` : ''}`;
};

const buildEvaluation = ({ question, answer }) => {
  const text = String(answer || '').trim();
  const expectedConcepts = unique((question.expectedConcepts || []).map((entry) => clean(entry, 80)).filter(Boolean));
  const signals = detect(text);
  const answerText = signals.lower;
  const matched = expectedConcepts.filter((concept) => matchesConcept(concept, answerText));
  const missing = expectedConcepts.filter((concept) => !matched.includes(concept));
  const coverage = expectedConcepts.length ? matched.length / expectedConcepts.length : 0;
  const qKeywords = questionKeywords(question.question);
  const keywordHits = qKeywords.filter((word) => wordMatches(answerText, word)).length;
  const overlap = qKeywords.length ? keywordHits / qKeywords.length : 0;
  const length = lengthScore(signals.words, 50, 140, 340);
  const relevance = clamp(coverage * 65 + overlap * 20 + (signals.words ? 15 : 0));
  const correctness = clamp(coverage * 70 + (signals.hasExplanation ? 18 : 0) + (signals.hasExample ? 12 : 0));
  const conceptual = clamp(coverage * 65 + (signals.hasExplanation ? 20 : 0) + (signals.hasTradeoff ? 15 : 0));
  const completeness = clamp(coverage * 55 + length * 0.3 + (signals.hasExample ? 15 : 0));
  const clarity = clamp(
    length * 0.4 +
      Math.min(20, signals.sentences.count * 4) +
      (signals.hasStructure ? 18 : 0) +
      signals.uniqueRatio * 15 -
      signals.fillerCount * 4
  );
  const examples = clamp(
    (signals.hasExample ? 65 : 20) + (signals.hasNumbers ? 15 : 0) + (signals.hasProject ? 15 : 0)
  );
  const logical = clamp(
    Math.min(50, signals.connectors * 10) + (signals.hasStructure ? 25 : 0) + (signals.hasExplanation ? 20 : 0)
  );
  const star = scoreStar(signals.star);
  const type = question.interviewType === 'behavioral' ? 'behavioral' : question.interviewType === 'project' ? 'project' : question.interviewType === 'hr' ? 'hr' : 'technical';

  const dimensions = {
    relevance: { label: 'Relevance to the question', score: relevance },
    technicalCorrectness: {
      label: 'Technical correctness (rule-based estimate)',
      score: type === 'technical' || type === 'project' ? correctness : null,
    },
    conceptualUnderstanding: { label: 'Conceptual understanding', score: conceptual },
    completeness: { label: 'Completeness', score: completeness },
    clarity: { label: 'Clarity and structure', score: clarity },
    practicalExamples: { label: 'Practical examples', score: examples },
    logicalExplanation: { label: 'Logical explanation', score: logical },
    starStructure: { label: 'STAR structure', score: type === 'behavioral' ? star : null },
  };

  let qualityScore;
  if (!text) {
    qualityScore = 0;
  } else if (type === 'behavioral') {
    qualityScore = clamp(
      relevance * 0.18 +
        star * 0.28 +
        clarity * 0.16 +
        examples * 0.14 +
        logical * 0.14 +
        completeness * 0.1
    );
  } else if (type === 'hr') {
    qualityScore = clamp(
      relevance * 0.24 + clarity * 0.2 + examples * 0.16 + logical * 0.14 + completeness * 0.14 + conceptual * 0.12
    );
  } else if (type === 'project') {
    qualityScore = clamp(
      relevance * 0.18 +
        correctness * 0.15 +
        conceptual * 0.17 +
        completeness * 0.16 +
        clarity * 0.12 +
        examples * 0.12 +
        logical * 0.1
    );
  } else {
    qualityScore = clamp(
      relevance * 0.18 +
        correctness * 0.2 +
        conceptual * 0.18 +
        completeness * 0.14 +
        clarity * 0.12 +
        examples * 0.1 +
        logical * 0.08
    );
  }

  const didWell = [];
  if (text) {
    if (coverage >= 0.5) {
      didWell.push(
        `Covered ${matched.length} of ${expectedConcepts.length} expected concepts${
          matched.length ? `, including ${matched.slice(0, 3).join(', ')}` : ''
        }.`
      );
    }
    if (signals.hasExample) didWell.push('Included a concrete example or project reference rather than only a definition.');
    if (signals.hasStructure) didWell.push('Used a clear sequence or connectors to organise the explanation.');
    if (type === 'behavioral' && star >= 75) didWell.push('Used a STAR-style structure with a visible result.');
    if (signals.words >= 80) didWell.push('Provided enough detail to show reasoning rather than a one-line answer.');
    if (question.category === 'Company & Role' && signals.lower.includes('company')) {
      didWell.push('Connected the answer to the company instead of giving a generic response.');
    }
    if (!didWell.length) didWell.push('Submitted an answer that addresses the question at a basic level.');
  }

  const issues = [];
  if (!text) issues.push('No answer was submitted.');
  if (text && signals.words < 30) issues.push('The answer is very brief and does not show enough reasoning or evidence.');
  if (text && !signals.hasExample) issues.push('No concrete example or project evidence was provided.');
  if (text && coverage < 0.5 && missing.length) {
    issues.push(`The answer did not clearly cover key concepts such as ${missing.slice(0, 3).join(', ')}.`);
  }
  if (text && !signals.hasStructure) issues.push('The answer lacks a clear beginning, middle and end.');
  if (text && signals.fillerCount >= 3) issues.push('Filler words reduce clarity; state the main point more directly.');
  if (text && (type === 'technical' || type === 'project') && !signals.hasTradeoff) {
    issues.push('No trade-off or limitation was mentioned.');
  }
  if (text && type === 'behavioral' && star < 50) {
    issues.push('The behavioural answer does not clearly separate Situation, Task, Action and Result.');
  }
  if (text && question.category === 'Company & Role' && !signals.lower.includes('company')) {
    issues.push('The answer is generic; mention a specific public product, service or technology area.');
  }
  if (text && signals.words > 420) issues.push('The answer is long; tighten it around the question and remove repetition.');

  const suggestions = [];
  for (const concept of missing.slice(0, 3)) {
    suggestions.push(`Add a short, accurate explanation of ${concept}.`);
  }
  if (text && !signals.hasExample) suggestions.push('Connect the answer to a real project, internship or work example you can defend.');
  if (text && !signals.hasTradeoff && (type === 'technical' || type === 'project')) {
    suggestions.push('Finish with one trade-off, limitation or alternative you considered.');
  }
  if (text && type === 'behavioral' && star < 75) {
    suggestions.push('Use STAR explicitly and end with the observable result or what you learned.');
  }
  if (text && signals.words < 60) suggestions.push('Expand the reasoning into two or three short paragraphs.');
  if (!suggestions.length) suggestions.push('Rehearse a 60–90 second version and check that every claim is supported by a real example.');

  return {
    engine: COMPANY_INTELLIGENCE_ENGINE,
    algorithmVersion: COMPANY_INTELLIGENCE_ALGORITHM_VERSION,
    aiGenerated: false,
    qualityScore,
    dimensions,
    didWell: didWell.slice(0, 5),
    missingConcepts: missing.slice(0, 8),
    issues: issues.slice(0, 6),
    suggestions: suggestions.slice(0, 5),
    expectedConcepts,
    betterResponse: buildBetterResponse({ question, type, missingConcepts: missing, expectedConcepts }),
    answerWordCount: signals.words,
    answerPreview: clean(text, 220),
    evaluationNote: ANSWER_EVALUATION_NOTE,
  };
};

export const evaluateAnswer = ({ question, answer }) => buildEvaluation({ question, answer });

const average = (values) => {
  const usable = values.filter((value) => Number.isFinite(value));
  return usable.length ? usable.reduce((sum, value) => sum + value, 0) / usable.length : null;
};

const roundScore = (value) => (Number.isFinite(value) ? Math.round(value) : null);

export const buildPerformanceReport = (interview) => {
  const value = plain(interview) || {};
  const questions = value.questions || [];
  const answers = value.submittedAnswers || [];
  const answerMap = new Map(answers.map((entry) => [entry.questionId, entry]));
  const answered = answers.filter((entry) => String(entry.answer || '').trim());
  const evaluations = answered.map((entry) => entry.evaluation).filter(Boolean);
  const overall = average(evaluations.map((entry) => entry.qualityScore));

  const categoryMap = new Map();
  for (const question of questions) {
    const answer = answerMap.get(question.id);
    if (!answer || !String(answer.answer || '').trim() || !answer.evaluation) continue;
    const key = question.category || 'General';
    if (!categoryMap.has(key)) categoryMap.set(key, []);
    categoryMap.get(key).push(answer.evaluation.qualityScore);
  }
  const performanceByCategory = [...categoryMap.entries()]
    .map(([category, scores]) => ({
      category,
      answered: scores.length,
      score: roundScore(average(scores)),
    }))
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  const dimensionKeys = [
    ['relevance', 'Relevance'],
    ['technicalCorrectness', 'Technical correctness'],
    ['conceptualUnderstanding', 'Conceptual understanding'],
    ['completeness', 'Completeness'],
    ['clarity', 'Clarity and structure'],
    ['practicalExamples', 'Practical examples'],
    ['logicalExplanation', 'Logical explanation'],
    ['starStructure', 'STAR structure'],
  ];
  const dimensions = dimensionKeys.map(([key, label]) => ({
    key,
    label,
    score: roundScore(average(evaluations.map((entry) => entry.dimensions?.[key]?.score))),
  }));

  const strongAreas = performanceByCategory.filter((entry) => (entry.score ?? 0) >= 70).map((entry) => entry.category);
  const weakAreas = performanceByCategory.filter((entry) => (entry.score ?? 0) <= 55).map((entry) => entry.category);
  if (!strongAreas.length && performanceByCategory.length) strongAreas.push(performanceByCategory[0].category);
  if (!weakAreas.length && performanceByCategory.length) {
    const lowest = [...performanceByCategory].sort((a, b) => (a.score ?? 0) - (b.score ?? 0))[0];
    if (lowest) weakAreas.push(lowest.category);
  }

  const missingConceptCounts = new Map();
  for (const evaluation of evaluations) {
    for (const concept of evaluation.missingConcepts || []) {
      missingConceptCounts.set(concept, (missingConceptCounts.get(concept) || 0) + 1);
    }
  }
  const topMissingConcepts = [...missingConceptCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([concept]) => concept);

  const nextSteps = [];
  for (const area of weakAreas.slice(0, 3)) {
    nextSteps.push(`Review the ${area} topic and practise a 60–90 second answer with a concrete example.`);
  }
  for (const concept of topMissingConcepts.slice(0, 4)) {
    nextSteps.push(`Revise ${concept} and explain it with one trade-off.`);
  }
  if (answered.length < questions.length) {
    nextSteps.push(`You answered ${answered.length} of ${questions.length} questions. Complete the remaining questions in a future mock interview.`);
  }
  if (!nextSteps.length) {
    nextSteps.push('Keep practising with harder questions and add measurable results to your project examples.');
  }

  const technicalScore = roundScore(
    average(
      evaluations
        .filter((entry) => entry.dimensions?.technicalCorrectness?.score != null)
        .map((entry) => entry.dimensions.technicalCorrectness.score)
    )
  );
  const clarityScore = roundScore(average(evaluations.map((entry) => entry.dimensions?.clarity?.score)));
  const conceptualScore = roundScore(average(evaluations.map((entry) => entry.dimensions?.conceptualUnderstanding?.score)));

  const summary = answered.length
    ? `You answered ${answered.length} of ${questions.length} questions with an overall rule-based score of ${roundScore(overall)}/100. ${
        strongAreas.length ? `Your strongest area was ${strongAreas[0]}.` : ''
      } ${weakAreas.length ? `Focus next on ${weakAreas.slice(0, 2).join(' and ')}.` : ''}`.trim()
    : `No answers were submitted, so no performance score can be calculated.`;

  return {
    engine: COMPANY_INTELLIGENCE_ENGINE,
    algorithmVersion: COMPANY_INTELLIGENCE_ALGORITHM_VERSION,
    aiGenerated: false,
    overallScore: roundScore(overall),
    totalQuestions: questions.length,
    answeredCount: answered.length,
    unansweredCount: Math.max(0, questions.length - answered.length),
    technicalKnowledge: technicalScore,
    communicationClarity: clarityScore,
    conceptualUnderstanding: conceptualScore,
    performanceByCategory,
    dimensions,
    strongAreas: strongAreas.slice(0, 5),
    weakAreas: weakAreas.slice(0, 5),
    missingConcepts: topMissingConcepts,
    recommendedNextSteps: nextSteps.slice(0, 6),
    summary,
    questionFeedback: questions.map((question) => {
      const answer = answerMap.get(question.id);
      return {
        questionId: question.id,
        question: question.question,
        category: question.category,
        difficulty: question.difficulty,
        answered: Boolean(answer && String(answer.answer || '').trim()),
        answer: answer?.answer || '',
        evaluation: answer?.evaluation || null,
      };
    }),
    evaluationNote: ANSWER_EVALUATION_NOTE,
  };
};
