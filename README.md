# CareerX AI – Career Development and Placement Preparation Platform

<p align="center">
  A unified platform to help students analyze their resumes, prepare for job opportunities, identify skill gaps, and practise company-specific interviews.
</p>

---

## 📌 About the Project

**CareerX AI** is a full-stack web application designed to simplify and improve the placement preparation process for students. It brings essential career development activities together in one platform, helping students understand their current capabilities and prepare more effectively for job opportunities.

The platform provides resume analysis, job description matching, skill gap identification, company-specific interview preparation, and career progress tracking through an integrated dashboard.

## 🎯 Problem Statement

Students often rely on multiple disconnected platforms for resume evaluation, job preparation, skill development, and interview practice. This makes placement preparation time-consuming and difficult to manage.

CareerX AI addresses this problem by integrating these activities into a centralized platform, enabling students to evaluate their readiness, identify areas for improvement, and organize their preparation effectively.

## ✨ Key Features

- **Secure Authentication:** User registration, login, and profile management.
- **Resume Analyzer:** Evaluates resume content, identifies strengths, and highlights areas for improvement.
- **Job Description Matcher:** Compares a resume against a selected job description and identifies relevant matches.
- **Skill Gap Analysis:** Identifies missing or underrepresented skills and provides improvement recommendations.
- **Company Intelligence:** Provides company-related information, role expectations, and recruitment preparation resources.
- **Interview Preparation:** Supports technical and HR interview practice with answer evaluation and feedback.
- **Career Dashboard:** Displays career preparation activities and progress in one place.

## 🧩 Project Modules

| Module | Description |
|---|---|
| Authentication & Profile Management | Handles user registration, login, and profile information. |
| Resume Analyzer | Evaluates resume quality and content. |
| Job Description Matcher | Compares resumes with selected job descriptions. |
| Skill Gap Analysis | Identifies skill gaps and recommends improvements. |
| Company Intelligence & Interview Preparation | Provides company-specific information and interview practice. |
| Career Dashboard & Progress Tracking | Displays preparation activities and progress. |

## 🛠️ Technology Stack

### Frontend
- React.js
- Vite
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js
- REST APIs

### Database
- MongoDB Atlas
- Mongoose

### Authentication & Security
- JSON Web Token (JWT)
- bcrypt password hashing
- Protected routes and authentication middleware

### Development Tools
- Visual Studio Code
- Git
- GitHub
- Postman

## 🏗️ System Architecture

CareerX AI follows a client-server architecture.

1. The React frontend provides the user interface.
2. The frontend communicates with the backend through REST APIs.
3. The Node.js and Express.js backend processes requests and applies application logic.
4. MongoDB Atlas stores application data.
5. Authentication mechanisms protect user-specific resources.

**Application Flow:**

`User → React Frontend → Express.js APIs → MongoDB Atlas → Response to User`

## 🔄 Application Workflow

1. Users register or log in to CareerX AI.
2. Users access their career dashboard.
3. They upload a resume for analysis.
4. They compare their resume with a selected job description.
5. They identify skill gaps and explore improvement recommendations.
6. They access company-specific information and practise interview questions.
7. They monitor their preparation activities through the dashboard.

## 📂 Project Structure

```text
CareerX_AI/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── tests/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

*Note: The structure above is illustrative. Adjust it to match the actual repository.*

## ⚙️ System Requirements

- Node.js and npm
- MongoDB Atlas account
- Modern web browser
- Visual Studio Code or another code editor
- Internet connection

## 🚀 Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd CareerX_AI
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies

Open another terminal:

```bash
cd frontend
npm install
```

## 🔐 Environment Configuration

Create the required environment files and configure the variables used by your application.

**Backend `.env` example:**

```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_secure_secret
CLIENT_URL=http://localhost:5173
```

**Frontend `.env` example:**

```env
VITE_API_URL=http://localhost:5000
```

Replace the example names with the exact environment variable names expected by your source code. Never commit actual credentials, database connection strings, or secret keys to GitHub.

## ▶️ Running the Application

### Start the Backend

```bash
cd backend
node server.js
```

### Start the Frontend

Open a separate terminal:

```bash
cd frontend
npm run dev
```

Open the local URL displayed by Vite in your browser. It is commonly:

```text
http://localhost:5173
```

Ensure both the frontend and backend servers are running.

## 🗄️ Database

CareerX AI uses **MongoDB Atlas** as its cloud database and Mongoose for database interaction.

The database supports application data such as user accounts, profiles, resumes, job-related information, interview preparation activities, and career progress, according to the implemented data models.

## 🔒 Security

The application incorporates security measures such as:

- Password hashing.
- JWT-based authentication.
- Protected backend routes.
- Input validation.
- Environment-based configuration.
- Restricted access to authenticated resources.

## 🧪 Testing

The project includes backend tests and frontend quality checks.

Run the backend tests using the test command configured in the backend `package.json`.

Frontend checks can be performed using the available lint and build scripts:

```bash
cd frontend
npm run lint
npm run build
```

## 📸 Application Screenshots

Add screenshots of the following pages to showcase the application:

- Login and Registration
- Student Dashboard
- Resume Analyzer
- Job Description Matcher
- Skill Gap Analysis
- Company Intelligence
- Interview Preparation

Example:

```md
![CareerX AI Dashboard](screenshots/dashboard.png)
```

## 🔮 Future Enhancements

- Integration with additional job portals.
- More advanced resume evaluation techniques.
- Expanded company-specific interview resources.
- Personalized learning recommendations.
- Additional career analytics and reporting.
- Enhanced interview evaluation capabilities.

## 🤝 Contribution

Contributions and suggestions are welcome.

1. Fork the repository.
2. Create a new feature branch.
3. Commit your changes.
4. Push the branch.
5. Submit a pull request.

## 📄 License

This project is developed for academic and educational purposes. Add an appropriate open-source license if you intend to distribute it under one.

---

<p align="center">
  <b>CareerX AI</b><br/>
  Empowering Students for Better Career Opportunities.
</p>

<!-- mongodb+srv://dhanlaxmi291_db_user:<db_password>@cluster0.cfjqrni.mongodb.net/ -->