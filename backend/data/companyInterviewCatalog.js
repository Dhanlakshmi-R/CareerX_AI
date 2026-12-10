/**
 * Curated company overviews and role-specific interview preparation content.
 *
 * Company facts (website, headquarters, products, technology areas) are public
 * overview information taken from official company websites/careers pages.
 * Interview rounds, topics and practice questions are general preparation
 * guidance for the selected role. They are NOT confirmed company processes,
 * actual interview questions, salary data or current recruitment requirements.
 */

const q = (question, expectedConcepts, difficulty = 'Intermediate') => ({
  question,
  expectedConcepts,
  difficulty,
});

const topic = (name, importance, explanation, keyConcepts, practiceActivity, questions) => ({
  name,
  importance,
  explanation,
  keyConcepts,
  practiceActivity,
  exampleQuestions: questions,
});

const group = (category, topics) => ({ category, topics });

const role = (id, title, summary, aliases, topicGroups, roundIds) => ({
  id,
  title,
  summary,
  aliases,
  topicGroups,
  roundIds,
});

export const ROUND_TEMPLATES = Object.freeze({
  'online-assessment': {
    title: 'Online Assessment',
    purpose: 'A time-bound screen of aptitude, programming fundamentals or role-specific reasoning.',
    skillsEvaluated: ['Problem solving', 'Accuracy under time pressure', 'Role fundamentals'],
    preparationTips: [
      'Practise timed problem sets instead of untimed reading.',
      'Read constraints and edge cases before writing an approach.',
      'Keep a short list of mistakes you repeat and review it before the next attempt.',
    ],
  },
  coding: {
    title: 'Coding Round',
    purpose: 'Assesses how you break down a problem and turn an approach into correct, efficient code.',
    skillsEvaluated: ['Data structures', 'Algorithms', 'Complexity analysis', 'Code quality'],
    preparationTips: [
      'Explain the approach and complexity before coding.',
      'Test with empty, single-element, duplicate and large inputs.',
      'Practise speaking while coding so the reasoning is visible.',
    ],
  },
  technical: {
    title: 'Technical Interview',
    purpose: 'Explores role-specific fundamentals and your ability to explain trade-offs clearly.',
    skillsEvaluated: ['Technical depth', 'Conceptual understanding', 'Communication', 'Problem solving'],
    preparationTips: [
      'Prepare definitions, a practical example and one trade-off for every core topic.',
      'Expect follow-up questions that start with "why" and "what if".',
      'Say when you are unsure instead of inventing a detail.',
    ],
  },
  project: {
    title: 'Technical Project Discussion',
    purpose: 'Checks whether you understand the projects and experience listed on your resume.',
    skillsEvaluated: ['Ownership', 'Architecture reasoning', 'Debugging', 'Impact and testing'],
    preparationTips: [
      'For each project, prepare the problem, your role, architecture, hardest bug and result.',
      'Be ready to explain why you chose a technology and what you would change now.',
      'Only claim work you actually did and can explain in detail.',
    ],
  },
  'system-design': {
    title: 'System Design',
    purpose: 'Assesses structured design thinking, scalability and trade-off reasoning.',
    skillsEvaluated: ['Requirements gathering', 'Architecture', 'Scalability', 'Reliability'],
    preparationTips: [
      'Start with requirements, scale assumptions and the core API.',
      'Discuss storage, caching, failure handling and monitoring.',
      'State trade-offs instead of pretending there is one perfect design.',
    ],
  },
  'ml-system-design': {
    title: 'ML System Design',
    purpose: 'Assesses how you would frame, build, evaluate and operate a machine-learning system.',
    skillsEvaluated: ['Problem framing', 'Data and features', 'Model evaluation', 'Deployment and monitoring'],
    preparationTips: [
      'Clarify the prediction target, users, labels and success metric first.',
      'Discuss data leakage, offline vs online evaluation and fallbacks.',
      'Explain monitoring for drift, latency and quality after deployment.',
    ],
  },
  'case-discussion': {
    title: 'Case Discussion',
    purpose: 'Assesses structured analysis of a business or data scenario.',
    skillsEvaluated: ['Structured thinking', 'Data interpretation', 'Communication', 'Business judgement'],
    preparationTips: [
      'Restate the question and state your assumptions.',
      'Break the problem into a small number of clear parts.',
      'Finish with a recommendation and the evidence behind it.',
    ],
  },
  'hands-on': {
    title: 'Hands-on / Practical Round',
    purpose: 'Assesses practical ability to configure, deploy or troubleshoot a realistic environment.',
    skillsEvaluated: ['Tooling fluency', 'Troubleshooting', 'Safety and reliability', 'Documentation'],
    preparationTips: [
      'Practise the workflow end to end, not only the individual commands.',
      'Narrate what you check and why when something fails.',
      'Record the exact commands and verification steps you use.',
    ],
  },
  scenario: {
    title: 'Scenario-Based Interview',
    purpose: 'Assesses how you reason about an ambiguous or risk-related situation.',
    skillsEvaluated: ['Risk assessment', 'Prioritisation', 'Communication', 'Judgement'],
    preparationTips: [
      'Separate what you know from what you would verify.',
      'Prioritise containment and evidence before conclusions.',
      'Explain escalation and documentation steps.',
    ],
  },
  managerial: {
    title: 'Managerial Interview',
    purpose: 'Assesses ownership, prioritisation, collaboration and how you handle pressure.',
    skillsEvaluated: ['Ownership', 'Prioritisation', 'Stakeholder management', 'Professional judgement'],
    preparationTips: [
      'Prepare concrete examples with a decision, trade-off and result.',
      'Be clear about what you owned versus what the team owned.',
      'Show how you handle disagreement without blaming others.',
    ],
  },
  hr: {
    title: 'HR Interview',
    purpose: 'Assesses motivation, role fit, communication and practical expectations.',
    skillsEvaluated: ['Motivation', 'Communication', 'Role fit', 'Professionalism'],
    preparationTips: [
      'Research the company products and the role before the conversation.',
      'Prepare a short, honest answer for why this company and why this role.',
      'Ask a thoughtful question about the team or learning expectations.',
    ],
  },
  behavioral: {
    title: 'Behavioural Interview',
    purpose: 'Assesses how you have acted in real situations using past behaviour as evidence.',
    skillsEvaluated: ['Self-awareness', 'Teamwork', 'Conflict handling', 'Learning from experience'],
    preparationTips: [
      'Use STAR: Situation, Task, Action, Result.',
      'Choose examples where your specific action mattered.',
      'End with what you learned or would do differently.',
    ],
  },
});

const GENERIC_BEHAVIORAL = [
  q(
    'Tell me about a time you worked in a team to deliver something under a deadline. What was your contribution?',
    ['situation', 'task', 'action', 'result', 'teamwork', 'deadline'],
    'Beginner'
  ),
  q(
    'Describe a disagreement with a teammate or stakeholder. How did you handle it and what happened?',
    ['situation', 'disagreement', 'listening', 'action', 'resolution', 'result'],
    'Intermediate'
  ),
  q(
    'Tell me about a mistake you made in a project. What did you learn and change afterwards?',
    ['situation', 'mistake', 'ownership', 'correction', 'learning', 'result'],
    'Intermediate'
  ),
  q(
    'Describe a time you had to learn a new technology quickly. How did you approach it?',
    ['situation', 'learning plan', 'action', 'evidence', 'result', 'reflection'],
    'Beginner'
  ),
  q(
    'Tell me about a time you received difficult feedback. How did you respond?',
    ['situation', 'feedback', 'reaction', 'action', 'improvement', 'result'],
    'Intermediate'
  ),
  q(
    'Describe a situation where you had to prioritise between multiple important tasks.',
    ['situation', 'priorities', 'trade-off', 'action', 'communication', 'result'],
    'Intermediate'
  ),
];

const GENERIC_HR = [
  q(
    'Tell me about yourself and why you are interested in this role.',
    ['background', 'relevant skills', 'projects', 'motivation', 'role fit'],
    'Beginner'
  ),
  q(
    'Why do you want to join this company, and what do you know about its products or technology areas?',
    ['company research', 'products or services', 'technology areas', 'role connection', 'motivation'],
    'Intermediate'
  ),
  q(
    'What are your strengths and areas for improvement?',
    ['strength', 'evidence', 'improvement area', 'action taken', 'self-awareness'],
    'Beginner'
  ),
  q(
    'Where do you see yourself in the next three years?',
    ['short-term goal', 'learning', 'role progression', 'company context', 'realistic plan'],
    'Beginner'
  ),
  q(
    'How do you handle working on a technology or problem you have not seen before?',
    ['learning approach', 'research', 'asking for help', 'verification', 'example'],
    'Intermediate'
  ),
];

export const ROLE_PREP = Object.freeze([
  role(
    'software-engineer',
    'Software Engineer',
    'Builds and maintains software using programming fundamentals, data structures and collaborative engineering practices.',
    ['software engineer', 'sde', 'software developer', 'programmer'],
    [
      group('Programming & Problem Solving', [
        topic(
          'Data Structures & Algorithms',
          'High',
          'Choose appropriate data structures and explain the time and space cost of an approach.',
          ['arrays', 'hash map', 'linked list', 'tree', 'graph', 'time complexity', 'space complexity', 'edge cases'],
          'Solve two small problems and explain the approach, complexity and edge cases aloud before coding.',
          [
            q(
              'How would you find the first non-repeating character in a string, and what is the complexity?',
              ['hash map', 'single pass', 'time complexity', 'space complexity', 'edge cases']
            ),
            q(
              'Given an array of integers, find two numbers that add up to a target. Explain your approach and complexity.',
              ['hash map', 'complement', 'single pass', 'time complexity', 'space complexity']
            ),
          ]
        ),
        topic(
          'Complexity Analysis',
          'High',
          'Use Big-O notation to compare approaches and explain why an algorithm may not scale.',
          ['input size', 'growth rate', 'nested loops', 'time complexity', 'space complexity', 'trade-offs'],
          'Take three short code snippets and write down their time and space complexity with a reason.',
          [
            q(
              'Explain Big-O notation and analyse the complexity of a nested loop over the same array.',
              ['input size', 'growth rate', 'nested loops', 'quadratic time', 'space complexity']
            ),
          ]
        ),
        topic(
          'Object-Oriented Programming',
          'High',
          'Explain the four OOP pillars and use composition or interfaces to keep code maintainable.',
          ['encapsulation', 'inheritance', 'polymorphism', 'abstraction', 'composition', 'interfaces'],
          'Refactor a small class design and explain where composition is safer than inheritance.',
          [
            q(
              'Explain the four pillars of object-oriented programming with a small example.',
              ['encapsulation', 'inheritance', 'polymorphism', 'abstraction', 'example']
            ),
          ]
        ),
        topic(
          'Programming Language Depth',
          'Medium',
          'Show practical knowledge of one language: collections, error handling and memory behaviour.',
          ['collections', 'exceptions', 'memory', 'references', 'immutability', 'standard library'],
          'Pick one language you use and write a one-page revision sheet of its collections and error handling.',
          [
            q(
              'How does memory management work in a language you use, and what can cause a leak?',
              ['stack', 'heap', 'garbage collection', 'references', 'memory leak']
            ),
          ]
        ),
      ]),
      group('Systems Fundamentals', [
        topic(
          'SQL & Relational Databases',
          'High',
          'Write joins and aggregations, and explain indexes, normalization and transaction basics.',
          ['joins', 'group by', 'having', 'index', 'normalization', 'transaction', 'null handling'],
          'Write five queries against a sample schema and explain the execution plan for one.',
          [
            q(
              'Write a SQL query to find the second highest salary and explain your approach.',
              ['subquery', 'window function', 'distinct', 'null handling', 'ordering']
            ),
            q(
              'How would you speed up a slow query on a large table?',
              ['index', 'query plan', 'selectivity', 'filtering', 'write cost']
            ),
          ]
        ),
        topic(
          'Operating Systems',
          'Medium',
          'Explain processes, threads, scheduling, memory and deadlocks in practical terms.',
          ['process', 'thread', 'context switching', 'scheduling', 'deadlock', 'virtual memory'],
          'Explain a deadlock you have seen or simulate one with two locks and describe prevention.',
          [
            q(
              'Explain the difference between a process and a thread.',
              ['memory space', 'scheduling', 'context switching', 'shared resources', 'concurrency']
            ),
          ]
        ),
        topic(
          'Computer Networks',
          'Medium',
          'Trace a request through DNS, TCP/TLS and HTTP, and identify common latency causes.',
          ['DNS', 'TCP', 'TLS', 'HTTP', 'latency', 'status codes'],
          'Trace what happens when a browser opens an API endpoint and list three failure points.',
          [
            q(
              'What happens when you type a URL into a browser and press Enter?',
              ['DNS', 'TCP', 'TLS', 'HTTP request', 'response', 'rendering']
            ),
          ]
        ),
        topic(
          'System Design Basics',
          'High',
          'Structure a design discussion around requirements, APIs, data, scale and failure.',
          ['requirements', 'API', 'database schema', 'load balancing', 'caching', 'scalability', 'failure handling'],
          'Design a URL shortener on paper in 20 minutes and defend two trade-offs.',
          [
            q(
              'How would you design a URL shortener used by millions of users?',
              ['requirements', 'API', 'database schema', 'hashing', 'caching', 'scalability']
            ),
          ]
        ),
      ]),
      group('Engineering Practice', [
        topic(
          'Git & Version Control',
          'Medium',
          'Use branches, commits and reviews safely, and resolve conflicts without losing work.',
          ['branch', 'merge', 'rebase', 'conflict', 'pull request', 'review'],
          'Practise resolving a merge conflict in a throwaway repository and explain each step.',
          [
            q(
              'How do you resolve a merge conflict and reduce the chance of breaking a shared branch?',
              ['branch', 'conflict markers', 'tests', 'commit', 'review']
            ),
          ]
        ),
        topic(
          'Testing & Debugging',
          'High',
          'Reproduce failures, use evidence from logs and metrics, fix the cause and verify the result.',
          ['reproduction', 'unit test', 'integration test', 'logs', 'metrics', 'root cause', 'verification'],
          'Take a failing function and write a test that reproduces the bug before fixing it.',
          [
            q(
              'How would you debug an intermittent failure that only happens in production?',
              ['reproduce', 'logs', 'metrics', 'isolate', 'fix', 'verify']
            ),
          ]
        ),
        topic(
          'REST APIs',
          'Medium',
          'Design resource-oriented APIs with sensible status codes, validation and pagination.',
          ['resources', 'HTTP methods', 'status codes', 'statelessness', 'idempotency', 'pagination'],
          'Write the endpoint list and status codes for a small booking feature.',
          [
            q(
              'What makes an API RESTful, and why does idempotency matter?',
              ['resources', 'HTTP methods', 'status codes', 'statelessness', 'idempotency']
            ),
          ]
        ),
        topic(
          'SDLC & Agile',
          'Low',
          'Explain how a feature moves from requirement to release with review and testing.',
          ['requirements', 'design', 'implementation', 'testing', 'review', 'deployment'],
          'Describe a feature you built from requirement to release, including the review step.',
          [
            q(
              'How do you approach a feature from requirement to release?',
              ['requirements', 'design', 'implementation', 'testing', 'review', 'deployment']
            ),
          ]
        ),
      ]),
    ],
    ['online-assessment', 'coding', 'technical', 'project', 'system-design', 'behavioral', 'hr']
  ),
  role(
    'frontend-developer',
    'Frontend Developer',
    'Creates accessible, responsive web interfaces and connects them to backend APIs.',
    ['frontend developer', 'front end developer', 'ui developer', 'react developer'],
    [
      group('Web Fundamentals', [
        topic(
          'Semantic HTML',
          'Medium',
          'Use meaningful elements and labels so pages work for keyboards, screen readers and search engines.',
          ['semantic elements', 'labels', 'keyboard', 'screen reader', 'landmarks', 'forms'],
          'Audit one page for semantic landmarks, form labels and keyboard order.',
          [
            q(
              'How would you structure a page so it is usable with a keyboard and a screen reader?',
              ['semantic elements', 'labels', 'keyboard', 'screen reader', 'landmarks']
            ),
          ]
        ),
        topic(
          'CSS Layout & Responsive Design',
          'High',
          'Build layouts with flexbox and grid, and adapt them across screen sizes without overflow.',
          ['flexbox', 'grid', 'box model', 'breakpoints', 'mobile-first', 'overflow'],
          'Rebuild a dashboard layout at three breakpoints and check for horizontal overflow.',
          [
            q(
              'How would you build a responsive dashboard layout that works on mobile and desktop?',
              ['flexbox or grid', 'breakpoints', 'box model', 'mobile-first', 'overflow']
            ),
          ]
        ),
        topic(
          'JavaScript Fundamentals',
          'High',
          'Explain scope, closures, prototypes and asynchronous behaviour with practical examples.',
          ['scope', 'closure', 'prototype', 'async', 'promise', 'event loop'],
          'Write three small examples that show closure state and explain each output.',
          [
            q(
              'What is a JavaScript closure? Give a practical example.',
              ['lexical scope', 'function', 'state', 'closure', 'example']
            ),
          ]
        ),
        topic(
          'Browser & Event Loop',
          'High',
          'Trace asynchronous code through the call stack, microtasks and rendering.',
          ['call stack', 'task queue', 'microtask queue', 'event loop', 'rendering', 'blocking'],
          'Predict the output order of a setTimeout, promise and synchronous log, then verify it.',
          [
            q(
              'Walk through the event loop when a setTimeout and a promise are scheduled together.',
              ['call stack', 'task queue', 'microtask queue', 'event loop', 'rendering']
            ),
          ]
        ),
      ]),
      group('React & Application State', [
        topic(
          'React Components & Props',
          'High',
          'Design composable components and choose clear ownership for state.',
          ['component', 'props', 'state', 'composition', 'keys', 're-render'],
          'Break a large component into smaller components and document where state lives.',
          [
            q(
              'How do you decide whether data should live in props or component state?',
              ['component', 'props', 'state', 'ownership', 're-render']
            ),
          ]
        ),
        topic(
          'React Rendering & Performance',
          'High',
          'Diagnose unnecessary renders and improve performance without premature memoization.',
          ['render', 'memo', 'useMemo', 'useCallback', 'profiling', 'component boundaries'],
          'Profile a small React screen and identify one real re-render problem.',
          [
            q(
              'How would you investigate unnecessary re-renders in a React screen?',
              ['render', 'memo', 'useMemo or useCallback', 'profiling', 'component boundaries']
            ),
          ]
        ),
        topic(
          'State Management',
          'Medium',
          'Separate local UI state, shared state and server state so the app stays predictable.',
          ['local state', 'context', 'reducer', 'server state', 'separation', 'side effects'],
          'Describe the state layers in a feature you built and why each layer exists.',
          [
            q(
              'How do you manage state in a large React application?',
              ['local state', 'context', 'reducer', 'server state', 'separation']
            ),
          ]
        ),
        topic(
          'TypeScript',
          'Medium',
          'Use types to make component contracts clear and catch mistakes before runtime.',
          ['types', 'interfaces', 'generics', 'narrowing', 'tooling', 'runtime safety'],
          'Add types to two components and remove one unsafe any.',
          [
            q(
              'How does TypeScript improve a React codebase, and where can it give false confidence?',
              ['types', 'interfaces', 'generics', 'narrowing', 'runtime safety']
            ),
          ]
        ),
      ]),
      group('Quality & Integration', [
        topic(
          'Accessibility',
          'High',
          'Make interactive components usable with a keyboard and understandable to assistive technology.',
          ['keyboard', 'focus', 'ARIA roles', 'screen reader', 'contrast', 'WCAG'],
          'Test a custom dropdown with only a keyboard and fix focus and ARIA issues.',
          [
            q(
              'How would you improve the accessibility of a custom dropdown component?',
              ['keyboard', 'focus', 'ARIA roles', 'screen reader', 'contrast']
            ),
          ]
        ),
        topic(
          'Web Performance',
          'High',
          'Measure and improve loading, responsiveness and layout stability using real metrics.',
          ['Core Web Vitals', 'LCP', 'bundle size', 'code splitting', 'caching', 'images'],
          'Measure a page with Lighthouse and fix the largest performance issue you find.',
          [
            q(
              'What techniques do you use to reduce initial page load time?',
              ['LCP', 'bundle size', 'code splitting', 'caching', 'images']
            ),
          ]
        ),
        topic(
          'Frontend Testing',
          'Medium',
          'Choose unit, integration or end-to-end tests based on the risk being covered.',
          ['unit test', 'integration test', 'end-to-end', 'validation', 'error states', 'accessibility'],
          'Write the test cases you would want for a login form before implementing it.',
          [
            q(
              'What would you test in a login form, and at which test level?',
              ['validation', 'success', 'error', 'accessibility', 'integration']
            ),
          ]
        ),
        topic(
          'API Integration',
          'High',
          'Handle loading, empty, error and retry states, and avoid stale responses.',
          ['loading', 'empty state', 'error state', 'retry', 'cancellation', 'pagination'],
          'Implement a list screen with loading, empty, error and retry states.',
          [
            q(
              'How do you handle loading, empty and error states when calling an API?',
              ['loading', 'empty state', 'error state', 'retry', 'cancellation']
            ),
          ]
        ),
      ]),
    ],
    ['online-assessment', 'coding', 'technical', 'project', 'behavioral', 'hr']
  ),
  role(
    'backend-developer',
    'Backend Developer',
    'Designs APIs, data access layers and server-side services with attention to reliability and security.',
    ['backend developer', 'back end developer', 'api developer', 'server developer'],
    [
      group('API & Application', [
        topic(
          'Backend Language & Framework',
          'High',
          'Explain how routes, controllers, services, middleware and validation fit together.',
          ['routes', 'controllers', 'services', 'middleware', 'validation', 'error handling'],
          'Sketch the folder structure and request flow for a small Express or Spring service.',
          [
            q(
              'How do you structure a backend service so routes, business logic and data access stay separate?',
              ['routes', 'controllers', 'services', 'middleware', 'validation']
            ),
          ]
        ),
        topic(
          'REST API Design',
          'High',
          'Design clear resources, methods and error responses that clients can use reliably.',
          ['resources', 'HTTP methods', 'status codes', 'pagination', 'validation', 'versioning'],
          'Write the API contract for a job application feature, including error responses.',
          [
            q(
              'Design an API for managing job applications. What resources and endpoints would you expose?',
              ['resources', 'HTTP methods', 'status codes', 'pagination', 'validation']
            ),
          ]
        ),
        topic(
          'Authentication & Authorization',
          'High',
          'Distinguish authentication from authorization and protect APIs against common mistakes.',
          ['authentication', 'authorization', 'JWT or session', 'HTTPS', 'rate limiting', 'ownership checks'],
          'Describe how you would secure one endpoint and where ownership is checked.',
          [
            q(
              'How would you secure a REST API and stop one user from reading another user data?',
              ['authentication', 'authorization', 'JWT or session', 'HTTPS', 'ownership checks']
            ),
          ]
        ),
        topic(
          'Input Validation & Error Handling',
          'High',
          'Reject invalid input early and return consistent errors without leaking internals.',
          ['schema validation', 'sanitization', 'error response', 'logging', 'status codes', 'fail safely'],
          'Add validation to a request DTO and list every error case.',
          [
            q(
              'How do you prevent invalid data from reaching the database?',
              ['validation', 'schema', 'sanitization', 'error response', 'logging']
            ),
          ]
        ),
      ]),
      group('Data & Performance', [
        topic(
          'SQL & Indexing',
          'High',
          'Write correct queries and understand when an index helps or hurts.',
          ['joins', 'index', 'query plan', 'selectivity', 'write cost', 'transactions'],
          'Explain a query plan before and after adding an index.',
          [
            q(
              'When can adding an index hurt performance?',
              ['index', 'write cost', 'selectivity', 'query plan', 'storage']
            ),
          ]
        ),
        topic(
          'MongoDB & Data Modeling',
          'Medium',
          'Model documents around access patterns and choose embedding versus referencing deliberately.',
          ['documents', 'embedding', 'referencing', 'access patterns', 'indexes', 'consistency'],
          'Model one-to-many data for two different read patterns and compare the trade-offs.',
          [
            q(
              'How do you model one-to-many relationships in MongoDB?',
              ['embedding', 'referencing', 'access patterns', 'indexes', 'consistency']
            ),
          ]
        ),
        topic(
          'Transactions & ACID',
          'High',
          'Explain atomicity, isolation and durability using a realistic failure example.',
          ['atomicity', 'consistency', 'isolation', 'durability', 'transaction', 'rollback'],
          'Walk through a payment failure and explain what a transaction prevents.',
          [
            q(
              'Explain ACID properties with a payment example.',
              ['atomicity', 'consistency', 'isolation', 'durability', 'transaction']
            ),
          ]
        ),
        topic(
          'Caching',
          'High',
          'Use cache-aside patterns and handle invalidation and stale data honestly.',
          ['cache hit', 'cache miss', 'TTL', 'invalidation', 'consistency', 'Redis'],
          'Design a cache for a product listing and state what can become stale.',
          [
            q(
              'How would you design a cache for a read-heavy service?',
              ['cache hit or miss', 'TTL', 'invalidation', 'consistency', 'Redis']
            ),
          ]
        ),
      ]),
      group('Reliability & Architecture', [
        topic(
          'System Design',
          'High',
          'Reason about stateless services, load balancing, data stores and failure modes.',
          ['requirements', 'statelessness', 'load balancer', 'database', 'horizontal scaling', 'failure handling'],
          'Scale a single-server API to multiple instances and list the new problems it creates.',
          [
            q(
              'How would you scale a backend from one server to multiple instances?',
              ['statelessness', 'load balancer', 'session store', 'database', 'horizontal scaling']
            ),
          ]
        ),
        topic(
          'Microservices',
          'Medium',
          'Discuss boundaries, independent deployment and the operational cost of distribution.',
          ['domain boundaries', 'independent deployment', 'network failure', 'observability', 'complexity'],
          'Compare a monolith and microservices for one feature and defend the choice.',
          [
            q(
              'When would you choose microservices over a monolith?',
              ['domain boundaries', 'independent deployment', 'network failure', 'observability', 'complexity']
            ),
          ]
        ),
        topic(
          'Message Queues',
          'Medium',
          'Use asynchronous processing for decoupling and handle retries without duplicate side effects.',
          ['async', 'decoupling', 'retry', 'idempotency', 'backpressure', 'dead letter queue'],
          'Describe an asynchronous email workflow and how you would make it idempotent.',
          [
            q(
              'When would you use a message queue instead of a direct HTTP call?',
              ['async', 'decoupling', 'retry', 'idempotency', 'backpressure']
            ),
          ]
        ),
        topic(
          'Observability',
          'High',
          'Use logs, metrics and traces to diagnose production behaviour.',
          ['request id', 'logs', 'metrics', 'traces', 'alerting', 'privacy'],
          'List the logs and metrics you would add to a failing checkout request.',
          [
            q(
              'What would you log and monitor to debug a failing request in production?',
              ['request id', 'logs', 'metrics', 'traces', 'alerting']
            ),
          ]
        ),
        topic(
          'Backend Testing',
          'Medium',
          'Combine unit, integration and contract tests around real failure risks.',
          ['unit test', 'integration test', 'mocks', 'idempotency', 'error cases', 'test data'],
          'Write the test plan for a payment endpoint before implementation.',
          [
            q(
              'How would you test a payment endpoint?',
              ['unit test', 'integration test', 'mocks', 'idempotency', 'error cases']
            ),
          ]
        ),
      ]),
    ],
    ['online-assessment', 'coding', 'technical', 'project', 'system-design', 'behavioral', 'hr']
  ),
  role(
    'full-stack-developer',
    'Full Stack Developer',
    'Builds both client-side interfaces and server-side APIs, connecting them with databases.',
    ['full stack developer', 'fullstack developer', 'full-stack engineer', 'mern developer'],
    [
      group('Frontend Essentials', [
        topic(
          'React & Component Design',
          'High',
          'Build components with clear state ownership and predictable data flow.',
          ['component', 'props', 'state', 'composition', 're-render', 'keys'],
          'Break a page into components and document where each state lives.',
          [
            q(
              'How do you structure a React feature so components stay reusable?',
              ['component', 'props', 'state', 'composition', 're-render']
            ),
          ]
        ),
        topic(
          'JavaScript & TypeScript',
          'High',
          'Use language fundamentals and types to keep full-stack code predictable.',
          ['scope', 'closure', 'async', 'promise', 'types', 'narrowing'],
          'Explain one async bug you fixed and how types could have caught it earlier.',
          [
            q(
              'How do closures and asynchronous code interact in a React component?',
              ['closure', 'scope', 'async', 'promise', 'stale state']
            ),
          ]
        ),
        topic(
          'HTML, CSS & Accessibility',
          'Medium',
          'Build responsive, accessible interfaces with semantic markup.',
          ['semantic HTML', 'flexbox or grid', 'responsive design', 'keyboard', 'labels', 'contrast'],
          'Audit a form for labels, keyboard order and mobile layout.',
          [
            q(
              'How do you make a form accessible and responsive at the same time?',
              ['semantic HTML', 'labels', 'keyboard', 'responsive design', 'contrast']
            ),
          ]
        ),
      ]),
      group('Backend Essentials', [
        topic(
          'Node.js & Express / API Framework',
          'High',
          'Separate routes, controllers, services and middleware in a maintainable service.',
          ['routes', 'controllers', 'services', 'middleware', 'validation', 'error handling'],
          'Sketch the request flow for a full-stack feature from click to database.',
          [
            q(
              'Trace a request through a full-stack app from the React form to the database.',
              ['component', 'HTTP request', 'route', 'controller', 'database', 'response']
            ),
          ]
        ),
        topic(
          'REST API Integration',
          'High',
          'Design and consume APIs with validation, error states and authentication.',
          ['HTTP methods', 'status codes', 'validation', 'auth', 'error states', 'pagination'],
          'Build one feature end to end and document its API contract.',
          [
            q(
              'How do you design an API contract that a frontend can consume safely?',
              ['HTTP methods', 'status codes', 'validation', 'error states', 'pagination']
            ),
          ]
        ),
        topic(
          'Databases (SQL & MongoDB)',
          'High',
          'Choose a data model and query approach based on access patterns.',
          ['schema', 'joins', 'indexes', 'embedding', 'referencing', 'transactions'],
          'Compare SQL and MongoDB models for the same feature.',
          [
            q(
              'How do you choose between SQL and MongoDB for a new feature?',
              ['access patterns', 'schema', 'joins', 'embedding', 'consistency', 'indexes']
            ),
          ]
        ),
        topic(
          'Authentication & Security',
          'High',
          'Protect sessions, validate input and enforce ownership on both sides.',
          ['authentication', 'authorization', 'JWT or session', 'validation', 'ownership checks', 'HTTPS'],
          'List the security checks for a protected full-stack route.',
          [
            q(
              'Where should authentication and authorization checks live in a full-stack app?',
              ['authentication', 'authorization', 'middleware', 'ownership checks', 'validation']
            ),
          ]
        ),
      ]),
      group('Integration & Delivery', [
        topic(
          'Testing Full-Stack Features',
          'Medium',
          'Test the riskiest layers and the contract between frontend and backend.',
          ['unit test', 'integration test', 'end-to-end', 'contract', 'error states', 'test data'],
          'Write a test plan for a create-and-list feature.',
          [
            q(
              'How would you test a full-stack feature from the API to the UI?',
              ['unit test', 'integration test', 'end-to-end', 'contract', 'error states']
            ),
          ]
        ),
        topic(
          'Git & CI/CD',
          'Medium',
          'Keep changes reviewable and automate checks before deployment.',
          ['branch', 'pull request', 'review', 'tests', 'build', 'deployment'],
          'Describe the CI checks you would require before merging a feature.',
          [
            q(
              'What checks should run before a full-stack change is deployed?',
              ['review', 'tests', 'build', 'environment variables', 'deployment']
            ),
          ]
        ),
        topic(
          'System Design Basics',
          'High',
          'Explain how the frontend, API, database and cache fit together at scale.',
          ['requirements', 'API', 'database', 'caching', 'load balancing', 'failure handling'],
          'Design a small full-stack product and explain one scaling bottleneck.',
          [
            q(
              'How would you design a full-stack app that must handle growing traffic?',
              ['requirements', 'API', 'database', 'caching', 'load balancing', 'failure handling']
            ),
          ]
        ),
      ]),
    ],
    ['online-assessment', 'coding', 'technical', 'project', 'system-design', 'behavioral', 'hr']
  ),
  role(
    'data-analyst',
    'Data Analyst',
    'Turns data into clear business insight using SQL, spreadsheets, statistics and dashboards.',
    ['data analyst', 'business analyst', 'analytics analyst', 'bi analyst'],
    [
      group('SQL & Data Querying', [
        topic(
          'SQL Joins & Aggregation',
          'High',
          'Combine tables correctly and aggregate data without double counting.',
          ['inner join', 'left join', 'group by', 'having', 'where vs having', 'null handling'],
          'Write five queries against a sample sales schema and explain each join.',
          [
            q(
              'Explain the difference between WHERE and HAVING with an example.',
              ['where filters rows', 'having filters groups', 'aggregation', 'group by', 'example']
            ),
            q(
              'Write a query using GROUP BY to calculate monthly active users.',
              ['group by', 'date truncation', 'distinct users', 'having', 'null handling']
            ),
          ]
        ),
        topic(
          'Window Functions',
          'High',
          'Use ranking and running totals without collapsing rows.',
          ['partition by', 'order by', 'row_number', 'rank', 'running total', 'window frame'],
          'Write a ranking query and a running-total query on the same table.',
          [
            q(
              'What is a window function? Give a ranking example.',
              ['partition by', 'order by', 'row_number or rank', 'window', 'example']
            ),
          ]
        ),
        topic(
          'Query Performance',
          'Medium',
          'Read a query plan and improve slow analysis without guessing.',
          ['index', 'query plan', 'selectivity', 'filtering', 'data volume', 'trade-offs'],
          'Compare a slow query before and after adding a filter or index.',
          [
            q(
              'How would you investigate a SQL query that is suddenly much slower?',
              ['query plan', 'index', 'data volume', 'filtering', 'selectivity']
            ),
          ]
        ),
      ]),
      group('Data Handling', [
        topic(
          'Excel / Spreadsheet Analysis',
          'High',
          'Use formulas, pivots and lookups to answer business questions reproducibly.',
          ['pivot table', 'lookup', 'formula', 'data validation', 'duplicates', 'documentation'],
          'Build a pivot summary and document the formula logic.',
          [
            q(
              'How would you use a pivot table and lookup formulas to answer a business question?',
              ['pivot table', 'lookup', 'formula', 'data validation', 'documentation']
            ),
          ]
        ),
        topic(
          'Python & Pandas',
          'High',
          'Load, clean, group and summarise data with readable pandas code.',
          ['read data', 'filter', 'groupby', 'merge', 'missing values', 'types'],
          'Clean a messy CSV and produce three summary tables with pandas.',
          [
            q(
              'How would you use pandas to clean and summarise a messy dataset?',
              ['read data', 'missing values', 'filter', 'groupby', 'merge', 'types']
            ),
          ]
        ),
        topic(
          'Data Cleaning',
          'High',
          'Find missing, duplicate and inconsistent data and document every decision.',
          ['missing values', 'duplicates', 'outliers', 'validation', 'documentation', 'reproducibility'],
          'Write a cleaning checklist and apply it to a small dataset.',
          [
            q(
              'How would you clean a dataset containing missing and duplicate records?',
              ['missing values', 'duplicates', 'validation', 'documentation', 'reproducibility']
            ),
          ]
        ),
        topic(
          'ETL & Reporting Pipelines',
          'Medium',
          'Move data from sources to a reporting table with checks and a refresh schedule.',
          ['extract', 'transform', 'load', 'schedule', 'data quality', 'failure handling'],
          'Sketch a daily sales-report pipeline and list its quality checks.',
          [
            q(
              'Describe an ETL pipeline you would build for a daily sales report.',
              ['extract', 'transform', 'load', 'schedule', 'data quality', 'failure handling']
            ),
          ]
        ),
      ]),
      group('Statistics & Experimentation', [
        topic(
          'Descriptive Statistics',
          'High',
          'Summarise distributions and choose measures that do not mislead.',
          ['mean', 'median', 'percentile', 'spread', 'outliers', 'distribution'],
          'Summarise a metric with mean, median, percentiles and a chart.',
          [
            q(
              'When would you use the median instead of the mean?',
              ['outliers', 'skewed distribution', 'median', 'mean', 'example']
            ),
          ]
        ),
        topic(
          'Hypothesis Testing',
          'Medium',
          'Explain p-values, confidence and statistical significance without overclaiming.',
          ['null hypothesis', 'p-value', 'confidence interval', 'significance', 'sample size', 'limitations'],
          'Interpret a simple A/B test result and state two limitations.',
          [
            q(
              'Explain p-value and statistical significance to a non-technical stakeholder.',
              ['null hypothesis', 'p-value', 'confidence', 'significance', 'limitations']
            ),
          ]
        ),
        topic(
          'A/B Testing Basics',
          'Medium',
          'Design a comparison with a clear metric, random assignment and decision rule.',
          ['hypothesis', 'metric', 'random assignment', 'sample size', 'guardrail metric', 'decision rule'],
          'Design an A/B test for a dashboard change and define success.',
          [
            q(
              'How would you design an A/B test for a new dashboard feature?',
              ['hypothesis', 'metric', 'random assignment', 'sample size', 'guardrail metric', 'decision']
            ),
          ]
        ),
      ]),
      group('Visualisation & Communication', [
        topic(
          'Power BI / Tableau / Dashboards',
          'High',
          'Build dashboards that answer a specific question rather than display every field.',
          ['data model', 'visual choice', 'filters', 'drill-down', 'performance', 'clarity'],
          'Build a one-page dashboard for a weekly business review.',
          [
            q(
              'How would you design a dashboard for a leadership review?',
              ['question', 'audience', 'visual choice', 'filters', 'clarity']
            ),
          ]
        ),
        topic(
          'Data Storytelling',
          'High',
          'Lead with the finding, support it with evidence and state the next action.',
          ['headline', 'evidence', 'context', 'visual', 'recommendation', 'limitations'],
          'Turn one analysis into a five-slide narrative with a recommendation.',
          [
            q(
              'How would you present a data finding to a non-technical audience?',
              ['headline', 'evidence', 'context', 'visual', 'recommendation', 'limitations']
            ),
          ]
        ),
        topic(
          'Business Metrics & KPIs',
          'High',
          'Define metrics precisely and connect them to a decision.',
          ['KPI', 'north-star metric', 'definition', 'segmentation', 'guardrails', 'decision'],
          'Write a metric definition and one guardrail metric for a product feature.',
          [
            q(
              'How do you decide which metric should be the north-star KPI?',
              ['business goal', 'KPI definition', 'segmentation', 'guardrails', 'decision']
            ),
          ]
        ),
        topic(
          'Stakeholder Communication',
          'Medium',
          'Clarify the business question and communicate uncertainty and trade-offs.',
          ['question clarification', 'expectations', 'scope', 'uncertainty', 'recommendation', 'follow-up'],
          'Practise turning a vague request into a scoped analysis plan.',
          [
            q(
              'How would you translate a vague business request into a data analysis plan?',
              ['clarify question', 'scope', 'data sources', 'method', 'deliverable', 'follow-up']
            ),
          ]
        ),
      ]),
    ],
    ['online-assessment', 'technical', 'case-discussion', 'project', 'behavioral', 'hr']
  ),
  role(
    'data-scientist',
    'Data Scientist',
    'Applies statistics and machine learning to answer questions, evaluate models and communicate evidence.',
    ['data scientist', 'ds', 'applied scientist', 'machine learning scientist'],
    [
      group('Programming & Data', [
        topic(
          'Python for Data Science',
          'High',
          'Write readable analysis code with functions, notebooks and reproducible steps.',
          ['functions', 'notebooks', 'reproducibility', 'libraries', 'error handling', 'documentation'],
          'Turn an exploratory notebook into a small reproducible script.',
          [
            q(
              'How do you keep a data-science analysis reproducible?',
              ['functions', 'notebooks', 'fixed data', 'dependencies', 'random seed', 'documentation']
            ),
          ]
        ),
        topic(
          'Pandas & NumPy',
          'High',
          'Load, transform and summarise data efficiently with vectorised operations.',
          ['dataframe', 'groupby', 'merge', 'missing values', 'vectorisation', 'dtypes'],
          'Build a feature table from raw data using pandas and explain each transformation.',
          [
            q(
              'How would you use pandas to build a feature table for a model?',
              ['dataframe', 'filter', 'groupby', 'merge', 'missing values', 'features']
            ),
          ]
        ),
        topic(
          'SQL for Data Science',
          'High',
          'Extract and aggregate the right data without leaking information across time.',
          ['joins', 'group by', 'window function', 'time filters', 'null handling', 'leakage'],
          'Write a point-in-time query that avoids using future data.',
          [
            q(
              'How would you write a query that avoids using future information when building a training set?',
              ['time filter', 'point-in-time join', 'leakage', 'group by', 'validation']
            ),
          ]
        ),
      ]),
      group('Statistics', [
        topic(
          'Probability & Distributions',
          'Medium',
          'Choose distributions and reason about uncertainty and sampling.',
          ['probability', 'distribution', 'sampling', 'expected value', 'variance', 'uncertainty'],
          'Explain which distribution fits a count metric and why.',
          [
            q(
              'How do you reason about uncertainty in a small sample?',
              ['sample size', 'variance', 'confidence interval', 'distribution', 'limitations']
            ),
          ]
        ),
        topic(
          'Hypothesis Testing & A/B Testing',
          'High',
          'Design experiments, interpret results and avoid common statistical traps.',
          ['null hypothesis', 'p-value', 'power', 'sample size', 'guardrail metric', 'peeking'],
          'Design an A/B test and state the decision rule before looking at results.',
          [
            q(
              'How would you design and evaluate an A/B test for a recommendation feature?',
              ['hypothesis', 'metric', 'random assignment', 'sample size', 'significance', 'decision']
            ),
          ]
        ),
        topic(
          'Regression',
          'Medium',
          'Explain linear and logistic regression assumptions and interpretation.',
          ['linear regression', 'logistic regression', 'coefficients', 'assumptions', 'regularization', 'interpretation'],
          'Interpret model coefficients for a simple business question.',
          [
            q(
              'How do you interpret the coefficients of a regression model?',
              ['coefficients', 'direction', 'magnitude', 'assumptions', 'causation vs correlation']
            ),
          ]
        ),
      ]),
      group('Machine Learning', [
        topic(
          'Supervised Learning',
          'High',
          'Choose a model, split data correctly and explain the learning objective.',
          ['classification', 'regression', 'train test split', 'cross validation', 'baseline', 'model choice'],
          'Train a baseline and one stronger model on the same split and compare.',
          [
            q(
              'Explain supervised learning and how you would choose a baseline model.',
              ['labels', 'features', 'classification or regression', 'baseline', 'validation']
            ),
          ]
        ),
        topic(
          'Unsupervised Learning',
          'Medium',
          'Use clustering or dimensionality reduction when no labels are available.',
          ['clustering', 'k-means', 'distance', 'dimensionality reduction', 'PCA', 'interpretation'],
          'Cluster a small dataset and explain what the groups mean.',
          [
            q(
              'When would you use clustering, and how would you evaluate the result?',
              ['no labels', 'clustering', 'distance', 'interpretation', 'validation']
            ),
          ]
        ),
        topic(
          'Feature Engineering',
          'High',
          'Create features that are available at prediction time and genuinely informative.',
          ['feature creation', 'encoding', 'scaling', 'leakage', 'availability at prediction', 'selection'],
          'Build five features for a churn model and justify each one.',
          [
            q(
              'What feature engineering steps would you take for a churn model?',
              ['feature creation', 'encoding', 'scaling', 'leakage', 'availability', 'selection']
            ),
          ]
        ),
        topic(
          'Model Evaluation',
          'High',
          'Choose metrics that reflect the problem and explain confusion-matrix trade-offs.',
          ['precision', 'recall', 'F1', 'ROC AUC', 'confusion matrix', 'class imbalance'],
          'Pick a metric for a fraud model and defend it against a false-negative cost.',
          [
            q(
              'Compare precision and recall and explain when each matters more.',
              ['precision', 'recall', 'false positives', 'false negatives', 'class imbalance', 'example']
            ),
          ]
        ),
        topic(
          'Overfitting & Regularization',
          'High',
          'Diagnose overfitting from validation behaviour and reduce it deliberately.',
          ['train vs validation', 'overfitting', 'regularization', 'L1', 'L2', 'complexity'],
          'Explain a learning curve and choose one regularisation method.',
          [
            q(
              'What is overfitting, how do you detect it and how do you reduce it?',
              ['train vs validation', 'overfitting', 'regularization', 'complexity', 'cross validation']
            ),
          ]
        ),
      ]),
      group('Communication & Deployment', [
        topic(
          'Data Storytelling',
          'Medium',
          'Explain model findings and uncertainty to non-technical stakeholders.',
          ['headline', 'evidence', 'uncertainty', 'visual', 'recommendation', 'limitations'],
          'Present one model result with a clear recommendation and limitation.',
          [
            q(
              'How would you explain model uncertainty to a business stakeholder?',
              ['uncertainty', 'confidence', 'impact', 'plain language', 'limitations']
            ),
          ]
        ),
        topic(
          'ML Deployment Basics',
          'Medium',
          'Discuss how a model becomes a reliable service and what must be monitored.',
          ['batch vs real-time', 'API', 'monitoring', 'drift', 'versioning', 'rollback'],
          'Sketch the deployment path for a churn model and list monitoring signals.',
          [
            q(
              'How would you deploy a model and monitor it after release?',
              ['batch or real-time', 'API', 'monitoring', 'drift', 'versioning', 'rollback']
            ),
          ]
        ),
      ]),
    ],
    ['online-assessment', 'coding', 'technical', 'case-discussion', 'project', 'behavioral', 'hr']
  ),
  role(
    'ai-ml-engineer',
    'AI/ML Engineer',
    'Builds, evaluates and deploys machine-learning systems with strong programming and data foundations.',
    ['ai ml engineer', 'ai engineer', 'ml engineer', 'machine learning engineer', 'deep learning engineer'],
    [
      group('Programming & Mathematical Foundations', [
        topic(
          'Python for ML',
          'High',
          'Write clean training and inference code with reproducible experiments.',
          ['functions', 'classes', 'notebooks or scripts', 'reproducibility', 'dependencies', 'error handling'],
          'Convert a notebook experiment into a script with a fixed seed and saved config.',
          [
            q(
              'How do you make a machine-learning experiment reproducible?',
              ['fixed seed', 'data version', 'config', 'dependencies', 'logging', 'evaluation']
            ),
          ]
        ),
        topic(
          'Linear Algebra & Calculus for ML',
          'Medium',
          'Explain vectors, matrices, gradients and why they matter in model training.',
          ['vectors', 'matrices', 'matrix multiplication', 'gradient', 'derivative', 'optimisation'],
          'Work through one gradient-descent update by hand for a simple loss.',
          [
            q(
              'Why are gradients central to training a neural network?',
              ['loss', 'gradient', 'parameters', 'gradient descent', 'learning rate']
            ),
          ]
        ),
        topic(
          'Data Structures for ML',
          'Medium',
          'Use efficient data handling for large datasets and training pipelines.',
          ['arrays', 'hash map', 'batching', 'memory', 'complexity', 'data loading'],
          'Explain how batching changes memory use during training.',
          [
            q(
              'How would you handle a dataset that does not fit in memory?',
              ['batching', 'data loader', 'streaming', 'memory', 'shuffling', 'checkpointing']
            ),
          ]
        ),
      ]),
      group('Machine Learning', [
        topic(
          'Supervised Learning',
          'High',
          'Frame a prediction problem, choose a model and validate it honestly.',
          ['labels', 'features', 'classification', 'regression', 'baseline', 'validation'],
          'Frame a real prediction problem and define the label and success metric.',
          [
            q(
              'Explain supervised versus unsupervised learning with real examples.',
              ['labels', 'classification', 'regression', 'clustering', 'example']
            ),
          ]
        ),
        topic(
          'Unsupervised Learning',
          'Medium',
          'Apply clustering or dimensionality reduction and interpret the output carefully.',
          ['clustering', 'k-means', 'PCA', 'distance', 'interpretation', 'validation'],
          'Cluster customer data and explain what you can and cannot conclude.',
          [
            q(
              'How would you use clustering in a customer segmentation problem?',
              ['clustering', 'features', 'distance', 'interpretation', 'validation']
            ),
          ]
        ),
        topic(
          'Feature Engineering',
          'High',
          'Build features available at inference time and avoid leakage.',
          ['feature creation', 'encoding', 'scaling', 'leakage', 'availability', 'selection'],
          'List features for a recommendation model and mark any leakage risk.',
          [
            q(
              'How do you detect and prevent data leakage in feature engineering?',
              ['prediction time', 'future data', 'leakage', 'validation', 'feature pipeline']
            ),
          ]
        ),
        topic(
          'Model Evaluation',
          'High',
          'Select metrics, validate properly and explain trade-offs.',
          ['precision', 'recall', 'F1', 'ROC AUC', 'cross validation', 'class imbalance'],
          'Choose metrics for a medical screening model and justify the trade-off.',
          [
            q(
              'Which metrics would you use for an imbalanced classification problem and why?',
              ['precision', 'recall', 'F1', 'ROC AUC', 'class imbalance', 'trade-off']
            ),
          ]
        ),
        topic(
          'Overfitting & Regularization',
          'High',
          'Diagnose overfitting and use data, model and optimisation controls to reduce it.',
          ['train vs validation', 'overfitting', 'dropout', 'weight decay', 'early stopping', 'augmentation'],
          'Explain how you would reduce overfitting in a small image dataset.',
          [
            q(
              'What is regularization, and how do L1 and L2 differ?',
              ['regularization', 'L1', 'L2', 'sparsity', 'weight penalty', 'overfitting']
            ),
          ]
        ),
      ]),
      group('Deep Learning', [
        topic(
          'Neural Networks',
          'High',
          'Explain forward propagation, loss, backpropagation and optimisation.',
          ['layers', 'activation', 'loss', 'backpropagation', 'gradient descent', 'learning rate'],
          'Draw a small network and trace one forward and backward pass.',
          [
            q(
              'How does gradient descent update model weights?',
              ['loss', 'gradient', 'weights', 'learning rate', 'update rule']
            ),
          ]
        ),
        topic(
          'CNNs',
          'Medium',
          'Explain convolution, pooling and why CNNs suit image data.',
          ['convolution', 'filter', 'pooling', 'receptive field', 'translation invariance', 'parameters'],
          'Compare a CNN and a fully connected network for images.',
          [
            q(
              'Why are convolutional layers useful for image data?',
              ['convolution', 'local patterns', 'parameter sharing', 'pooling', 'translation invariance']
            ),
          ]
        ),
        topic(
          'RNNs & Sequence Models',
          'Medium',
          'Explain sequence modelling, vanishing gradients and when transformers are preferred.',
          ['sequence', 'hidden state', 'vanishing gradient', 'LSTM', 'GRU', 'attention'],
          'Compare an RNN and a transformer for a text task.',
          [
            q(
              'What problem do RNNs have with long sequences, and how do LSTMs or transformers help?',
              ['sequence', 'hidden state', 'vanishing gradient', 'LSTM', 'attention']
            ),
          ]
        ),
        topic(
          'Transformers & Attention',
          'High',
          'Explain self-attention, positional information and the cost of long contexts.',
          ['self-attention', 'query key value', 'positional encoding', 'multi-head', 'context length', 'compute cost'],
          'Explain attention to a teammate using a small sentence example.',
          [
            q(
              'Explain the attention mechanism used in transformer models.',
              ['query', 'key', 'value', 'self-attention', 'positional encoding', 'context']
            ),
          ]
        ),
        topic(
          'PyTorch / TensorFlow',
          'High',
          'Use a framework to build, train and debug a model rather than only call fit().',
          ['tensors', 'dataset', 'dataloader', 'optimizer', 'loss', 'checkpoint'],
          'Build a minimal training loop and checkpoint the model.',
          [
            q(
              'Walk through a minimal PyTorch training loop.',
              ['dataset', 'dataloader', 'forward pass', 'loss', 'backward pass', 'optimizer step']
            ),
          ]
        ),
      ]),
      group('Data Handling', [
        topic(
          'NumPy & Pandas',
          'High',
          'Prepare and inspect data efficiently before training.',
          ['array', 'dataframe', 'groupby', 'merge', 'missing values', 'dtypes'],
          'Build a preprocessing script that outputs train and validation tables.',
          [
            q(
              'How would you prepare a tabular dataset for training?',
              ['missing values', 'encoding', 'scaling', 'train validation split', 'leakage', 'dtypes']
            ),
          ]
        ),
        topic(
          'SQL & Data Extraction',
          'Medium',
          'Extract training data with correct time boundaries and joins.',
          ['joins', 'filters', 'aggregation', 'time boundaries', 'leakage', 'data quality'],
          'Write a query that builds a point-in-time training set.',
          [
            q(
              'How do you build a training dataset without leaking future information?',
              ['time boundaries', 'point-in-time join', 'leakage', 'aggregation', 'validation']
            ),
          ]
        ),
      ]),
      group('Production ML', [
        topic(
          'MLOps & Deployment',
          'High',
          'Package, serve, version and roll back models reliably.',
          ['packaging', 'API serving', 'batch vs real-time', 'versioning', 'rollback', 'CI/CD'],
          'Describe the deployment path for a model behind a REST API.',
          [
            q(
              'Walk through how you would deploy a model behind a REST API.',
              ['packaging', 'API serving', 'input validation', 'latency', 'monitoring', 'rollback']
            ),
          ]
        ),
        topic(
          'Model Monitoring & Data Drift',
          'High',
          'Monitor quality, input drift, latency and fallback behaviour after release.',
          ['data drift', 'concept drift', 'quality metrics', 'latency', 'alerts', 'fallback'],
          'Define five production signals for a recommendation model.',
          [
            q(
              'How do you detect and handle data drift in production?',
              ['data drift', 'input distribution', 'quality metrics', 'alerts', 'retraining', 'fallback']
            ),
          ]
        ),
        topic(
          'ML Pipelines',
          'Medium',
          'Automate preprocessing, training and evaluation with reproducible steps.',
          ['preprocessing', 'training', 'evaluation', 'orchestration', 'versioning', 'reproducibility'],
          'Sketch a pipeline from raw data to a registered model.',
          [
            q(
              'How would you design an end-to-end ML pipeline?',
              ['data ingestion', 'preprocessing', 'training', 'evaluation', 'versioning', 'monitoring']
            ),
          ]
        ),
        topic(
          'LLM Application Basics',
          'Medium',
          'Discuss retrieval, evaluation and hallucination risk without overclaiming.',
          ['prompting', 'retrieval', 'grounding', 'evaluation', 'hallucination', 'privacy'],
          'Design a small retrieval-based assistant and list evaluation checks.',
          [
            q(
              'How would you evaluate a retrieval-augmented assistant for hallucinations?',
              ['retrieval quality', 'grounding', 'evaluation set', 'hallucination', 'human review']
            ),
          ]
        ),
      ]),
    ],
    ['online-assessment', 'coding', 'technical', 'ml-system-design', 'project', 'behavioral', 'hr']
  ),
  role(
    'java-developer',
    'Java Developer',
    'Builds enterprise services with Java, object-oriented design and relational databases.',
    ['java developer', 'java engineer', 'spring boot developer', 'backend java developer'],
    [
      group('Java Core', [
        topic(
          'Object-Oriented Design in Java',
          'High',
          'Apply encapsulation, interfaces and composition to keep enterprise code maintainable.',
          ['encapsulation', 'inheritance', 'polymorphism', 'abstraction', 'composition', 'interfaces'],
          'Refactor a class hierarchy and explain where composition is better.',
          [
            q(
              'Explain the four OOP principles and how you apply them in Java.',
              ['encapsulation', 'inheritance', 'polymorphism', 'abstraction', 'composition']
            ),
          ]
        ),
        topic(
          'Collections & Generics',
          'High',
          'Choose the right collection and use generics safely.',
          ['List', 'Set', 'Map', 'complexity', 'generics', 'type safety'],
          'Compare ArrayList, LinkedList and HashMap for three access patterns.',
          [
            q(
              'How do you choose between a List, Set and Map in Java?',
              ['ordering', 'uniqueness', 'key lookup', 'complexity', 'example']
            ),
          ]
        ),
        topic(
          'Exceptions & Resource Handling',
          'Medium',
          'Handle checked and unchecked errors and close resources safely.',
          ['checked exception', 'unchecked exception', 'try catch', 'finally', 'try-with-resources', 'logging'],
          'Review a method that leaks a resource and fix it.',
          [
            q(
              'How do you handle exceptions and resources in Java?',
              ['checked exception', 'unchecked exception', 'try catch', 'try-with-resources', 'logging']
            ),
          ]
        ),
        topic(
          'Concurrency & JVM Basics',
          'High',
          'Explain threads, shared state and the memory model at a practical level.',
          ['thread', 'executor', 'synchronization', 'shared state', 'JVM memory', 'garbage collection'],
          'Explain how you would make a shared counter thread-safe.',
          [
            q(
              'How would you make a shared counter thread-safe in Java?',
              ['thread', 'race condition', 'synchronization', 'atomic', 'executor']
            ),
          ]
        ),
      ]),
      group('Spring & APIs', [
        topic(
          'Spring Boot Fundamentals',
          'High',
          'Explain dependency injection, configuration and application structure.',
          ['dependency injection', 'beans', 'configuration', 'profiles', 'starters', 'application context'],
          'Sketch the packages and beans for a small Spring Boot service.',
          [
            q(
              'How does dependency injection work in Spring, and why is it useful?',
              ['dependency injection', 'beans', 'application context', 'testability', 'configuration']
            ),
          ]
        ),
        topic(
          'REST Controllers & Validation',
          'High',
          'Design controllers with validation, error handling and clear status codes.',
          ['controller', 'request mapping', 'validation', 'exception handler', 'status codes', 'DTO'],
          'Write the controller contract for a create-and-list feature.',
          [
            q(
              'How do you design a Spring REST controller with validation and error handling?',
              ['controller', 'DTO', 'validation', 'exception handler', 'status codes']
            ),
          ]
        ),
        topic(
          'Spring Data JPA & Hibernate',
          'High',
          'Model entities and relationships and avoid common ORM pitfalls.',
          ['entity', 'repository', 'relationship', 'lazy loading', 'N+1', 'transaction'],
          'Explain an N+1 query problem and how you would fix it.',
          [
            q(
              'How would you detect and fix an N+1 query problem in JPA?',
              ['lazy loading', 'N+1', 'fetch join', 'query count', 'performance']
            ),
          ]
        ),
        topic(
          'Security',
          'High',
          'Protect endpoints with authentication, authorization and ownership checks.',
          ['authentication', 'authorization', 'Spring Security', 'JWT or session', 'ownership checks', 'HTTPS'],
          'Describe the security filter chain for a protected API.',
          [
            q(
              'How do you secure a Spring Boot API?',
              ['authentication', 'authorization', 'Spring Security', 'JWT or session', 'ownership checks']
            ),
          ]
        ),
      ]),
      group('Data & Testing', [
        topic(
          'SQL & Transactions',
          'High',
          'Write correct relational queries and reason about transaction boundaries.',
          ['joins', 'index', 'transaction', 'isolation', 'rollback', 'ACID'],
          'Explain where a transaction should start and end in a service method.',
          [
            q(
              'How do you decide transaction boundaries in a service method?',
              ['transaction', 'atomicity', 'rollback', 'isolation', 'service layer']
            ),
          ]
        ),
        topic(
          'JUnit & Mockito',
          'Medium',
          'Write focused unit tests and integration tests around real risks.',
          ['unit test', 'integration test', 'mocks', 'assertions', 'test data', 'coverage'],
          'Write the test cases for a service method with two dependencies.',
          [
            q(
              'How do you test a service method that depends on a repository?',
              ['unit test', 'mocks', 'integration test', 'assertions', 'error cases']
            ),
          ]
        ),
        topic(
          'Maven / Gradle & CI',
          'Medium',
          'Build reproducibly and automate tests before deployment.',
          ['build tool', 'dependencies', 'test phase', 'CI', 'versioning', 'deployment'],
          'Describe the CI pipeline for a Java service.',
          [
            q(
              'What should a CI pipeline run before a Java service is deployed?',
              ['build', 'unit tests', 'integration tests', 'static checks', 'artifact version']
            ),
          ]
        ),
      ]),
      group('Architecture', [
        topic(
          'Microservices',
          'Medium',
          'Discuss service boundaries, communication and operational cost.',
          ['domain boundaries', 'independent deployment', 'network failure', 'observability', 'complexity'],
          'Compare a monolith and microservices for an enterprise module.',
          [
            q(
              'When would you use microservices with Spring Boot, and what are the costs?',
              ['domain boundaries', 'independent deployment', 'network failure', 'observability', 'complexity']
            ),
          ]
        ),
        topic(
          'System Design',
          'High',
          'Structure an enterprise design around requirements, data and failure.',
          ['requirements', 'API', 'database', 'caching', 'scalability', 'failure handling'],
          'Design a small order service and defend its storage choice.',
          [
            q(
              'How would you design an order service that must not lose requests?',
              ['requirements', 'API', 'database', 'transactions', 'queue', 'failure handling']
            ),
          ]
        ),
      ]),
    ],
    ['online-assessment', 'coding', 'technical', 'project', 'system-design', 'behavioral', 'hr']
  ),
  role(
    'cloud-engineer',
    'Cloud Engineer',
    'Builds and operates cloud infrastructure, deployments and monitoring with reliability and security in mind.',
    ['cloud engineer', 'devops engineer', 'platform engineer', 'infrastructure engineer', 'sre'],
    [
      group('Cloud Fundamentals', [
        topic(
          'Cloud Service Models',
          'High',
          'Explain IaaS, PaaS and SaaS and choose a model based on control and operational cost.',
          ['IaaS', 'PaaS', 'SaaS', 'shared responsibility', 'control', 'operational cost'],
          'Map five services you use to IaaS, PaaS or SaaS and justify each.',
          [
            q(
              'Explain IaaS, PaaS and SaaS with examples and trade-offs.',
              ['IaaS', 'PaaS', 'SaaS', 'control', 'operational cost', 'example']
            ),
          ]
        ),
        topic(
          'AWS Core Services',
          'High',
          'Explain compute, storage, networking and identity services at a working level.',
          ['EC2', 'S3', 'VPC', 'IAM', 'RDS', 'Lambda'],
          'Describe a simple three-tier architecture using AWS services.',
          [
            q(
              'How would you design a simple web application on AWS?',
              ['compute', 'storage', 'database', 'VPC', 'IAM', 'monitoring']
            ),
          ]
        ),
        topic(
          'Azure & Multi-Cloud Basics',
          'Medium',
          'Compare equivalent services and avoid assuming identical behaviour across providers.',
          ['Azure', 'resource group', 'virtual network', 'identity', 'service equivalence', 'portability'],
          'Map three AWS services to Azure equivalents and note differences.',
          [
            q(
              'How would you approach a multi-cloud or Azure-based design?',
              ['service equivalence', 'identity', 'networking', 'portability', 'cost']
            ),
          ]
        ),
        topic(
          'Identity & Cost Awareness',
          'High',
          'Apply least privilege and reason about cost drivers.',
          ['IAM', 'least privilege', 'roles', 'billing', 'cost drivers', 'tags'],
          'Review an IAM policy and remove unnecessary permissions.',
          [
            q(
              'How do you apply least privilege in a cloud environment?',
              ['IAM', 'roles', 'least privilege', 'scopes', 'audit']
            ),
          ]
        ),
      ]),
      group('Linux & Networking', [
        topic(
          'Linux Administration',
          'High',
          'Use the command line to inspect processes, logs, permissions and disk usage.',
          ['processes', 'logs', 'permissions', 'disk', 'systemd', 'troubleshooting'],
          'Diagnose a full disk on a Linux server using commands.',
          [
            q(
              'How would you troubleshoot a Linux server with high disk usage?',
              ['disk usage', 'logs', 'processes', 'permissions', 'cleanup', 'monitoring']
            ),
          ]
        ),
        topic(
          'Networking & DNS',
          'High',
          'Explain IP, DNS, routing and load balancing in a cloud setup.',
          ['IP', 'subnet', 'DNS', 'routing', 'load balancer', 'firewall'],
          'Trace a request from DNS to a load-balanced service.',
          [
            q(
              'How does traffic reach a service in a VPC?',
              ['DNS', 'subnet', 'route table', 'load balancer', 'security group', 'service']
            ),
          ]
        ),
        topic(
          'Security Groups & Firewalls',
          'Medium',
          'Limit network access and explain the difference between network and identity controls.',
          ['security group', 'firewall', 'ports', 'least privilege', 'network segmentation', 'audit'],
          'Write the minimum inbound rules for a web service.',
          [
            q(
              'How would you restrict access to a database in the cloud?',
              ['private subnet', 'security group', 'least privilege', 'no public access', 'audit']
            ),
          ]
        ),
      ]),
      group('Containers & Infrastructure as Code', [
        topic(
          'Docker',
          'High',
          'Build small, reproducible images and understand layers and runtime configuration.',
          ['image', 'container', 'Dockerfile', 'layers', 'volumes', 'environment variables'],
          'Write a Dockerfile for a small API and reduce its image size.',
          [
            q(
              'How would you build and optimise a Docker image for an API?',
              ['Dockerfile', 'layers', 'small base image', 'cache', 'environment variables', 'security']
            ),
          ]
        ),
        topic(
          'Kubernetes',
          'High',
          'Explain pods, deployments, services and scaling at a working level.',
          ['pod', 'deployment', 'service', 'configmap', 'secret', 'horizontal scaling'],
          'Deploy a small service to Kubernetes and explain each object.',
          [
            q(
              'Explain how a deployment, pod and service work together in Kubernetes.',
              ['deployment', 'pod', 'service', 'replicas', 'networking', 'scaling']
            ),
          ]
        ),
        topic(
          'Terraform',
          'High',
          'Manage infrastructure declaratively with state, modules and review.',
          ['provider', 'resource', 'state', 'plan', 'apply', 'module'],
          'Write a plan for a small VPC and review it before applying.',
          [
            q(
              'How does Terraform plan and apply infrastructure changes?',
              ['provider', 'resource', 'state', 'plan', 'apply', 'drift']
            ),
          ]
        ),
        topic(
          'CI/CD',
          'High',
          'Automate build, test and deployment with safe rollout and rollback.',
          ['pipeline', 'build', 'test', 'artifact', 'deployment', 'rollback'],
          'Design a pipeline from commit to staging deployment.',
          [
            q(
              'What does a safe CI/CD pipeline look like from commit to production?',
              ['build', 'test', 'artifact', 'staging', 'approval', 'rollback']
            ),
          ]
        ),
      ]),
      group('Operations & Reliability', [
        topic(
          'Monitoring & Logging',
          'High',
          'Use metrics, logs and alerts to detect and diagnose incidents.',
          ['metrics', 'logs', 'traces', 'alerts', 'dashboards', 'SLO'],
          'Define alerts for a web service and avoid noisy thresholds.',
          [
            q(
              'What would you monitor for a production web service?',
              ['latency', 'error rate', 'saturation', 'logs', 'alerts', 'SLO']
            ),
          ]
        ),
        topic(
          'Incident Response & Reliability',
          'Medium',
          'Contain incidents, communicate clearly and follow up with root cause actions.',
          ['detect', 'contain', 'communicate', 'root cause', 'postmortem', 'prevention'],
          'Walk through an incident timeline and list follow-up actions.',
          [
            q(
              'How would you handle a production outage from detection to postmortem?',
              ['detect', 'contain', 'communicate', 'root cause', 'postmortem', 'prevention']
            ),
          ]
        ),
        topic(
          'Serverless & Managed Services',
          'Medium',
          'Choose managed services when they reduce operational burden without hiding risk.',
          ['serverless', 'Lambda', 'managed database', 'cold start', 'limits', 'cost'],
          'Compare a serverless function and a container for a small workload.',
          [
            q(
              'When would you choose serverless over containers?',
              ['workload', 'cold start', 'operations', 'cost', 'limits', 'scaling']
            ),
          ]
        ),
      ]),
    ],
    ['online-assessment', 'technical', 'hands-on', 'project', 'system-design', 'behavioral', 'hr']
  ),
  role(
    'cybersecurity-analyst',
    'Cybersecurity Analyst',
    'Monitors, investigates and reduces security risk across systems, networks and applications.',
    ['cybersecurity analyst', 'security analyst', 'soc analyst', 'information security analyst'],
    [
      group('Security Fundamentals', [
        topic(
          'Security Principles',
          'High',
          'Apply confidentiality, integrity, availability and least privilege to everyday decisions.',
          ['CIA triad', 'least privilege', 'defence in depth', 'risk', 'threat', 'vulnerability'],
          'Map one system to the CIA triad and list its main risks.',
          [
            q(
              'Explain the CIA triad and apply it to a web application.',
              ['confidentiality', 'integrity', 'availability', 'risk', 'example']
            ),
          ]
        ),
        topic(
          'Authentication & Access Control',
          'High',
          'Explain authentication, authorization and common access-control failures.',
          ['authentication', 'authorization', 'MFA', 'least privilege', 'RBAC', 'session'],
          'Review an access-control design and identify one weakness.',
          [
            q(
              'How would you design access control for an internal application?',
              ['authentication', 'authorization', 'RBAC', 'least privilege', 'audit']
            ),
          ]
        ),
        topic(
          'Cryptography Basics',
          'Medium',
          'Distinguish hashing, encryption and signing and use them for the right purpose.',
          ['hashing', 'encryption', 'signing', 'symmetric', 'asymmetric', 'key management'],
          'Explain where to use hashing and where to use encryption.',
          [
            q(
              'What is the difference between hashing and encryption?',
              ['hashing', 'encryption', 'one-way', 'reversible', 'key management', 'use case']
            ),
          ]
        ),
      ]),
      group('Networks & Systems', [
        topic(
          'Computer Networks',
          'High',
          'Trace traffic and explain DNS, TCP/IP, ports and common network attacks.',
          ['TCP/IP', 'DNS', 'ports', 'firewall', 'packet capture', 'attack surface'],
          'Trace a suspicious connection and list the evidence you would collect.',
          [
            q(
              'How would you investigate suspicious network traffic?',
              ['logs', 'packet capture', 'ports', 'DNS', 'baseline', 'evidence']
            ),
          ]
        ),
        topic(
          'Linux Security',
          'High',
          'Inspect permissions, processes and logs on Linux systems.',
          ['permissions', 'users', 'processes', 'logs', 'sudo', 'hardening'],
          'Audit a Linux host for weak permissions and unnecessary services.',
          [
            q(
              'How would you harden a Linux server?',
              ['permissions', 'users', 'services', 'patching', 'logging', 'least privilege']
            ),
          ]
        ),
        topic(
          'Web Security',
          'High',
          'Explain common web risks and how to test for them safely.',
          ['OWASP Top 10', 'injection', 'XSS', 'broken access control', 'validation', 'safe testing'],
          'Review a login flow for injection and access-control risks.',
          [
            q(
              'How would you test a web application for common security issues?',
              ['OWASP Top 10', 'injection', 'XSS', 'access control', 'validation', 'safe testing']
            ),
          ]
        ),
      ]),
      group('Detection & Response', [
        topic(
          'SIEM & Log Analysis',
          'High',
          'Use logs and correlation to detect suspicious behaviour without drowning in noise.',
          ['log sources', 'correlation', 'alert', 'false positive', 'baseline', 'triage'],
          'Write three detection ideas for failed-login behaviour.',
          [
            q(
              'How would you use a SIEM to detect a brute-force attack?',
              ['log sources', 'correlation', 'threshold', 'false positives', 'triage', 'response']
            ),
          ]
        ),
        topic(
          'Incident Response',
          'High',
          'Follow a clear sequence from detection to containment, eradication and recovery.',
          ['detect', 'contain', 'eradicate', 'recover', 'evidence', 'postmortem'],
          'Walk through a phishing incident response timeline.',
          [
            q(
              'What are the phases of incident response, and what would you do first?',
              ['detect', 'contain', 'eradicate', 'recover', 'evidence', 'communication']
            ),
          ]
        ),
        topic(
          'Risk & Vulnerability Management',
          'Medium',
          'Prioritise findings based on impact, exploitability and business context.',
          ['vulnerability', 'severity', 'exploitability', 'impact', 'patch', 'risk acceptance'],
          'Prioritise five findings and justify the order.',
          [
            q(
              'How would you prioritise vulnerability findings?',
              ['severity', 'exploitability', 'asset criticality', 'impact', 'patch', 'risk']
            ),
          ]
        ),
        topic(
          'Cloud Security Basics',
          'Medium',
          'Explain shared responsibility, identity risk and exposed storage.',
          ['shared responsibility', 'IAM', 'storage exposure', 'logging', 'least privilege', 'misconfiguration'],
          'Review a cloud storage policy for public exposure risk.',
          [
            q(
              'What cloud misconfigurations would you check first?',
              ['public storage', 'IAM', 'logging', 'network exposure', 'least privilege', 'audit']
            ),
          ]
        ),
      ]),
    ],
    ['online-assessment', 'technical', 'scenario', 'project', 'behavioral', 'hr']
  ),
]);

export const findRoleDefinition = (value) => {
  const token = String(value || '').trim().toLowerCase();
  if (!token) return null;
  const compact = token.replace(/[^a-z0-9]+/g, ' ');
  return (
    ROLE_PREP.find((entry) => entry.id === token) ||
    ROLE_PREP.find((entry) => entry.title.toLowerCase() === token) ||
    ROLE_PREP.find((entry) => entry.aliases.includes(compact)) ||
    ROLE_PREP.find((entry) => entry.aliases.some((alias) => compact.includes(alias) || alias.includes(compact))) ||
    null
  );
};

export const roleOptions = () =>
  ROLE_PREP.map((entry) => ({
    id: entry.id,
    title: entry.title,
    summary: entry.summary,
    roundCount: entry.roundIds.length,
    topicCount: entry.topicGroups.reduce((total, groupEntry) => total + groupEntry.topics.length, 0),
  }));

const company = (definition) => ({
  verificationStatus: 'public-overview',
  ...definition,
  roles: definition.roles.map((entry) => ({
    ...entry,
    title: findRoleDefinition(entry.roleId)?.title || entry.roleId,
  })),
});

/**
 * Public overview seed data. Sources are official company websites/careers
 * pages. Do not add salaries, exact current hiring rounds, interview questions
 * or claims about internal teams here.
 */
export const COMPANY_SEED = Object.freeze([
  company({
    slug: 'microsoft',
    name: 'Microsoft',
    industry: 'Technology',
    website: 'https://www.microsoft.com',
    headquarters: 'Redmond, Washington, United States',
    description:
      'A global technology company building cloud infrastructure, productivity software, developer tools and AI-powered products.',
    overview:
      'Microsoft publicly describes products and platforms across cloud computing, productivity, gaming, developer tools and enterprise software. This profile summarises public information; interview preparation below is general guidance for the selected role.',
    productsAndServices: ['Microsoft Azure', 'Microsoft 365', 'Windows', 'GitHub', 'Dynamics 365', 'Xbox'],
    technologyAreas: ['Cloud computing', 'Artificial intelligence', 'Developer tools', 'Productivity software', 'Gaming'],
    roles: [
      { roleId: 'software-engineer', focus: 'Software engineering and distributed systems' },
      { roleId: 'ai-ml-engineer', focus: 'AI and cloud-based machine learning' },
      { roleId: 'data-analyst', focus: 'Product and business analytics' },
      { roleId: 'frontend-developer', focus: 'Web and product experiences' },
      { roleId: 'cloud-engineer', focus: 'Cloud infrastructure and platform operations' },
    ],
    officialCareersUrl: 'https://careers.microsoft.com',
    sources: [
      { label: 'Microsoft official website', url: 'https://www.microsoft.com', type: 'official-website' },
      { label: 'Microsoft Careers', url: 'https://careers.microsoft.com', type: 'official-careers' },
    ],
  }),
  company({
    slug: 'google',
    name: 'Google',
    industry: 'Technology',
    website: 'https://about.google',
    headquarters: 'Mountain View, California, United States',
    description:
      'A technology company known for search, advertising, cloud infrastructure, mobile platforms and large-scale distributed systems.',
    overview:
      'Google publicly describes products across search, advertising, cloud, Android, YouTube and productivity tools. This profile summarises public information; interview preparation below is general guidance for the selected role.',
    productsAndServices: ['Google Search', 'Google Cloud', 'Android', 'YouTube', 'Google Workspace', 'Google Ads'],
    technologyAreas: ['Search and information retrieval', 'Cloud computing', 'Artificial intelligence', 'Mobile platforms', 'Advertising systems'],
    roles: [
      { roleId: 'software-engineer', focus: 'Large-scale software and distributed systems' },
      { roleId: 'frontend-developer', focus: 'Web platform and product interfaces' },
      { roleId: 'data-scientist', focus: 'Experimentation and product data science' },
      { roleId: 'data-analyst', focus: 'Product and business analytics' },
      { roleId: 'ai-ml-engineer', focus: 'Machine learning and AI systems' },
    ],
    officialCareersUrl: 'https://www.google.com/about/careers/applications/',
    sources: [
      { label: 'Google official website', url: 'https://about.google', type: 'official-website' },
      { label: 'Google Careers', url: 'https://www.google.com/about/careers/applications/', type: 'official-careers' },
    ],
  }),
  company({
    slug: 'amazon',
    name: 'Amazon',
    industry: 'E-commerce and Cloud Computing',
    website: 'https://www.amazon.com',
    headquarters: 'Seattle, Washington, United States',
    description:
      'A technology and retail company operating an e-commerce marketplace, cloud platform and logistics network.',
    overview:
      'Amazon publicly describes businesses across e-commerce, cloud computing, devices, entertainment and logistics. Amazon also publishes its Leadership Principles on its careers site. This profile summarises public information; interview preparation below is general guidance for the selected role.',
    productsAndServices: ['Amazon.com', 'Amazon Web Services (AWS)', 'Prime Video', 'Alexa', 'Kindle', 'Fulfilment network'],
    technologyAreas: ['Cloud computing', 'E-commerce', 'Logistics', 'Devices', 'Artificial intelligence'],
    roles: [
      { roleId: 'software-engineer', focus: 'Software engineering and scalable services' },
      { roleId: 'backend-developer', focus: 'Distributed backend services' },
      { roleId: 'data-analyst', focus: 'Business and operations analytics' },
      { roleId: 'cloud-engineer', focus: 'AWS infrastructure and operations' },
    ],
    officialCareersUrl: 'https://www.amazon.jobs',
    sources: [
      { label: 'Amazon official website', url: 'https://www.amazon.com', type: 'official-website' },
      { label: 'Amazon Jobs', url: 'https://www.amazon.jobs', type: 'official-careers' },
      { label: 'Amazon Leadership Principles', url: 'https://www.amazon.jobs/content/en/our-workplace/leadership-principles', type: 'official-careers' },
    ],
  }),
  company({
    slug: 'infosys',
    name: 'Infosys',
    industry: 'IT Services and Consulting',
    website: 'https://www.infosys.com',
    headquarters: 'Bengaluru, Karnataka, India',
    description:
      'A global IT services and consulting company delivering technology solutions to enterprise clients.',
    overview:
      'Infosys publicly describes services across consulting, application development, cloud and business process services. This profile summarises public information; interview preparation below is general guidance for the selected role.',
    productsAndServices: ['Infosys Cobalt', 'Finacle', 'Digital transformation services', 'Enterprise applications', 'Business process services'],
    technologyAreas: ['Enterprise applications', 'Cloud and infrastructure', 'Consulting', 'Digital transformation'],
    roles: [
      { roleId: 'software-engineer', focus: 'Application development and engineering' },
      { roleId: 'frontend-developer', focus: 'Web application delivery' },
      { roleId: 'data-analyst', focus: 'Reporting and business analysis' },
      { roleId: 'java-developer', focus: 'Enterprise Java applications' },
    ],
    officialCareersUrl: 'https://www.infosys.com/careers/',
    sources: [
      { label: 'Infosys official website', url: 'https://www.infosys.com', type: 'official-website' },
      { label: 'Infosys Careers', url: 'https://www.infosys.com/careers/', type: 'official-careers' },
    ],
  }),
  company({
    slug: 'tcs',
    name: 'TCS',
    industry: 'IT Services and Consulting',
    website: 'https://www.tcs.com',
    headquarters: 'Mumbai, Maharashtra, India',
    description:
      'A global IT services organisation delivering consulting, application development and digital transformation programmes.',
    overview:
      'Tata Consultancy Services publicly describes services across consulting, application development, analytics and cloud. This profile summarises public information; interview preparation below is general guidance for the selected role.',
    productsAndServices: ['TCS BaNCS', 'ignio', 'Enterprise application services', 'Digital transformation', 'Consulting services'],
    technologyAreas: ['Enterprise applications', 'Cloud services', 'Analytics', 'Consulting'],
    roles: [
      { roleId: 'software-engineer', focus: 'Enterprise software development' },
      { roleId: 'backend-developer', focus: 'Enterprise backend services' },
      { roleId: 'data-analyst', focus: 'Reporting and analytics' },
      { roleId: 'java-developer', focus: 'Java enterprise systems' },
    ],
    officialCareersUrl: 'https://www.tcs.com/careers',
    sources: [
      { label: 'TCS official website', url: 'https://www.tcs.com', type: 'official-website' },
      { label: 'TCS Careers', url: 'https://www.tcs.com/careers', type: 'official-careers' },
    ],
  }),
  company({
    slug: 'accenture',
    name: 'Accenture',
    industry: 'Professional Services and Consulting',
    website: 'https://www.accenture.com',
    headquarters: 'Dublin, Ireland',
    description:
      'A professional services company helping clients modernise technology, operations and business processes.',
    overview:
      'Accenture publicly describes services across strategy and consulting, technology, operations and digital engineering. This profile summarises public information; interview preparation below is general guidance for the selected role.',
    productsAndServices: ['Technology consulting', 'Cloud transformation', 'Digital engineering', 'Operations services', 'Strategy consulting'],
    technologyAreas: ['Cloud transformation', 'Digital engineering', 'Data and analytics', 'Enterprise platforms'],
    roles: [
      { roleId: 'software-engineer', focus: 'Technology delivery and engineering' },
      { roleId: 'data-analyst', focus: 'Business analysis and analytics' },
      { roleId: 'frontend-developer', focus: 'Client-facing digital products' },
      { roleId: 'cloud-engineer', focus: 'Cloud transformation delivery' },
    ],
    officialCareersUrl: 'https://www.accenture.com/careers',
    sources: [
      { label: 'Accenture official website', url: 'https://www.accenture.com', type: 'official-website' },
      { label: 'Accenture Careers', url: 'https://www.accenture.com/careers', type: 'official-careers' },
    ],
  }),
  company({
    slug: 'wipro',
    name: 'Wipro',
    industry: 'IT Services and Consulting',
    website: 'https://www.wipro.com',
    headquarters: 'Bengaluru, Karnataka, India',
    description:
      'An IT services company delivering application development, infrastructure and digital engineering solutions.',
    overview:
      'Wipro publicly describes services across technology services, consulting, engineering and operations. This profile summarises public information; interview preparation below is general guidance for the selected role.',
    productsAndServices: ['Application services', 'Cloud infrastructure', 'Digital engineering', 'Business process services', 'Consulting'],
    technologyAreas: ['Cloud infrastructure', 'Application development', 'Digital engineering', 'Operations'],
    roles: [
      { roleId: 'software-engineer', focus: 'Application engineering' },
      { roleId: 'backend-developer', focus: 'Backend and integration services' },
      { roleId: 'ai-ml-engineer', focus: 'Applied machine learning' },
      { roleId: 'cloud-engineer', focus: 'Cloud infrastructure services' },
    ],
    officialCareersUrl: 'https://careers.wipro.com',
    sources: [
      { label: 'Wipro official website', url: 'https://www.wipro.com', type: 'official-website' },
      { label: 'Wipro Careers', url: 'https://careers.wipro.com', type: 'official-careers' },
    ],
  }),
  company({
    slug: 'deloitte',
    name: 'Deloitte',
    industry: 'Professional Services',
    website: 'https://www.deloitte.com',
    headquarters: 'London, United Kingdom',
    description:
      'A professional services network providing audit, consulting, advisory, risk and technology transformation services.',
    overview:
      'Deloitte publicly describes services across audit and assurance, consulting, risk advisory, financial advisory and tax. This profile summarises public information; interview preparation below is general guidance for the selected role.',
    productsAndServices: ['Audit and assurance', 'Consulting', 'Risk advisory', 'Financial advisory', 'Technology transformation'],
    technologyAreas: ['Data and analytics', 'Technology consulting', 'Risk and controls', 'Digital transformation'],
    roles: [
      { roleId: 'data-analyst', focus: 'Data analytics and client reporting' },
      { roleId: 'software-engineer', focus: 'Technology delivery' },
      { roleId: 'frontend-developer', focus: 'Digital client experiences' },
      { roleId: 'data-scientist', focus: 'Analytics and decision science' },
    ],
    officialCareersUrl: 'https://www.deloitte.com/global/en/careers.html',
    sources: [
      { label: 'Deloitte official website', url: 'https://www.deloitte.com', type: 'official-website' },
      { label: 'Deloitte Careers', url: 'https://www.deloitte.com/global/en/careers.html', type: 'official-careers' },
    ],
  }),
  company({
    slug: 'ibm',
    name: 'IBM',
    industry: 'Technology and Consulting',
    website: 'https://www.ibm.com',
    headquarters: 'Armonk, New York, United States',
    description:
      'A technology company providing hybrid cloud, AI, consulting and enterprise infrastructure products and services.',
    overview:
      'IBM publicly describes products and services across hybrid cloud, AI, consulting and enterprise systems. This profile summarises public information; interview preparation below is general guidance for the selected role.',
    productsAndServices: ['IBM Cloud', 'watsonx', 'IBM Consulting', 'IBM Power', 'IBM Z', 'Storage systems'],
    technologyAreas: ['Hybrid cloud', 'Artificial intelligence', 'Enterprise consulting', 'Quantum computing', 'Enterprise infrastructure'],
    roles: [
      { roleId: 'software-engineer', focus: 'Enterprise software engineering' },
      { roleId: 'ai-ml-engineer', focus: 'AI and machine learning' },
      { roleId: 'backend-developer', focus: 'Cloud and backend services' },
      { roleId: 'cloud-engineer', focus: 'Hybrid cloud infrastructure' },
      { roleId: 'data-analyst', focus: 'Enterprise analytics' },
    ],
    officialCareersUrl: 'https://www.ibm.com/careers',
    sources: [
      { label: 'IBM official website', url: 'https://www.ibm.com', type: 'official-website' },
      { label: 'IBM Careers', url: 'https://www.ibm.com/careers', type: 'official-careers' },
    ],
  }),
  company({
    slug: 'oracle',
    name: 'Oracle',
    industry: 'Technology',
    website: 'https://www.oracle.com',
    headquarters: 'Austin, Texas, United States',
    description:
      'A technology company providing database systems, cloud infrastructure and enterprise applications.',
    overview:
      'Oracle publicly describes products across databases, cloud infrastructure, enterprise applications and industry solutions. This profile summarises public information; interview preparation below is general guidance for the selected role.',
    productsAndServices: ['Oracle Database', 'Oracle Cloud Infrastructure', 'Fusion Applications', 'NetSuite', 'MySQL', 'Java'],
    technologyAreas: ['Databases', 'Cloud infrastructure', 'Enterprise applications', 'Java platform'],
    roles: [
      { roleId: 'backend-developer', focus: 'Database and backend services' },
      { roleId: 'software-engineer', focus: 'Enterprise software engineering' },
      { roleId: 'cloud-engineer', focus: 'Cloud infrastructure' },
      { roleId: 'data-analyst', focus: 'Enterprise data analysis' },
      { roleId: 'java-developer', focus: 'Java enterprise applications' },
    ],
    officialCareersUrl: 'https://www.oracle.com/careers/',
    sources: [
      { label: 'Oracle official website', url: 'https://www.oracle.com', type: 'official-website' },
      { label: 'Oracle Careers', url: 'https://www.oracle.com/careers/', type: 'official-careers' },
    ],
  }),
  company({
    slug: 'adobe',
    name: 'Adobe',
    industry: 'Technology',
    website: 'https://www.adobe.com',
    headquarters: 'San Jose, California, United States',
    description:
      'A software company providing creative, document and digital experience products and services.',
    overview:
      'Adobe publicly describes products across creative tools, document cloud, digital experience and AI-powered features. This profile summarises public information; interview preparation below is general guidance for the selected role.',
    productsAndServices: ['Creative Cloud', 'Document Cloud', 'Experience Cloud', 'Adobe Firefly', 'Photoshop', 'Acrobat'],
    technologyAreas: ['Creative software', 'Digital experience', 'Document workflows', 'Artificial intelligence', 'Web platforms'],
    roles: [
      { roleId: 'frontend-developer', focus: 'Web product experiences' },
      { roleId: 'software-engineer', focus: 'Software engineering' },
      { roleId: 'data-scientist', focus: 'Product data science' },
      { roleId: 'ai-ml-engineer', focus: 'Generative and applied AI' },
    ],
    officialCareersUrl: 'https://careers.adobe.com',
    sources: [
      { label: 'Adobe official website', url: 'https://www.adobe.com', type: 'official-website' },
      { label: 'Adobe Careers', url: 'https://careers.adobe.com', type: 'official-careers' },
    ],
  }),
  company({
    slug: 'capgemini',
    name: 'Capgemini',
    industry: 'IT Services and Consulting',
    website: 'https://www.capgemini.com',
    headquarters: 'Paris, France',
    description:
      'A technology and consulting company delivering digital transformation, engineering and cloud services.',
    overview:
      'Capgemini publicly describes services across consulting, technology, engineering and digital transformation. This profile summarises public information; interview preparation below is general guidance for the selected role.',
    productsAndServices: ['Consulting services', 'Technology services', 'Engineering services', 'Cloud transformation', 'Digital customer experience'],
    technologyAreas: ['Cloud transformation', 'Data and AI', 'Application modernisation', 'Engineering', 'Digital experience'],
    roles: [
      { roleId: 'software-engineer', focus: 'Application development' },
      { roleId: 'data-analyst', focus: 'Data and business analysis' },
      { roleId: 'cloud-engineer', focus: 'Cloud transformation' },
      { roleId: 'frontend-developer', focus: 'Digital experience delivery' },
      { roleId: 'backend-developer', focus: 'Backend and integration services' },
    ],
    officialCareersUrl: 'https://www.capgemini.com/careers/',
    sources: [
      { label: 'Capgemini official website', url: 'https://www.capgemini.com', type: 'official-website' },
      { label: 'Capgemini Careers', url: 'https://www.capgemini.com/careers/', type: 'official-careers' },
    ],
  }),
]);

export const GENERIC_HR_QUESTIONS = Object.freeze(GENERIC_HR);
export const GENERIC_BEHAVIORAL_QUESTIONS = Object.freeze(GENERIC_BEHAVIORAL);
