/**
 * Learning resources and per-skill practice guidance for the Skill Gap module.
 *
 * Only well-known, stable provider/documentation URLs are included. If a
 * reliable URL is not known, the resource is shown by name without a URL rather
 * than inventing a link or a course name.
 */

const resource = (name, provider, url = '') => ({ name, provider, url });

export const SKILL_RESOURCES = Object.freeze({
  Python: [
    resource('Python Tutorial', 'Python Software Foundation', 'https://docs.python.org/3/tutorial/'),
    resource('Python for Everybody', 'FreeCodeCamp', 'https://www.freecodecamp.org/learn/scientific-computing-with-python/'),
  ],
  JavaScript: [
    resource('JavaScript Guide', 'MDN Web Docs', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide'),
    resource('JavaScript Algorithms and Data Structures', 'FreeCodeCamp', 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures/'),
  ],
  TypeScript: [resource('TypeScript Handbook', 'TypeScript', 'https://www.typescriptlang.org/docs/handbook/intro.html')],
  React: [
    resource('React Learn', 'React', 'https://react.dev/learn'),
    resource('Front End Development Libraries', 'FreeCodeCamp', 'https://www.freecodecamp.org/learn/front-end-development-libraries/'),
  ],
  'Node.js': [resource('Node.js Learn', 'Node.js', 'https://nodejs.org/en/learn')],
  'Express.js': [resource('Express Getting Started', 'Express', 'https://expressjs.com/en/starter/installing.html')],
  'Vue.js': [resource('Vue.js Guide', 'Vue.js', 'https://vuejs.org/guide/introduction.html')],
  'Next.js': [resource('Next.js Learn', 'Next.js', 'https://nextjs.org/learn')],
  Angular: [resource('Angular Tutorials', 'Angular', 'https://angular.dev/tutorials')],
  HTML: [resource('HTML Basics', 'MDN Web Docs', 'https://developer.mozilla.org/en-US/docs/Learn/Getting_started_with_the_web/HTML_basics')],
  CSS: [resource('CSS Learning Area', 'MDN Web Docs', 'https://developer.mozilla.org/en-US/docs/Learn/CSS')],
  'Tailwind CSS': [resource('Tailwind CSS Documentation', 'Tailwind Labs', 'https://tailwindcss.com/docs')],
  Accessibility: [resource('Accessibility', 'MDN Web Docs', 'https://developer.mozilla.org/en-US/docs/Web/Accessibility')],
  'Web Performance': [resource('Web Performance', 'MDN Web Docs', 'https://developer.mozilla.org/en-US/docs/Web/Performance')],
  Java: [resource('Java Tutorials', 'Oracle Dev.java', 'https://dev.java/learn/')],
  'Spring Boot': [resource('Spring Guides', 'Spring', 'https://spring.io/guides')],
  'C++': [resource('C++ Reference', 'cppreference', 'https://en.cppreference.com/w/')],
  SQL: [
    resource('SQL Tutorial', 'W3Schools', 'https://www.w3schools.com/sql/'),
    resource('SQL Tutorial', 'GeeksforGeeks', 'https://www.geeksforgeeks.org/sql-tutorial/'),
  ],
  MySQL: [resource('MySQL Documentation', 'Oracle', 'https://dev.mysql.com/doc/')],
  PostgreSQL: [resource('PostgreSQL Documentation', 'PostgreSQL', 'https://www.postgresql.org/docs/')],
  MongoDB: [resource('MongoDB Documentation', 'MongoDB', 'https://www.mongodb.com/docs/')],
  Redis: [resource('Redis Documentation', 'Redis', 'https://redis.io/docs/latest/')],
  SQLite: [resource('SQLite Documentation', 'SQLite', 'https://www.sqlite.org/docs.html')],
  Git: [resource('Git Documentation', 'Git', 'https://git-scm.com/doc')],
  GitHub: [resource('GitHub Docs', 'GitHub', 'https://docs.github.com/')],
  Docker: [resource('Docker Get Started', 'Docker', 'https://docs.docker.com/get-started/')],
  Kubernetes: [resource('Kubernetes Tutorials', 'Kubernetes', 'https://kubernetes.io/docs/tutorials/')],
  Linux: [resource('Linux Journey', 'Linux Journey', 'https://linuxjourney.com/')],
  AWS: [resource('AWS Documentation', 'Amazon Web Services', 'https://docs.aws.amazon.com/'), resource('AWS Skill Builder', 'AWS', 'https://skillbuilder.aws/')],
  Azure: [resource('Azure Documentation', 'Microsoft Learn', 'https://learn.microsoft.com/azure/')],
  GCP: [resource('Google Cloud Documentation', 'Google Cloud', 'https://cloud.google.com/docs'), resource('Google Cloud Skills Boost', 'Google Cloud', 'https://www.cloudskillsboost.google/')],
  Terraform: [resource('Terraform Tutorials', 'HashiCorp', 'https://developer.hashicorp.com/terraform/tutorials')],
  Jenkins: [resource('Jenkins Documentation', 'Jenkins', 'https://www.jenkins.io/doc/')],
  Nginx: [resource('NGINX Documentation', 'NGINX', 'https://nginx.org/en/docs/')],
  'REST APIs': [resource('HTTP Overview', 'MDN Web Docs', 'https://developer.mozilla.org/en-US/docs/Web/HTTP')],
  GraphQL: [resource('GraphQL Learn', 'GraphQL Foundation', 'https://graphql.org/learn/')],
  'CI/CD': [resource('GitHub Actions Documentation', 'GitHub', 'https://docs.github.com/en/actions')],
  'Unit Testing': [resource('Jest Documentation', 'Jest', 'https://jestjs.io/docs/getting-started')],
  Jest: [resource('Jest Documentation', 'Jest', 'https://jestjs.io/docs/getting-started')],
  Pytest: [resource('pytest Documentation', 'pytest', 'https://docs.pytest.org/')],
  JUnit: [resource('JUnit User Guide', 'JUnit', 'https://junit.org/junit5/docs/current/user-guide/')],
  Selenium: [resource('Selenium Documentation', 'Selenium', 'https://www.selenium.dev/documentation/')],
  Cypress: [resource('Cypress Documentation', 'Cypress', 'https://docs.cypress.io/')],
  'System Design': [resource('System Design Primer', 'GitHub', 'https://github.com/donnemartin/system-design-primer')],
  Microservices: [resource('Microservices Patterns', 'microservices.io', 'https://microservices.io/patterns/index.html')],
  Kafka: [resource('Apache Kafka Documentation', 'Apache Software Foundation', 'https://kafka.apache.org/documentation/')],
  Agile: [resource('Agile Alliance Resources', 'Agile Alliance', 'https://www.agilealliance.org/agile101/')],
  Scrum: [resource('Scrum Guide', 'Scrum.org', 'https://www.scrum.org/resources/scrum-guide')],
  Jira: [resource('Jira Documentation', 'Atlassian', 'https://support.atlassian.com/jira/')],
  Pandas: [resource('pandas User Guide', 'pandas', 'https://pandas.pydata.org/docs/user_guide/')],
  NumPy: [resource('NumPy Documentation', 'NumPy', 'https://numpy.org/doc/stable/')],
  'Scikit-learn': [resource('scikit-learn User Guide', 'scikit-learn', 'https://scikit-learn.org/stable/user_guide.html')],
  TensorFlow: [resource('TensorFlow Learn', 'TensorFlow', 'https://www.tensorflow.org/learn')],
  PyTorch: [resource('PyTorch Tutorials', 'PyTorch', 'https://pytorch.org/tutorials/')],
  'Machine Learning': [resource('Machine Learning Crash Course', 'Google Developers', 'https://developers.google.com/machine-learning/crash-course'), resource('Kaggle Learn', 'Kaggle', 'https://www.kaggle.com/learn')],
  'Deep Learning': [resource('Deep Learning Specialization', 'DeepLearning.AI', 'https://www.deeplearning.ai/courses/deep-learning-specialization/'), resource('PyTorch Tutorials', 'PyTorch', 'https://pytorch.org/tutorials/')],
  NLP: [resource('Hugging Face NLP Course', 'Hugging Face', 'https://huggingface.co/learn/nlp-course')],
  MLOps: [resource('MLOps Resources', 'Microsoft Learn', 'https://learn.microsoft.com/azure/machine-learning/')],
  Statistics: [resource('Statistics and Probability', 'Khan Academy', 'https://www.khanacademy.org/math/statistics-probability')],
  'Data Analysis': [resource('Data Analysis with Python', 'FreeCodeCamp', 'https://www.freecodecamp.org/learn/data-analysis-with-python/')],
  'Data Visualization': [resource('Data Visualization', 'Kaggle Learn', 'https://www.kaggle.com/learn/data-visualization')],
  'Data Cleaning': [resource('Data Cleaning', 'Kaggle Learn', 'https://www.kaggle.com/learn/data-cleaning')],
  'A/B Testing': [resource('A/B Testing', 'Kaggle Learn', 'https://www.kaggle.com/learn/ab-testing')],
  Excel: [resource('Excel Training', 'Microsoft Learn', 'https://support.microsoft.com/excel')],
  'Power BI': [resource('Power BI Documentation', 'Microsoft Learn', 'https://learn.microsoft.com/power-bi/')],
  Tableau: [resource('Tableau Training', 'Tableau', 'https://www.tableau.com/learn/training')],
  'Data Modeling': [resource('Data Modeling', 'Microsoft Learn', 'https://learn.microsoft.com/power-bi/transform-model/')],
  ETL: [resource('Data Integration', 'Microsoft Learn', 'https://learn.microsoft.com/azure/data-factory/')],
});

const DEFAULT_RESOURCES = Object.freeze({
  programming: [
    resource('FreeCodeCamp Curriculum', 'FreeCodeCamp', 'https://www.freecodecamp.org/learn'),
    resource('Programming Tutorials', 'GeeksforGeeks', 'https://www.geeksforgeeks.org/'),
  ],
  frameworks: [
    resource('MDN Web Docs', 'MDN', 'https://developer.mozilla.org/'),
    resource('FreeCodeCamp Curriculum', 'FreeCodeCamp', 'https://www.freecodecamp.org/learn'),
  ],
  databases: [
    resource('W3Schools SQL Tutorial', 'W3Schools', 'https://www.w3schools.com/sql/'),
    resource('Database Tutorials', 'GeeksforGeeks', 'https://www.geeksforgeeks.org/'),
  ],
  tools: [
    resource('Microsoft Learn', 'Microsoft Learn', 'https://learn.microsoft.com/'),
    resource('GeeksforGeeks Tutorials', 'GeeksforGeeks', 'https://www.geeksforgeeks.org/'),
  ],
  dataAi: [
    resource('Kaggle Learn', 'Kaggle', 'https://www.kaggle.com/learn'),
    resource('Machine Learning Crash Course', 'Google Developers', 'https://developers.google.com/machine-learning/crash-course'),
  ],
  soft: [
    resource('Communication and collaboration practice', 'GeeksforGeeks', 'https://www.geeksforgeeks.org/'),
  ],
  custom: [resource('Official technology documentation', 'Vendor documentation')],
});

export const resourcesForSkill = (name, category = 'tools') => {
  const direct = SKILL_RESOURCES[name];
  if (direct?.length) return direct.slice(0, 3);
  return (DEFAULT_RESOURCES[category] || DEFAULT_RESOURCES.custom).slice(0, 2);
};

/**
 * Specific practice guidance for common skills. The fallback still references
 * the actual skill name and category, so recommendations never become generic
 * "learn something" advice.
 */
export const SKILL_GUIDANCE = Object.freeze({
  Python: {
    fundamentals: 'Learn syntax, functions, collections, exceptions and file handling.',
    practice: 'Solve small scripting exercises and write a utility that processes a real file or dataset.',
    project: 'Build a command-line or notebook-based tool that solves a genuine problem and document how to run it.',
    advanced: 'Practise testing, packaging and working with APIs or datasets at a larger scale.',
  },
  JavaScript: {
    fundamentals: 'Learn scope, functions, arrays, objects, promises and the event loop.',
    practice: 'Build small browser exercises that fetch and render data, then refactor them into reusable functions.',
    project: 'Build an interactive web app with real data and explain how state and events are handled.',
    advanced: 'Practise performance, accessibility and testing in a larger application.',
  },
  React: {
    fundamentals: 'Learn components, props, state, hooks, lists and forms.',
    practice: 'Recreate a small UI from a real product and separate state from presentation.',
    project: 'Build a multi-page React app that consumes a public API and handles loading, empty and error states.',
    advanced: 'Practise routing, performance, accessibility and component testing.',
  },
  'Node.js': {
    fundamentals: 'Learn modules, async/await, the event loop, environment variables and error handling.',
    practice: 'Build small scripts and a simple HTTP service with validation.',
    project: 'Build a REST API with authentication, persistence and tests, then document the endpoints.',
    advanced: 'Practise logging, validation, security and deployment.',
  },
  'Express.js': {
    fundamentals: 'Learn routing, middleware, request validation and error handling.',
    practice: 'Build a small CRUD API and test each endpoint with real requests.',
    project: 'Build a documented API that stores data in MongoDB or SQL and validates every input.',
    advanced: 'Practise authentication, rate limiting and production error handling.',
  },
  SQL: {
    fundamentals: 'Learn SELECT, filtering, joins, grouping and aggregate functions.',
    practice: 'Write queries against a public or sample dataset and explain the result of each query.',
    project: 'Build an analysis that joins multiple tables and answers a real business question.',
    advanced: 'Practise subqueries, window functions, indexing and query plans.',
  },
  MongoDB: {
    fundamentals: 'Learn documents, collections, CRUD operations and indexes.',
    practice: 'Model a small application dataset and practise queries and updates.',
    project: 'Build an API backed by MongoDB with validation and useful indexes.',
    advanced: 'Practise aggregation pipelines, schema design and backup/restore.',
  },
  Java: {
    fundamentals: 'Learn classes, interfaces, collections, exceptions and generics.',
    practice: 'Solve small object-oriented exercises and write tests for them.',
    project: 'Build a small service with clear object-oriented boundaries and persistence.',
    advanced: 'Practise concurrency, Spring Boot and production testing.',
  },
  'Spring Boot': {
    fundamentals: 'Learn dependency injection, controllers, services, repositories and configuration.',
    practice: 'Build a small REST service and test each layer.',
    project: 'Build a documented Spring Boot API with validation, persistence and error handling.',
    advanced: 'Practise security, testing and deployment.',
  },
  'Machine Learning': {
    fundamentals: 'Learn supervised vs unsupervised learning, train/test splits, overfitting and evaluation metrics.',
    practice: 'Complete a guided model-building exercise and explain why you chose the metric.',
    project: 'Build an end-to-end model on a real dataset, compare baselines and report limitations.',
    advanced: 'Practise feature engineering, cross-validation and model deployment.',
  },
  'Deep Learning': {
    fundamentals: 'Learn neural networks, activation functions, loss functions and backpropagation.',
    practice: 'Train a small network on a standard dataset and inspect learning curves.',
    project: 'Build and evaluate a deep-learning model with a clear baseline and error analysis.',
    advanced: 'Practise transfer learning, regularisation and experiment tracking.',
  },
  Statistics: {
    fundamentals: 'Learn distributions, sampling, confidence intervals and hypothesis testing.',
    practice: 'Work through a dataset and explain each statistical choice in plain language.',
    project: 'Design a small analysis or experiment and report uncertainty honestly.',
    advanced: 'Practise experiment design, power analysis and regression diagnostics.',
  },
  Git: {
    fundamentals: 'Learn commits, branches, merges, pull requests and resolving conflicts.',
    practice: 'Practise a feature-branch workflow in a small repository.',
    project: 'Publish a project with meaningful commit history and a clear README.',
    advanced: 'Practise rebasing, release tags and code-review workflows.',
  },
  Docker: {
    fundamentals: 'Learn images, containers, volumes, networks and Dockerfiles.',
    practice: 'Containerise a small application and run it locally.',
    project: 'Package an app with Docker and document the exact commands to run it.',
    advanced: 'Practise multi-stage builds, Compose and deployment.',
  },
  AWS: {
    fundamentals: 'Learn core compute, storage, networking and identity concepts.',
    practice: 'Complete a guided hands-on lab and document what each resource does.',
    project: 'Deploy a small application using managed cloud services and explain the cost/security trade-offs.',
    advanced: 'Practise monitoring, infrastructure-as-code and least-privilege access.',
  },
  'REST APIs': {
    fundamentals: 'Learn HTTP methods, status codes, headers, JSON and resource modelling.',
    practice: 'Call a public API and handle success, empty and error responses.',
    project: 'Build and document a REST API with validation and sensible status codes.',
    advanced: 'Practise pagination, authentication, versioning and rate limiting.',
  },
  'Data Visualization': {
    fundamentals: 'Learn chart selection, scales, labels and honest visual encoding.',
    practice: 'Recreate a dashboard from a public dataset and explain the choices.',
    project: 'Build a dashboard that answers a specific question with real data.',
    advanced: 'Practise interactivity, accessibility and narrative structure.',
  },
  'Data Analysis': {
    fundamentals: 'Learn data types, cleaning, summary statistics and exploratory analysis.',
    practice: 'Analyse a public dataset and write down what you can and cannot conclude.',
    project: 'Build an end-to-end analysis with a clear question, method and limitations.',
    advanced: 'Practise experiment analysis, reporting and reproducibility.',
  },
});

export const guidanceForSkill = (name, category = 'tools') => {
  if (SKILL_GUIDANCE[name]) return SKILL_GUIDANCE[name];
  const label = String(name || 'this skill');
  const categoryGuidance = {
    programming: {
      fundamentals: `Learn the core syntax, data types and control flow of ${label}.`,
      practice: `Solve small ${label} exercises and explain your solution out loud.`,
      project: `Build a small program that uses ${label} to solve a real task.`,
      advanced: `Practise testing and debugging a larger ${label} program.`,
    },
    frameworks: {
      fundamentals: `Learn the core building blocks and conventions of ${label}.`,
      practice: `Rebuild a small example using ${label} and add one feature of your own.`,
      project: `Build a small project that demonstrates ${label} in a realistic workflow.`,
      advanced: `Practise testing, performance and maintainability with ${label}.`,
    },
    databases: {
      fundamentals: `Learn how ${label} stores data and how to query it safely.`,
      practice: `Create a sample dataset and write queries that answer real questions.`,
      project: `Build a small application that persists and retrieves data with ${label}.`,
      advanced: `Practise indexing, data modelling and query performance with ${label}.`,
    },
    dataAi: {
      fundamentals: `Learn the core concepts and terminology behind ${label}.`,
      practice: `Complete a guided ${label} exercise on a small, real dataset.`,
      project: `Apply ${label} in an end-to-end analysis or model and report limitations.`,
      advanced: `Practise evaluation, reproducibility and communication of ${label} results.`,
    },
    soft: {
      fundamentals: `Understand what ${label} looks like in a real team or project.`,
      practice: `Write a short STAR example showing ${label} from your own experience.`,
      project: `Use ${label} in a team or project and capture a concrete example of the result.`,
      advanced: `Practise describing ${label} clearly in interviews with measurable outcomes.`,
    },
  };
  return categoryGuidance[category] || {
    fundamentals: `Learn the fundamentals of ${label} from its official documentation.`,
    practice: `Complete a small guided exercise using ${label}.`,
    project: `Build a small project that demonstrates ${label} and document what you learned.`,
    advanced: `Practise explaining ${label} decisions and trade-offs in an interview.`,
  };
};
