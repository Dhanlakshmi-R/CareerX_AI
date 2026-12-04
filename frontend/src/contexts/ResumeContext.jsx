/**
 * Legacy local resume state used only by the Phase 1 demo modules
 * (dashboard, job matcher, skill gap and progress). Resume Builder has been
 * removed, so nothing writes to this context any more; it only reads existing
 * browser data so those modules keep working. The Resume Analyzer does not
 * depend on this context and uses uploaded PDF/DOCX files instead.
 */
import { createContext, useContext, useEffect, useState, useReducer } from 'react';

const initialState = {
  personal: {
    name: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    github: '',
  },
  summary: '',
  skills: [],
  experience: [],
  education: [],
  projects: [],
};

function resumeReducer(state, action) {
  switch (action.type) {
    case 'UPDATE_PERSONAL':
      return { ...state, personal: { ...state.personal, ...action.payload } };
    case 'UPDATE_SUMMARY':
      return { ...state, summary: action.payload };
    case 'ADD_SKILL':
      return { ...state, skills: [...state.skills, action.payload] };
    case 'REMOVE_SKILL':
      return { ...state, skills: state.skills.filter((s) => s !== action.payload) };
    case 'UPDATE_SKILLS':
      return { ...state, skills: action.payload };
    case 'ADD_EXPERIENCE':
      return { ...state, experience: [...state.experience, action.payload] };
    case 'UPDATE_EXPERIENCE':
      return {
        ...state,
        experience: state.experience.map((exp) =>
          exp.id === action.payload.id ? { ...exp, ...action.payload } : exp
        ),
      };
    case 'REMOVE_EXPERIENCE':
      return { ...state, experience: state.experience.filter((e) => e.id !== action.payload) };
    case 'ADD_EDUCATION':
      return { ...state, education: [...state.education, action.payload] };
    case 'UPDATE_EDUCATION':
      return {
        ...state,
        education: state.education.map((edu) =>
          edu.id === action.payload.id ? { ...edu, ...action.payload } : edu
        ),
      };
    case 'REMOVE_EDUCATION':
      return { ...state, education: state.education.filter((e) => e.id !== action.payload) };
    case 'ADD_PROJECT':
      return { ...state, projects: [...state.projects, action.payload] };
    case 'UPDATE_PROJECT':
      return {
        ...state,
        projects: state.projects.map((proj) =>
          proj.id === action.payload.id ? { ...proj, ...action.payload } : proj
        ),
      };
    case 'REMOVE_PROJECT':
      return { ...state, projects: state.projects.filter((p) => p.id !== action.payload) };
    case 'SET_RESUME':
      return action.payload;
    case 'RESET_RESUME':
      return initialState;
    default:
      return state;
  }
}

const ResumeContext = createContext({});

const loadSavedResume = (fallback) => {
  try {
    const savedResume = localStorage.getItem('careerx-ai-resume');
    if (!savedResume) return fallback;
    const parsed = JSON.parse(savedResume);
    return {
      ...fallback,
      ...parsed,
      personal: { ...fallback.personal, ...(parsed.personal || {}) },
    };
  } catch (e) {
    console.error('Failed to parse saved resume', e);
    return fallback;
  }
};

export function ResumeProvider({ children }) {
  const [resume, dispatch] = useReducer(resumeReducer, initialState, loadSavedResume);

  // Save to localStorage on change
  useEffect(() => {
    localStorage.setItem('careerx-ai-resume', JSON.stringify(resume));
  }, [resume]);

  return (
    <ResumeContext.Provider value={{ resume, dispatch }}>
      {children}
    </ResumeContext.Provider>
  );
}

export const useResume = () => {
  const context = useContext(ResumeContext);
  if (!context) {
    throw new Error('useResume must be used within ResumeProvider');
  }
  return context;
};
