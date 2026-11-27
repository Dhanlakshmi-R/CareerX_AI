import { useResume } from '../../contexts/ResumeContext';
import { FileText } from 'lucide-react';

export default function ResumePreview() {
  const { resume } = useResume();

  return (
    <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-cyan-500 to-violet-500 p-6 text-white">
        <h2 className="text-2xl font-bold">Resume Preview</h2>
        <p className="text-sm opacity-90">A4 Paper Format</p>
      </div>

      {/* A4 Styled Content */}
      <div className="p-8 max-w-md bg-white">
        {/* Personal Info */}
        {resume.personal?.name && (
          <div className="border-b border-gray-200 pb-4 mb-4">
            <h1 className="text-2xl font-bold text-gray-900 mb-1">
              {resume.personal.name}
            </h1>
            <div className="text-gray-600 text-sm space-y-1">
              {resume.personal.email && (
                <div>{resume.personal.email}</div>
              )}
              {resume.personal.phone && (
                <div>{resume.personal.phone}</div>
              )}
              {resume.personal.location && (
                <div>{resume.personal.location}</div>
              )}
            </div>
          </div>
        )}

        {/* Summary */}
        {resume.summary && (
          <section className="mb-4">
            <h3 className="text-gray-700 font-semibold text-xs uppercase letter-spacing-wider mb-2">
              PROFESSIONAL SUMMARY
            </h3>
            <p className="text-gray-800 text-sm leading-relaxed">
              {resume.summary}
            </p>
          </section>
        )}

        {/* Skills */}
        {resume.skills && resume.skills.length > 0 && (
          <section className="mb-4">
            <h3 className="text-gray-700 font-semibold text-xs uppercase letter-spacing-wider mb-2">
              TECHNICAL SKILLS
            </h3>
            <div className="flex flex-wrap gap-2">
              {resume.skills.map((skill, idx) => (
                <span
                  key={idx}
                  className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Experience */}
        {resume.experience && resume.experience.length > 0 && (
          <section className="mb-4">
            <h3 className="text-gray-700 font-semibold text-xs uppercase letter-spacing-wider mb-3">
              EXPERIENCE
            </h3>
            {resume.experience.map((exp, idx) => (
              <div key={idx} className="mb-3">
                <div className="flex justify-between items-start mb-1">
                  <h4 className="text-gray-900 font-semibold text-sm">
                    {exp.title}
                  </h4>
                  <span className="text-gray-500 text-xs">
                    {exp.duration || 'Present'}
                  </span>
                </div>
                <p className="text-gray-600 text-sm italic mb-2">
                  {exp.company}
                </p>
                {exp.responsibilities && exp.responsibilities.length > 0 && (
                  <ul className="text-gray-700 text-xs space-y-1 ml-2">
                    {exp.responsibilities.map((resp, respIdx) => (
                      <li key={respIdx} className="flex items-start">
                        <span className="text-gray-400 mr-1">•</span>
                        {resp}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}

        {/* Education */}
        {resume.education && resume.education.length > 0 && (
          <section className="mb-4">
            <h3 className="text-gray-700 font-semibold text-xs uppercase letter-spacing-wider mb-3">
              EDUCATION
            </h3>
            {resume.education.map((edu, idx) => (
              <div key={idx} className="mb-2">
                <h4 className="text-gray-900 font-semibold text-sm">
                  {edu.degree}
                </h4>
                <p className="text-gray-600 text-sm italic">
                  {edu.institution}
                  {edu.duration && ` • ${edu.duration}`}
                </p>
              </div>
            ))}
          </section>
        )}

        {/* Projects */}
        {resume.projects && resume.projects.length > 0 && (
          <section className="mb-4">
            <h3 className="text-gray-700 font-semibold text-xs uppercase letter-spacing-wider mb-3">
              PROJECTS
            </h3>
            {resume.projects.map((proj, idx) => (
              <div key={idx} className="mb-3">
                <h4 className="text-gray-900 font-semibold text-sm">
                  {proj.title}
                </h4>
                {proj.description && (
                  <p className="text-gray-700 text-xs mt-1">
                    {proj.description}
                  </p>
                )}
              </div>
            ))}
          </section>
        )}

        {/* Empty State */}
        {!resume.personal?.name && (
          <div className="text-center py-12 text-gray-400">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="text-gray-500 font-medium mb-2">
              Resume Not Started
            </h3>
            <p className="text-sm">
              Fill in your details on the left to see a live preview
            </p>
          </div>
        )}
      </div>
    </div>
  );
}