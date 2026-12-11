import { Mail, Code2, Link2, FileText } from 'lucide-react';

const contact = {
  email: import.meta.env.VITE_CONTACT_EMAIL || 'dhanlaxmi291@gmail.com',
  github: import.meta.env.VITE_GITHUB_URL || 'https://github.com/Dhanlakshmi-R',
  linkedin: import.meta.env.VITE_LINKEDIN_URL || '',
};

// BASE_URL keeps this working when the app is hosted under a sub-path
// (for example GitHub Pages project sites) instead of the domain root.
const resumeUrl = `${import.meta.env.BASE_URL}resume/my-resume.pdf`;

export default function Footer() {
  return (
    <footer className="bg-footer text-footertext">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <span className="text-white font-heading font-bold text-sm">C</span>
              </div>
              <span className="text-lg font-heading font-bold text-footertext">
                CareerX <span className="text-primary">AI</span>
              </span>
            </div>
            <p className="text-sm text-footermuted leading-relaxed max-w-sm">
              Smarter resume preparation. Better company insights. Stronger interview readiness.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-heading font-semibold text-footertext mb-3">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              {[
                { label: 'Home', id: 'home' },
                { label: 'Features', id: 'features' },
                { label: 'How It Works', id: 'how-it-works' },
                { label: 'About Us', id: 'about' },
              ].map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => {
                      const el = document.getElementById(item.id);
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="text-footermuted hover:text-footertext transition-colors"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-heading font-semibold text-footertext mb-3">Contact</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href={`mailto:${contact.email}`}
                  className="inline-flex items-center gap-2 text-footermuted hover:text-footertext transition-colors"
                >
                  <Mail size={14} /> {contact.email}
                </a>
              </li>
              {contact.linkedin && (
                <li>
                  <a
                    href={contact.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-footermuted hover:text-footertext transition-colors"
                  >
                    <Link2 size={14} /> LinkedIn
                  </a>
                </li>
              )}
              <li>
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-footermuted hover:text-footertext transition-colors"
                >
                  <FileText size={14} /> Know About Me
                </a>
              </li>
              <li>
                <a
                  href={contact.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-footermuted hover:text-footertext transition-colors"
                >
                  <Code2 size={14} /> GitHub
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-footermuted">
          <span>© 2026 CareerX AI. All rights reserved.</span>
          <div className="flex gap-4">
            <span className="hover:text-footertext cursor-pointer">Privacy Policy</span>
            <span className="hover:text-footertext cursor-pointer">Terms &amp; Conditions</span>
          </div>
        </div>
      </div>
    </footer>
  );
}