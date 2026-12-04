import { Mail, MessageCircle } from 'lucide-react';

const supportEmail = import.meta.env.VITE_CONTACT_EMAIL || 'dhanlaxmi291@gmail.com';

export default function HelpSupport() {
  return (
    <div className="min-h-screen bg-[#F4F6F3]">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[820px] mx-auto">
        <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">Help &amp; Support</h1>
        <p className="text-sm text-muted mb-6">Need help with your account or preparation?</p>

        <div className="bg-white border border-borderc rounded-[14px] p-6 shadow-card space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-sage flex items-center justify-center flex-shrink-0">
              <Mail size={18} className="text-primary" />
            </div>
            <div>
              <h2 className="font-heading text-[16px] font-semibold text-charcoal">Email support</h2>
              <p className="text-sm text-muted mb-2">Send us your question and we will get back to you.</p>
              <a
                href={`mailto:${supportEmail}`}
                className="text-sm font-medium text-primary hover:underline"
              >
                {supportEmail}
              </a>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-sage flex items-center justify-center flex-shrink-0">
              <MessageCircle size={18} className="text-primary" />
            </div>
            <div>
              <h2 className="font-heading text-[16px] font-semibold text-charcoal">Common questions</h2>
              <ul className="text-sm text-muted space-y-1 mt-1">
                <li>• Can’t log in? Confirm your email and password, or register a new account.</li>
                <li>• Company preparation? Open Companies &amp; Interview Prep, choose a company and a job role.</li>
                <li>• Profile not updating? Save the profile form and refresh the page.</li>
                <li>• Dashboard empty? Complete your resume and profile details first.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}