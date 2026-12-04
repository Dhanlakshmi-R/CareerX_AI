// CareerX AI – Company Intelligence demo data (Phase 1)
// This file is frontend-only sample data. It is structured so it can later be
// replaced by MongoDB-backed API responses without changing page components.

const q = (question, category, difficulty = 'Intermediate') => ({
  question,
  category,
  difficulty,
});

export const industries = ['Technology', 'IT Services', 'Consulting'];

export const roleOptions = [
  { id: 'software-engineer', title: 'Software Engineer' },
  { id: 'frontend-developer', title: 'Frontend Developer' },
  { id: 'backend-developer', title: 'Backend Developer' },
  { id: 'data-analyst', title: 'Data Analyst' },
  { id: 'data-scientist', title: 'Data Scientist' },
  { id: 'ai-ml-engineer', title: 'AI/ML Engineer' },
];

// Shared role question banks. Company records add company-specific questions
// and skills on top of these, so every interview keeps company + role context.
const roleBank = {
  'software-engineer': {
    title: 'Software Engineer',
    questions: [
      q('Reverse a singly linked list and explain the time and space complexity.', 'DSA'),
      q('Find the longest substring without repeating characters in a string.', 'DSA', 'Advanced'),
      q('Explain the difference between a process and a thread.', 'Operating Systems'),
      q('Write a SQL query to find the second highest salary from an employee table.', 'DBMS'),
      q('Explain the four pillars of object-oriented programming with examples.', 'OOP'),
      q('How would you detect and resolve a memory leak in a long-running service?', 'Debugging', 'Advanced'),
      q('Describe a project where you improved performance. What was the bottleneck and the fix?', 'Project', 'Beginner'),
      q('Given an array of integers, find two numbers that add up to a target value.', 'DSA', 'Beginner'),
    ],
  },
  'frontend-developer': {
    title: 'Frontend Developer',
    questions: [
      q('Explain how the virtual DOM works and why React uses it.', 'React'),
      q('What is a JavaScript closure? Give a practical example.', 'JavaScript'),
      q('Walk through the event loop, microtasks and macrotasks.', 'JavaScript', 'Advanced'),
      q('Explain the CSS box model and how box-sizing changes layout.', 'CSS', 'Beginner'),
      q('How do you manage state in a large React application?', 'React'),
      q('How would you improve the accessibility of a custom dropdown component?', 'Accessibility'),
      q('What techniques do you use to reduce initial page load time?', 'Performance', 'Advanced'),
      q('How do you handle loading, empty and error states when calling an API?', 'API Integration'),
    ],
  },
  'backend-developer': {
    title: 'Backend Developer',
    questions: [
      q('What makes an API RESTful? Compare REST with GraphQL.', 'API Design'),
      q('Explain database indexing and when an index can hurt performance.', 'DBMS'),
      q('How would you design a caching layer for a read-heavy service?', 'System Design', 'Advanced'),
      q('Explain ACID properties and how transactions prevent inconsistent data.', 'DBMS'),
      q('How do you secure a public API? Discuss authentication and rate limiting.', 'Security'),
      q('What is idempotency and why does it matter for payment APIs?', 'API Design', 'Advanced'),
      q('When would you use a message queue instead of a direct HTTP call?', 'System Design'),
      q('How would you scale a backend from one server to multiple instances?', 'System Design', 'Advanced'),
    ],
  },
  'data-analyst': {
    title: 'Data Analyst',
    questions: [
      q('Write a SQL query using GROUP BY to calculate monthly active users.', 'SQL'),
      q('Explain the difference between WHERE and HAVING with an example.', 'SQL', 'Beginner'),
      q('What is a window function? Give a ranking example.', 'SQL', 'Advanced'),
      q('Explain database normalization and why it matters for analytics.', 'Data Modeling'),
      q('How would you clean a dataset containing missing and duplicate records?', 'Data Cleaning', 'Beginner'),
      q('How do you decide which metric should be the north-star KPI?', 'Metrics'),
      q('Describe an ETL pipeline you would build for a daily sales report.', 'ETL'),
      q('How would you investigate a sudden 20% drop in daily signups?', 'Analysis', 'Advanced'),
    ],
  },
  'data-scientist': {
    title: 'Data Scientist',
    questions: [
      q('What is overfitting and how do you reduce it?', 'Modeling'),
      q('Explain p-value and statistical significance to a non-technical stakeholder.', 'Statistics', 'Advanced'),
      q('How would you design an A/B test for a new recommendation feature?', 'Experimentation', 'Advanced'),
      q('Compare precision and recall and explain when each matters more.', 'Evaluation'),
      q('How do you handle class imbalance in a classification problem?', 'Modeling'),
      q('What feature engineering steps would you take for a churn model?', 'Feature Engineering'),
      q('Explain the bias-variance trade-off in simple terms.', 'Modeling', 'Beginner'),
      q('How would you detect data leakage in a machine learning pipeline?', 'Modeling', 'Advanced'),
    ],
  },
  'ai-ml-engineer': {
    title: 'AI/ML Engineer',
    questions: [
      q('Explain supervised versus unsupervised learning with real examples.', 'Fundamentals', 'Beginner'),
      q('How does gradient descent update model weights?', 'Fundamentals'),
      q('Explain the attention mechanism used in transformer models.', 'Deep Learning', 'Advanced'),
      q('What is regularization and how do L1 and L2 differ?', 'Modeling'),
      q('How would you solve the cold-start problem in a recommender system?', 'Recommenders', 'Advanced'),
      q('Which metrics would you monitor after deploying a model to production?', 'MLOps'),
      q('How do you detect and handle data drift in production?', 'MLOps', 'Advanced'),
      q('Walk through how you would deploy a model behind a REST API.', 'MLOps'),
    ],
  },
};

const genericTechnical = [
  q('Explain a challenging bug you fixed and how you approached it.', 'Problem Solving', 'Beginner'),
  q('How do you prioritise tasks when working on multiple deadlines?', 'Problem Solving', 'Beginner'),
];

const genericHr = [
  q('Tell me about yourself and why you are interested in this role.', 'Introduction', 'Beginner'),
  q('Describe a time you received difficult feedback. How did you respond?', 'Behavioural'),
  q('Tell me about a conflict within a team and how you resolved it.', 'Teamwork'),
  q('Where do you see yourself in the next three years?', 'Career Goals', 'Beginner'),
  q('Describe a situation where you had to learn something quickly.', 'Adaptability'),
];

export const companies = [
  {
    id: 'microsoft',
    name: 'Microsoft',
    industry: 'Technology',
    logo: { initials: 'MS', color: '#2563EB' },
    website: 'https://www.microsoft.com',
    tagline: 'Cloud, productivity and AI platforms used by organisations worldwide.',
    description:
      'A global technology company building cloud infrastructure, productivity software, developer tools and AI-powered products.',
    overview:
      'Microsoft builds platforms and products across cloud computing, productivity, gaming and enterprise software. Engineering teams work on large-scale distributed systems, developer experiences and AI services. Interviews tend to emphasise problem solving, coding fundamentals and a growth mindset.',
    products: ['Microsoft Azure', 'Microsoft 365', 'Windows', 'GitHub', 'Dynamics 365'],
    businessAreas: ['Cloud & AI', 'Productivity & Business Processes', 'Developer Tools', 'Gaming'],
    roles: [
      {
        id: 'software-engineer',
        skills: ['Data Structures & Algorithms', 'C++ or Java', 'Python', 'Object-Oriented Programming', 'DBMS & SQL', 'Operating Systems', 'Problem Solving'],
        extra: [
          q('Design an LRU cache and explain the data structures you would use.', 'System Design', 'Advanced'),
          q('How would you make a shared counter thread-safe under high concurrency?', 'Concurrency', 'Advanced'),
        ],
      },
      {
        id: 'data-analyst',
        skills: ['SQL', 'Excel', 'Power BI', 'Python (pandas)', 'Statistics', 'Data Visualization', 'Business Metrics'],
        extra: [
          q('How would you build a Power BI dashboard to track product adoption?', 'Analytics'),
          q('Explain how you would validate a KPI definition with business stakeholders.', 'Metrics'),
        ],
      },
      {
        id: 'ai-ml-engineer',
        skills: ['Python', 'Machine Learning', 'Deep Learning', 'PyTorch', 'MLOps', 'Azure AI', 'Statistics'],
        extra: [
          q('How would you productionise a model using Azure Machine Learning?', 'MLOps', 'Advanced'),
          q('Explain how you would evaluate a RAG-based assistant for hallucinations.', 'LLM Applications', 'Advanced'),
        ],
      },
    ],
    hr: [
      q('Microsoft values a growth mindset. Tell me about a time you learned from failure.', 'Growth Mindset'),
      q('Describe a time you had to deliver a solution with incomplete requirements.', 'Ambiguity'),
      q('How do you incorporate customer feedback into your technical decisions?', 'Customer Focus'),
      q('Tell me about a time you disagreed with a teammate. How did you handle it?', 'Collaboration'),
      q('Give an example of how you helped someone else grow.', 'Mentorship'),
    ],
    hiringProcess: [
      { title: 'Application & resume screening', description: 'Resume review against the role, followed by a recruiter conversation.' },
      { title: 'Online assessment', description: 'Coding and problem-solving assessment (sample structure for demo).' },
      { title: 'Technical interviews', description: 'Data structures, coding, design and role-specific fundamentals.' },
      { title: 'Behavioural / final round', description: 'Collaboration, growth mindset and scenario-based discussion.' },
    ],
    experiences: [
      { topic: 'Coding', detail: 'Candidates commonly report array, string, tree and linked-list problems.' },
      { topic: 'Design', detail: 'Object-oriented design and low-level component design appear in senior roles.' },
      { topic: 'Behavioural', detail: 'Growth mindset, feedback and customer-focused examples are frequently discussed.' },
    ],
  },
  {
    id: 'google',
    name: 'Google',
    industry: 'Technology',
    logo: { initials: 'G', color: '#DC2626' },
    website: 'https://about.google',
    tagline: 'Search, cloud, advertising and AI products at global scale.',
    description:
      'A technology company known for search, advertising, cloud infrastructure and large-scale distributed systems.',
    overview:
      'Google engineers work on systems serving billions of users. Interviewers look for strong computer science fundamentals, clean problem solving, scalability thinking and clear communication. Coding interviews are typically algorithm-heavy.',
    products: ['Google Search', 'Google Cloud', 'Android', 'YouTube', 'Workspace'],
    businessAreas: ['Search & Advertising', 'Cloud', 'Consumer Products', 'AI Research'],
    roles: [
      {
        id: 'software-engineer',
        skills: ['Data Structures & Algorithms', 'Java or C++', 'Python', 'System Design', 'Operating Systems', 'Problem Solving', 'Complexity Analysis'],
        extra: [
          q('Design a rate limiter for a public API used by millions of clients.', 'System Design', 'Advanced'),
          q('How would you find the k most frequent elements in a very large stream?', 'DSA', 'Advanced'),
        ],
      },
      {
        id: 'frontend-developer',
        skills: ['JavaScript', 'TypeScript', 'React', 'HTML & CSS', 'Web Performance', 'Accessibility', 'Testing'],
        extra: [
          q('How would you design a reusable component library for multiple product teams?', 'Frontend Architecture', 'Advanced'),
          q('Explain how you would measure and improve Core Web Vitals.', 'Performance'),
        ],
      },
      {
        id: 'data-scientist',
        skills: ['Python', 'Statistics', 'SQL', 'Machine Learning', 'A/B Testing', 'Data Visualization'],
        extra: [
          q('How would you evaluate whether a ranking change improved user satisfaction?', 'Experimentation', 'Advanced'),
          q('Explain how you would handle seasonality when analysing search trends.', 'Statistics'),
        ],
      },
    ],
    hr: [
      q('Tell me about a time you solved an ambiguous problem with limited guidance.', 'Ambiguity'),
      q('Describe the most impactful project you have worked on and your contribution.', 'Impact'),
      q('How do you collaborate with people who have very different working styles?', 'Collaboration'),
      q('Tell me about a time you changed your mind after seeing new data.', 'Intellectual Humility'),
      q('How do you keep learning as technology changes?', 'Learning'),
    ],
    hiringProcess: [
      { title: 'Application & recruiter screen', description: 'Background review and role fit conversation.' },
      { title: 'Online coding assessment', description: 'Algorithmic problem solving under time constraints.' },
      { title: 'Technical phone screen', description: 'Coding and computer science fundamentals.' },
      { title: 'Onsite / virtual loop', description: 'Multiple coding, design and behavioural interviews.' },
    ],
    experiences: [
      { topic: 'Algorithms', detail: 'Graphs, dynamic programming and complexity analysis are commonly reported.' },
      { topic: 'System design', detail: 'Scalability, storage choices and trade-off reasoning are explored.' },
      { topic: 'Googleyness', detail: 'Collaboration, comfort with ambiguity and user focus are assessed.' },
    ],
  },
  {
    id: 'amazon',
    name: 'Amazon',
    industry: 'Technology',
    logo: { initials: 'A', color: '#D97706' },
    website: 'https://www.amazon.jobs',
    tagline: 'E-commerce, cloud infrastructure and logistics at global scale.',
    description:
      'A technology and retail company operating one of the largest cloud platforms and e-commerce marketplaces.',
    overview:
      'Amazon interviews combine technical depth with its Leadership Principles. Candidates should expect coding, system design and behavioural questions that require concrete examples of ownership, customer obsession and delivering results.',
    products: ['Amazon.com', 'AWS', 'Prime Video', 'Alexa', 'Fulfilment Network'],
    businessAreas: ['E-commerce', 'Cloud (AWS)', 'Devices', 'Logistics'],
    roles: [
      {
        id: 'software-engineer',
        skills: ['Data Structures & Algorithms', 'Java or Python', 'System Design', 'AWS Fundamentals', 'DBMS', 'Problem Solving'],
        extra: [
          q('Design a service that stores and retrieves product images with low latency.', 'System Design', 'Advanced'),
          q('How would you handle duplicate order submissions at the API layer?', 'API Design', 'Advanced'),
        ],
      },
      {
        id: 'backend-developer',
        skills: ['Java', 'REST APIs', 'Databases', 'Caching', 'Message Queues', 'AWS', 'Distributed Systems'],
        extra: [
          q('Design an order-processing workflow that must not lose events.', 'Distributed Systems', 'Advanced'),
          q('How would you model inventory across multiple warehouses?', 'System Design', 'Advanced'),
        ],
      },
      {
        id: 'data-analyst',
        skills: ['SQL', 'Excel', 'Python (pandas)', 'Data Visualization', 'Metrics', 'ETL'],
        extra: [
          q('How would you measure the success of a Prime promotion campaign?', 'Metrics'),
          q('Investigate an unexpected rise in cart abandonment using data.', 'Analysis', 'Advanced'),
        ],
      },
    ],
    hr: [
      q('Tell me about a time you took ownership beyond your assigned scope.', 'Ownership'),
      q('Describe a decision you made using incomplete data. What happened?', 'Bias for Action'),
      q('Give an example of when you disagreed with your manager and committed anyway.', 'Disagree & Commit'),
      q('Tell me about a time you dug deep to find the root cause of a problem.', 'Dive Deep'),
      q('Describe how you prioritised customer needs over short-term metrics.', 'Customer Obsession'),
    ],
    hiringProcess: [
      { title: 'Application & online assessment', description: 'Resume screen followed by coding and work-style assessment.' },
      { title: 'Technical screens', description: 'Coding, data structures and problem-solving interviews.' },
      { title: 'Loop interviews', description: 'System design, role-specific depth and Leadership Principles.' },
      { title: 'Debrief & offer', description: 'Panel-based evaluation against role and leadership expectations.' },
    ],
    experiences: [
      { topic: 'Coding', detail: 'Arrays, trees, graphs and practical problem solving are frequently reported.' },
      { topic: 'Design', detail: 'Scalable services, storage and failure handling are common themes.' },
      { topic: 'Leadership Principles', detail: 'Expect STAR-style examples for ownership and customer obsession.' },
    ],
  },
  {
    id: 'infosys',
    name: 'Infosys',
    industry: 'IT Services',
    logo: { initials: 'IN', color: '#0F766E' },
    website: 'https://www.infosys.com',
    tagline: 'Consulting, technology services and digital transformation delivery.',
    description:
      'A global IT services and consulting company delivering technology solutions to enterprise clients.',
    overview:
      'Infosys projects span enterprise applications, cloud migration and digital transformation. Hiring focuses on programming fundamentals, database concepts, communication and the ability to learn client technologies quickly.',
    products: ['Infosys Cobalt', 'Finacle', 'Digital Transformation Services', 'Enterprise Applications'],
    businessAreas: ['Consulting', 'Application Development', 'Cloud & Infrastructure', 'Business Process Services'],
    roles: [
      {
        id: 'software-engineer',
        skills: ['JavaScript', 'Java', 'DBMS & SQL', 'Object-Oriented Programming', 'Operating Systems', 'Problem Solving', 'Communication'],
        extra: [
          q('Explain how you would debug a stored procedure returning incorrect results.', 'DBMS'),
          q('How would you design a simple employee management module?', 'Application Design'),
        ],
      },
      {
        id: 'frontend-developer',
        skills: ['HTML', 'CSS', 'JavaScript', 'React', 'REST APIs', 'Responsive Design', 'Git'],
        extra: [
          q('How do you make a dashboard responsive across mobile and desktop?', 'CSS'),
          q('Explain how you would consume a paginated REST API in React.', 'API Integration'),
        ],
      },
      {
        id: 'data-analyst',
        skills: ['SQL', 'Excel', 'Power BI', 'Data Cleaning', 'Reporting', 'Stakeholder Communication'],
        extra: [
          q('How would you prepare a weekly client reporting pack from multiple sources?', 'Reporting'),
          q('Describe how you would reconcile conflicting data across systems.', 'Data Quality'),
        ],
      },
    ],
    hr: [
      q('Are you comfortable relocating or working with client teams?', 'Flexibility', 'Beginner'),
      q('Tell me about a time you had to learn a new technology quickly for a project.', 'Learning'),
      q('Describe how you would handle a demanding client requirement.', 'Client Focus'),
      q('Tell me about a time you helped a teammate meet a deadline.', 'Teamwork'),
      q('Why do you want to build your career in IT services?', 'Motivation', 'Beginner'),
    ],
    hiringProcess: [
      { title: 'Online aptitude & technical test', description: 'Quantitative, reasoning, verbal and basic technical questions.' },
      { title: 'Technical interview', description: 'Programming fundamentals, DBMS, OS and project discussion.' },
      { title: 'HR interview', description: 'Communication, flexibility, motivation and culture fit.' },
      { title: 'Offer & onboarding', description: 'Role allocation and training based on business needs.' },
    ],
    experiences: [
      { topic: 'Aptitude', detail: 'Quantitative and logical reasoning sections are commonly reported.' },
      { topic: 'Technical', detail: 'OOP, SQL joins, basic coding and final-year project questions.' },
      { topic: 'HR', detail: 'Relocation, service agreement and communication are frequently discussed.' },
    ],
  },
  {
    id: 'tcs',
    name: 'TCS',
    industry: 'IT Services',
    logo: { initials: 'TCS', color: '#7C3AED' },
    website: 'https://www.tcs.com',
    tagline: 'Enterprise technology, consulting and digital transformation at scale.',
    description:
      'A global IT services organisation delivering consulting, application development and digital transformation programmes.',
    overview:
      'TCS hires across engineering and analytics tracks for enterprise projects. The process typically begins with an aptitude assessment, followed by technical and HR interviews. Fundamentals, communication and adaptability are important.',
    products: ['TCS BaNCS', 'Ignio', 'Enterprise Application Services', 'Digital Transformation'],
    businessAreas: ['Consulting', 'Application Development', 'Analytics', 'Cloud Services'],
    roles: [
      {
        id: 'software-engineer',
        skills: ['C++ or Java', 'Data Structures', 'DBMS & SQL', 'Software Engineering', 'Operating Systems', 'Communication'],
        extra: [
          q('Explain the software development life cycle and your role in a project.', 'SDLC'),
          q('How would you find the first non-repeating character in a string?', 'DSA', 'Beginner'),
        ],
      },
      {
        id: 'backend-developer',
        skills: ['Java', 'REST APIs', 'SQL', 'Spring Basics', 'Authentication', 'Microservices'],
        extra: [
          q('Compare REST and SOAP for enterprise integrations.', 'API Design'),
          q('How would you secure an internal microservice with token-based auth?', 'Security'),
        ],
      },
      {
        id: 'data-analyst',
        skills: ['SQL', 'Excel', 'Data Visualization', 'ETL', 'Reporting', 'Data Quality'],
        extra: [
          q('How would you design a daily operations report for a delivery team?', 'Reporting', 'Beginner'),
          q('Explain how you would check a dataset for completeness before analysis.', 'Data Quality'),
        ],
      },
    ],
    hr: [
      q('Tell me about yourself and your final-year project.', 'Introduction', 'Beginner'),
      q('How do you handle working on a technology you have not used before?', 'Adaptability'),
      q('Describe a time you worked under pressure to meet a deadline.', 'Pressure'),
      q('How would you handle a disagreement with a senior team member?', 'Professionalism'),
      q('What does customer satisfaction mean in a services organisation?', 'Client Focus'),
    ],
    hiringProcess: [
      { title: 'Online aptitude test', description: 'Quantitative, logical, verbal and coding sections.' },
      { title: 'Technical interview', description: 'Core computer science, coding and project questions.' },
      { title: 'Managerial & HR round', description: 'Scenario handling, communication and career motivation.' },
      { title: 'Offer & training', description: 'Role allocation followed by structured onboarding.' },
    ],
    experiences: [
      { topic: 'Aptitude', detail: 'Time-bound quantitative and reasoning questions are commonly reported.' },
      { topic: 'Technical', detail: 'Normalization, sorting, inheritance and project details are frequent.' },
      { topic: 'Managerial', detail: 'Client scenarios, relocation and shift flexibility are discussed.' },
    ],
  },
  {
    id: 'accenture',
    name: 'Accenture',
    industry: 'Consulting',
    logo: { initials: 'AC', color: '#9333EA' },
    website: 'https://www.accenture.com',
    tagline: 'Consulting and technology services for enterprise transformation.',
    description:
      'A professional services company helping clients modernise technology, operations and business processes.',
    overview:
      'Accenture teams combine consulting and engineering to deliver transformation programmes. Interviews assess structured thinking, communication, technology fundamentals and comfort with client-facing work.',
    products: ['Technology Consulting', 'Cloud Transformation', 'Digital Engineering', 'Operations Services'],
    businessAreas: ['Strategy & Consulting', 'Technology', 'Operations', 'Interactive'],
    roles: [
      {
        id: 'software-engineer',
        skills: ['Programming Fundamentals', 'Data Structures', 'Cloud Basics', 'OOP', 'Testing', 'Agile', 'Communication'],
        extra: [
          q('How would you estimate and plan a small feature in an agile team?', 'Agile'),
          q('Explain how you would test a payment workflow before release.', 'Testing'),
        ],
      },
      {
        id: 'data-analyst',
        skills: ['SQL', 'Excel', 'Power BI', 'Data Cleaning', 'Business Analysis', 'Stakeholder Communication'],
        extra: [
          q('How would you translate a business question into a data analysis plan?', 'Business Analysis'),
          q('Describe a dashboard you would build for a client leadership review.', 'Visualization'),
        ],
      },
      {
        id: 'frontend-developer',
        skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Accessibility', 'Responsive Design', 'REST APIs'],
        extra: [
          q('How would you handle an accessibility audit finding on a client portal?', 'Accessibility'),
          q('Explain how you would structure a React app for a multi-page client portal.', 'React Architecture'),
        ],
      },
    ],
    hr: [
      q('Why consulting, and how do you handle changing client priorities?', 'Motivation'),
      q('Describe a time you presented an idea to a group. How did you prepare?', 'Communication'),
      q('Tell me about a time you adapted to a significant change.', 'Change'),
      q('How would you handle feedback from a client that you disagree with?', 'Client Focus'),
      q('Describe a situation where you had to work with a tight deadline.', 'Pressure'),
    ],
    hiringProcess: [
      { title: 'Application & cognitive assessment', description: 'Resume screen plus reasoning and aptitude evaluation.' },
      { title: 'Coding / technical assessment', description: 'Role-specific technical and problem-solving test.' },
      { title: 'Technical & consulting interview', description: 'Fundamentals, scenario questions and communication.' },
      { title: 'HR interview', description: 'Flexibility, motivation and client-readiness discussion.' },
    ],
    experiences: [
      { topic: 'Aptitude', detail: 'Cognitive and logical reasoning rounds are commonly reported.' },
      { topic: 'Case scenarios', detail: 'Client requirement and prioritisation scenarios appear in interviews.' },
      { topic: 'Technical', detail: 'OOP, cloud basics, testing and project discussion are frequent.' },
    ],
  },
  {
    id: 'wipro',
    name: 'Wipro',
    industry: 'IT Services',
    logo: { initials: 'W', color: '#0891B2' },
    website: 'https://www.wipro.com',
    tagline: 'Technology services, consulting and engineering for enterprises.',
    description:
      'An IT services company delivering application development, infrastructure and digital engineering solutions.',
    overview:
      'Wipro hiring emphasises programming fundamentals, database and networking concepts, and the ability to work with enterprise technologies. Communication and learning agility are assessed alongside technical skills.',
    products: ['Application Services', 'Cloud Infrastructure', 'Digital Engineering', 'Business Process Services'],
    businessAreas: ['Technology Services', 'Consulting', 'Engineering', 'Operations'],
    roles: [
      {
        id: 'software-engineer',
        skills: ['C or Java', 'Data Structures', 'DBMS', 'Operating Systems', 'Computer Networks', 'Problem Solving'],
        extra: [
          q('Explain recursion with an example and its base-case risks.', 'Programming'),
          q('How would you troubleshoot a service that is timing out intermittently?', 'Debugging', 'Advanced'),
        ],
      },
      {
        id: 'backend-developer',
        skills: ['Java', 'REST APIs', 'SQL', 'Caching', 'Security Basics', 'Logging', 'Microservices'],
        extra: [
          q('What would you log in a backend service to make production debugging easier?', 'Observability'),
          q('Explain how you would prevent duplicate records during retries.', 'API Design'),
        ],
      },
      {
        id: 'ai-ml-engineer',
        skills: ['Python', 'Machine Learning', 'Feature Engineering', 'Model Evaluation', 'MLOps', 'Statistics'],
        extra: [
          q('How would you choose between a simple model and a complex one for a client use case?', 'Modeling'),
          q('Describe how you would monitor a deployed model for performance degradation.', 'MLOps', 'Advanced'),
        ],
      },
    ],
    hr: [
      q('How do you approach learning a new technology for a client project?', 'Learning'),
      q('Describe a time you worked with a team to solve a difficult problem.', 'Teamwork'),
      q('How would you handle a situation where a client changes requirements late?', 'Client Focus'),
      q('Tell me about a time you made a mistake and corrected it.', 'Integrity'),
      q('Are you open to working across different technologies and locations?', 'Flexibility', 'Beginner'),
    ],
    hiringProcess: [
      { title: 'Online assessment', description: 'Aptitude, English and technical sections.' },
      { title: 'Technical interview', description: 'Programming, DBMS, OS and networking fundamentals.' },
      { title: 'HR interview', description: 'Communication, flexibility and career motivation.' },
      { title: 'Offer & onboarding', description: 'Role allocation and project-based training.' },
    ],
    experiences: [
      { topic: 'Aptitude', detail: 'Aptitude, verbal and basic coding sections are commonly reported.' },
      { topic: 'Technical', detail: 'OS, DBMS, networking and programming fundamentals appear often.' },
      { topic: 'HR', detail: 'Relocation, service agreement and learning attitude are discussed.' },
    ],
  },
  {
    id: 'deloitte',
    name: 'Deloitte',
    industry: 'Consulting',
    logo: { initials: 'D', color: '#16A34A' },
    website: 'https://www.deloitte.com',
    tagline: 'Audit, consulting, advisory and technology services.',
    description:
      'A professional services network providing audit, consulting, advisory and technology transformation services.',
    overview:
      'Deloitte technology and analytics roles combine client delivery with analytical problem solving. Interviews assess structured thinking, data literacy, communication and professional judgement.',
    products: ['Technology Consulting', 'Risk Advisory', 'Data & Analytics', 'Digital Transformation'],
    businessAreas: ['Consulting', 'Audit & Assurance', 'Risk Advisory', 'Financial Advisory'],
    roles: [
      {
        id: 'data-analyst',
        skills: ['SQL', 'Excel', 'Data Visualization', 'Data Quality', 'Business Analysis', 'Data Storytelling'],
        extra: [
          q('How would you present a data finding to a non-technical client audience?', 'Communication'),
          q('Describe how you would validate a client-provided dataset before analysis.', 'Data Quality'),
        ],
      },
      {
        id: 'software-engineer',
        skills: ['Programming Fundamentals', 'Data Structures', 'OOP', 'SDLC', 'Testing', 'Cloud Basics'],
        extra: [
          q('How would you approach testing a system used for regulatory reporting?', 'Testing', 'Advanced'),
          q('Explain how you would document a technical solution for a client handover.', 'Documentation'),
        ],
      },
      {
        id: 'frontend-developer',
        skills: ['JavaScript', 'React', 'HTML & CSS', 'Responsive Design', 'Accessibility', 'API Integration'],
        extra: [
          q('How would you improve the usability of a data-heavy client dashboard?', 'UX'),
          q('Explain how you would handle validation and error states in a form.', 'Forms'),
        ],
      },
    ],
    hr: [
      q('Why are you interested in consulting rather than a product company?', 'Motivation'),
      q('Describe a time you had to maintain integrity under pressure.', 'Integrity'),
      q('Tell me about a time you worked with a diverse team.', 'Teamwork'),
      q('How do you handle ambiguous client requirements?', 'Ambiguity'),
      q('Describe a situation where attention to detail prevented a mistake.', 'Attention to Detail'),
    ],
    hiringProcess: [
      { title: 'Application & aptitude assessment', description: 'Resume screen, reasoning and business aptitude test.' },
      { title: 'Technical / case interview', description: 'Role fundamentals plus a structured case discussion.' },
      { title: 'Managerial interview', description: 'Client scenarios, prioritisation and professional judgement.' },
      { title: 'HR & offer', description: 'Motivation, flexibility and final fit conversation.' },
    ],
    experiences: [
      { topic: 'Case discussion', detail: 'Structured problem solving and client scenario questions are reported.' },
      { topic: 'Technical', detail: 'SQL, Excel, testing and project fundamentals appear for technology roles.' },
      { topic: 'Behavioural', detail: 'Integrity, teamwork and attention to detail are commonly assessed.' },
    ],
  },
];

export const getCompanyById = (id) => companies.find((company) => company.id === id);

export function getRole(company, roleId) {
  if (!company) return null;
  const entry = company.roles.find((role) => role.id === roleId) || company.roles[0];
  if (!entry) return null;
  const bank = roleBank[entry.id] || { title: entry.id, questions: [] };
  return {
    id: entry.id,
    title: bank.title || entry.title,
    skills: entry.skills || [],
    technicalQuestions: [...(entry.extra || []), ...(bank.questions || [])],
  };
}

export function getPreparationTopics(company, roleId) {
  const role = getRole(company, roleId);
  const skills = role?.skills || [];
  const pick = (pattern, fallback) => {
    const matches = skills.filter((skill) => pattern.test(skill));
    return matches.length ? matches : fallback;
  };
  return [
    { category: 'Programming', topics: pick(/java|python|c\+\+|javascript|typescript|c or|react|node|sql/i, ['Programming fundamentals', 'Problem solving']) },
    { category: 'DSA', topics: ['Arrays & Strings', 'Linked Lists', 'Trees & Graphs', 'Dynamic Programming'] },
    { category: 'DBMS', topics: ['Normalization', 'SQL Joins', 'Indexing', 'Transactions'] },
    { category: 'OOP', topics: ['Encapsulation', 'Inheritance', 'Polymorphism', 'Abstraction'] },
    { category: 'Operating Systems', topics: ['Processes & Threads', 'Memory Management', 'Scheduling', 'Deadlocks'] },
    { category: 'Aptitude', topics: ['Quantitative Aptitude', 'Logical Reasoning', 'Verbal Ability'] },
    { category: 'HR & Behavioural', topics: (company?.hr || []).slice(0, 3).map((item) => item.category) },
  ];
}

const shuffle = (items) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const uniqueByQuestion = (items) =>
  items.filter((item, index, arr) => arr.findIndex((x) => x.question === item.question) === index);

export function buildInterviewQuestions(company, roleId, type, count, difficulty) {
  const role = getRole(company, roleId);
  if (!company || !role) return [];

  const technical = uniqueByQuestion([...role.technicalQuestions, ...genericTechnical]);
  const hr = uniqueByQuestion([...company.hr, ...genericHr]);

  let pool;
  if (type === 'technical') pool = technical;
  else if (type === 'hr') pool = hr;
  else {
    const max = Math.max(technical.length, hr.length);
    pool = [];
    for (let i = 0; i < max; i += 1) {
      if (technical[i]) pool.push({ ...technical[i], interviewType: 'Technical' });
      if (hr[i]) pool.push({ ...hr[i], interviewType: 'HR' });
    }
  }

  const preferred = difficulty ? pool.filter((item) => item.difficulty === difficulty) : [];
  const rest = difficulty ? pool.filter((item) => item.difficulty !== difficulty) : pool;
  return [...shuffle(preferred), ...shuffle(rest)].slice(0, count);
}

export const lastCompanyStorageKey = 'careerx-last-company';

export function saveLastCompany(payload) {
  try {
    localStorage.setItem(lastCompanyStorageKey, JSON.stringify(payload));
  } catch {
    // localStorage may be unavailable in private browsing; ignore.
  }
}

export function getLastCompany() {
  try {
    const raw = localStorage.getItem(lastCompanyStorageKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
