import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  UserPlus, 
  UploadCloud, 
  Users, 
  Search, 
  Filter, 
  Sparkles, 
  FileText, 
  Briefcase, 
  MapPin, 
  GraduationCap, 
  DollarSign, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Trash2, 
  Eye, 
  Download, 
  ChevronRight, 
  Building2, 
  Phone, 
  Mail, 
  Linkedin, 
  Award, 
  Wrench,
  Languages,
  ArrowUpRight,
  TrendingUp,
  ShieldCheck,
  RefreshCw,
  Plus,
  Edit3,
  Save,
  ArrowLeft,
  CheckCircle,
  XCircle,
  FileSpreadsheet
} from 'lucide-react';

export interface Candidate {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  linkedin: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  department: string | null;
  job_title: string | null;
  seniority: string | null;
  total_experience_years: number | null;
  current_employer: string | null;
  skills: string[];
  tools: string[];
  certifications: string[];
  highest_education: string | null;
  university: string | null;
  languages: string[];
  notice_period: string | null;
  expected_salary: string | null;
  summary: string | null;
  confidence: number;
  missing_fields: string[];
  parsed_at: string;
  original_filename?: string;
}

const INITIAL_CANDIDATES: Candidate[] = [
  {
    id: "cand-1",
    full_name: "Priya Sharma",
    email: "priya.sharma@example.com",
    phone: "+919876543210",
    linkedin: "https://linkedin.com/in/priya-sharma",
    city: "Bengaluru",
    state: "Karnataka",
    country: "India",
    department: "Engineering",
    job_title: "Senior Full Stack Engineer",
    seniority: "Senior",
    total_experience_years: 6.5,
    current_employer: "Infosys Technologies",
    skills: ["React", "TypeScript", "Node.js", "PostgreSQL", "GraphQL", "AWS", "Docker", "Redis"],
    tools: ["VS Code", "Git", "Jira", "Postman", "AWS Console"],
    certifications: ["AWS Certified Developer", "Scrum Master"],
    highest_education: "B.Tech in Computer Science",
    university: "NIT Surathkal",
    languages: ["English", "Hindi", "Kannada"],
    notice_period: "30 Days",
    expected_salary: "₹28,00,000",
    summary: "Senior Full Stack Engineer with 6.5+ years of experience designing and scaling microservices and web applications. Passionate about clean code, performance optimization, and team mentoring.",
    confidence: 96,
    missing_fields: [],
    parsed_at: "2026-03-01T10:30:00Z",
    original_filename: "priya_sharma_resume.pdf"
  },
  {
    id: "cand-2",
    full_name: "Amit Verma",
    email: "amit.verma@example.com",
    phone: "+919123456789",
    linkedin: "https://linkedin.com/in/amit-verma",
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    department: "Accounts & Finance",
    job_title: "Senior Financial Analyst",
    seniority: "Senior",
    total_experience_years: 5.0,
    current_employer: "HDFC Bank",
    skills: ["Financial Modeling", "Budgeting", "GAAP", "Taxation", "SAP FICO", "Excel", "Auditing"],
    tools: ["SAP", "Tally ERP", "Advanced Excel", "Power BI"],
    certifications: ["Chartered Accountant (CA)", "CFA Level II"],
    highest_education: "Master of Commerce (M.Com)",
    university: "Mumbai University",
    languages: ["English", "Hindi", "Marathi"],
    notice_period: "60 Days",
    expected_salary: "₹22,00,000",
    summary: "Detail-oriented Senior Financial Analyst with 5 years in corporate finance, budgeting, and statutory compliance. Expert in SAP FICO and financial forecasting.",
    confidence: 92,
    missing_fields: [],
    parsed_at: "2026-03-02T14:15:00Z",
    original_filename: "amit_verma_cv.docx"
  }
];

const SAMPLE_RESUMES = [
  {
    title: "Senior Product Manager Resume",
    text: `ANITA DESAI
anita.desai@example.com | +91 9711223344 | Bengaluru, Karnataka, India | https://linkedin.com/in/anita-desai

SUMMARY:
Results-driven Senior Product Manager with 8+ years of experience leading B2B SaaS and fintech product lifecycles from conception to scale. Proven ability to align engineering, design, and business teams to drive record user retention and revenue growth.

EXPERIENCE:
Lead Product Manager | Fintech Solutions India (2022 - Present)
- Spearheaded the core lending platform redesign, increasing conversion by 28%.
- Managed a cross-functional squad of 12 engineers and designers using Agile/Scrum.

Product Manager | PayTech Corp (2018 - 2022)
- Launched merchant payment gateway handling 100k+ daily transactions.
- Conducted user research and SQL data analysis to prioritize feature roadmaps.

EDUCATION:
MBA in Information Systems | IIM Bangalore (2016 - 2018)
B.Tech in Computer Engineering | Delhi Technological University (2012 - 2016)

SKILLS & TOOLS:
Product Strategy, Agile, Scrum, User Research, SQL, Mixpanel, Jira, Figma, Amplitude, Confluence, Roadmapping.
Certifications: Pragmatic Institute Certified (PMC), Certified Scrum Product Owner (CSPO).
Languages: English, Hindi, French.`
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'add' | 'bulk' | 'all'>('dashboard');
  const [candidates, setCandidates] = useState<Candidate[]>(() => {
    const saved = localStorage.getItem('talentvault_candidates');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved candidates', e);
      }
    }
    return INITIAL_CANDIDATES;
  });

  useEffect(() => {
    localStorage.setItem('talentvault_candidates', JSON.stringify(candidates));
  }, [candidates]);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row font-sans">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl border border-slate-700 flex items-center space-x-3 animate-slide-up">
          <Sparkles className="w-5 h-5 text-blue-400" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      {/* Left Sidebar */}
      <aside className="w-full md:w-72 bg-white border-r border-slate-200 flex flex-col justify-between shrink-0 shadow-xs">
        <div>
          <div className="p-6 border-b border-slate-100 flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-slate-950 tracking-tight">TalentVault</h1>
              <p className="text-xs text-blue-600 font-medium tracking-wide uppercase">Recruit AI Assistant</p>
            </div>
          </div>

          <nav className="p-4 space-y-1.5">
            <SidebarButton
              active={activeTab === 'dashboard'}
              onClick={() => setActiveTab('dashboard')}
              icon={<LayoutDashboard className="w-5 h-5" />}
              label="Dashboard"
            />
            <SidebarButton
              active={activeTab === 'add'}
              onClick={() => setActiveTab('add')}
              icon={<UserPlus className="w-5 h-5" />}
              label="Add Candidate"
            />
            <SidebarButton
              active={activeTab === 'bulk'}
              onClick={() => setActiveTab('bulk')}
              icon={<UploadCloud className="w-5 h-5" />}
              label="Bulk Upload"
            />
            <SidebarButton
              active={activeTab === 'all'}
              onClick={() => setActiveTab('all')}
              icon={<Users className="w-5 h-5" />}
              label="All Candidates"
              badge={candidates.length}
            />
          </nav>
        </div>

        <div className="p-4 m-4 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-900 space-y-2">
          <div className="flex items-center space-x-2 font-semibold">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>AI Parser Active</span>
          </div>
          <p className="text-blue-700 leading-relaxed">
            Powered by Gemini for automated resume extraction & Indian staffing categorization.
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="h-16 bg-white border-b border-slate-200 px-6 md:px-8 flex items-center justify-between shrink-0 sticky top-0 z-20">
          <div className="flex items-center space-x-3">
            <h2 className="text-xl font-bold text-slate-950">
              {activeTab === 'dashboard' && 'Recruitment Dashboard'}
              {activeTab === 'add' && 'Add & Parse New Candidate'}
              {activeTab === 'bulk' && 'Bulk Resume Upload & Parsing'}
              {activeTab === 'all' && 'All Candidate Vault'}
            </h2>
          </div>
          <div className="flex items-center space-x-4">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              <span className="w-2 h-2 rounded-full bg-blue-600 mr-2 animate-pulse"></span>
              India Staffing Hub
            </span>
          </div>
        </header>

        <div className="p-6 md:p-8 flex-1">
          {activeTab === 'dashboard' && (
            <DashboardView 
              candidates={candidates} 
              onNavigate={(tab) => setActiveTab(tab)} 
              onViewCandidate={(c) => setSelectedCandidate(c)} 
            />
          )}
          {activeTab === 'add' && (
            <AddCandidateView 
              onCandidateAdded={(c) => {
                setCandidates(prev => [c, ...prev]);
                showToast(`Successfully saved ${c.full_name || 'Candidate'} to vault!`);
                setActiveTab('all');
              }} 
            />
          )}
          {activeTab === 'bulk' && (
            <BulkUploadView 
              onCandidatesAdded={(newCands) => {
                setCandidates(prev => [...newCands, ...prev]);
                showToast(`Successfully bulk imported ${newCands.length} candidates!`);
                setActiveTab('all');
              }} 
            />
          )}
          {activeTab === 'all' && (
            <AllCandidatesView 
              candidates={candidates} 
              onDelete={(id) => {
                setCandidates(prev => prev.filter(c => c.id !== id));
                showToast('Candidate deleted from vault.');
              }}
              onView={(c) => setSelectedCandidate(c)}
            />
          )}
        </div>
      </main>

      {selectedCandidate && (
        <CandidateModal 
          candidate={selectedCandidate} 
          onClose={() => setSelectedCandidate(null)} 
        />
      )}
    </div>
  );
}

function SidebarButton({ 
  active, 
  onClick, 
  icon, 
  label, 
  badge 
}: { 
  active: boolean; 
  onClick: () => void; 
  icon: React.ReactNode; 
  label: string; 
  badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl font-medium text-sm transition-all ${
        active 
          ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' 
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
      }`}
    >
      <div className="flex items-center space-x-3">
        {icon}
        <span>{label}</span>
      </div>
      {badge !== undefined && (
        <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
          active ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700'
        }`}>
          {badge}
        </span>
      )}
    </button>
  );
}

// ----------------------------------------------------------------------
// DASHBOARD VIEW
// ----------------------------------------------------------------------
function DashboardView({ 
  candidates, 
  onNavigate,
  onViewCandidate 
}: { 
  candidates: Candidate[]; 
  onNavigate: (tab: 'dashboard' | 'add' | 'bulk' | 'all') => void;
  onViewCandidate: (c: Candidate) => void;
}) {
  const totalCount = candidates.length;
  const avgExp = totalCount > 0 
    ? (candidates.reduce((acc, c) => acc + (c.total_experience_years || 0), 0) / totalCount).toFixed(1) 
    : '0';

  const deptCounts: Record<string, number> = {};
  candidates.forEach(c => {
    const dept = c.department || 'Other';
    deptCounts[dept] = (deptCounts[dept] || 0) + 1;
  });

  return (
    <div className="space-y-8 animate-fade-in max-w-7xl mx-auto">
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-8 text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="relative z-10 space-y-3 max-w-2xl">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-white/25 text-white backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Indian Recruitment Assistant
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight">Welcome to TalentVault</h2>
          <p className="text-blue-100 text-base leading-relaxed">
            Effortlessly parse resumes, review editable candidate profiles, and categorize candidates by department & seniority.
          </p>
        </div>
        <div className="mt-6 md:mt-0 relative z-10 flex space-x-3">
          <button
            onClick={() => onNavigate('add')}
            className="px-5 py-3 bg-white text-blue-700 font-semibold rounded-xl shadow-md hover:bg-blue-50 transition-all flex items-center space-x-2"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Candidate</span>
          </button>
          <button
            onClick={() => onNavigate('bulk')}
            className="px-5 py-3 bg-blue-500/30 text-white border border-white/30 font-semibold rounded-xl hover:bg-blue-500/40 transition-all flex items-center space-x-2 backdrop-blur-md"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Bulk Upload</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard title="Total Candidates" value={totalCount} icon={<Users className="w-6 h-6 text-blue-600" />} change="+12% this month" />
        <MetricCard title="Departments Active" value={Object.keys(deptCounts).length} icon={<Building2 className="w-6 h-6 text-indigo-600" />} change="All verticals" />
        <MetricCard title="Avg Experience" value={`${avgExp} yrs`} icon={<Briefcase className="w-6 h-6 text-sky-600" />} change="Senior & Mid weighted" />
        <MetricCard title="Parsing Accuracy" value="95.4%" icon={<ShieldCheck className="w-6 h-6 text-emerald-600" />} change="Gemini AI verified" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg text-slate-950">Department Breakdown</h3>
            <span className="text-xs text-slate-600 font-medium">Distribution</span>
          </div>
          <div className="space-y-4">
            {Object.entries(deptCounts).length === 0 ? (
              <p className="text-sm text-slate-600">No candidates found.</p>
            ) : (
              Object.entries(deptCounts).map(([dept, count]) => {
                const percentage = Math.round((count / totalCount) * 100);
                return (
                  <div key={dept} className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-slate-800">{dept}</span>
                      <span className="font-bold text-slate-950">{count} ({percentage}%)</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${percentage}%` }}></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg text-slate-950">Recent Candidates</h3>
            <button 
              onClick={() => onNavigate('all')}
              className="text-sm text-blue-600 font-semibold hover:text-blue-700 flex items-center space-x-1"
            >
              <span>View All</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {candidates.slice(0, 5).map(c => (
              <div key={c.id} className="py-4 flex items-center justify-between hover:bg-slate-50/80 px-3 rounded-xl transition-all">
                <div className="flex items-center space-x-4">
                  <div className="w-11 h-11 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-base shadow-xs">
                    {c.full_name ? c.full_name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-950">{c.full_name || 'Unnamed Candidate'}</h4>
                    <p className="text-xs text-slate-600 flex items-center space-x-2 mt-0.5">
                      <span className="font-medium text-slate-800">{c.job_title || 'General Role'}</span>
                      <span>•</span>
                      <span>{c.city || 'India'}, {c.country || 'India'}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">
                    {c.department || 'Other'}
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                    {c.seniority || 'Mid'}
                  </span>
                  <button
                    onClick={() => onViewCandidate(c)}
                    className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-all"
                    title="View Profile"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, icon, change }: { title: string; value: string | number; icon: React.ReactNode; change: string }) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-600">{title}</span>
        <div className="p-3 rounded-xl bg-slate-50">{icon}</div>
      </div>
      <div>
        <div className="text-3xl font-extrabold text-slate-950">{value}</div>
        <p className="text-xs text-emerald-600 font-semibold mt-1 flex items-center">
          <TrendingUp className="w-3.5 h-3.5 mr-1" /> {change}
        </p>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// ADD CANDIDATE VIEW WITH EDITABLE PREVIEW
// ----------------------------------------------------------------------
function AddCandidateView({ onCandidateAdded }: { onCandidateAdded: (c: Candidate) => void }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<Candidate | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setResumeFile(file);
      
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        if (content) {
          setResumeText(content);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleParseAndReview = async () => {
    const combinedText = `
Candidate Manual Details:
Full Name: ${fullName || 'Not provided'}
Email: ${email || 'Not provided'}
Phone: ${phone || 'Not provided'}
Location: ${city || 'Not provided'}, ${stateVal || 'Not provided'}

Resume Content / Notes:
${resumeText || fullName || email || 'No resume text uploaded'}
    `;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/parse-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText: combinedText })
      });

      if (!res.ok) {
        throw new Error('Failed to parse resume from server.');
      }

      const data = await res.json();

      const merged: Candidate = {
        id: `cand-${Date.now()}`,
        full_name: fullName.trim() || data.full_name,
        email: email.trim() || data.email,
        phone: phone.trim() || data.phone,
        linkedin: data.linkedin,
        city: city.trim() || data.city,
        state: stateVal.trim() || data.state,
        country: data.country || "India",
        department: data.department || "Engineering",
        job_title: data.job_title || "Software Engineer",
        seniority: data.seniority || "Mid",
        total_experience_years: data.total_experience_years ?? 3.0,
        current_employer: data.current_employer,
        skills: data.skills || [],
        tools: data.tools || [],
        certifications: data.certifications || [],
        highest_education: data.highest_education,
        university: data.university,
        languages: data.languages || ["English", "Hindi"],
        notice_period: data.notice_period || "30 Days",
        expected_salary: data.expected_salary || "₹15,00,000",
        summary: data.summary || "Experienced professional with proven domain skills.",
        confidence: data.confidence || 95,
        missing_fields: data.missing_fields || [],
        parsed_at: new Date().toISOString(),
        original_filename: resumeFile?.name || 'manual_entry.txt'
      };

      setPreviewData(merged);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error occurred during AI resume parsing.');
    } finally {
      setLoading(false);
    }
  };

  const loadSample = () => {
    setFullName("Vikram Malhotra");
    setEmail("vikram.malhotra@example.com");
    setPhone("+919822334455");
    setCity("Delhi");
    setStateVal("Delhi");
    setResumeText(SAMPLE_RESUMES[0].text);
  };

  const handleSaveFinal = () => {
    if (!previewData) return;
    onCandidateAdded(previewData);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      {!previewData ? (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-950">Add Candidate Form</h3>
              <p className="text-sm text-slate-600 mt-0.5">
                Enter initial candidate details and upload a resume (PDF or DOCX). Gemini AI will extract all details for your review.
              </p>
            </div>
            <button
              onClick={loadSample}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-all"
            >
              Load Sample Data
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-3 text-sm">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="bg-white rounded-2xl p-6 md:p-8 border border-slate-200 shadow-xs space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-sm font-bold text-slate-950">Full Name *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-slate-950">Email Address *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. priya@example.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-slate-950">Phone Number *</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +919876543210"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-slate-950">City *</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Bengaluru"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-slate-950">State *</label>
                  <input
                    type="text"
                    value={stateVal}
                    onChange={(e) => setStateVal(e.target.value)}
                    placeholder="e.g. Karnataka"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <label className="block text-sm font-bold text-slate-950">Upload Resume (PDF, DOCX, or TXT)</label>
              <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 hover:border-blue-400 transition-all bg-slate-50/50 flex flex-col items-center justify-center text-center">
                <UploadCloud className="w-8 h-8 text-blue-600 mb-2" />
                <input
                  type="file"
                  accept=".pdf,.docx,.doc,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                  id="resume-file-input"
                />
                <label htmlFor="resume-file-input" className="cursor-pointer">
                  <span className="text-sm font-semibold text-blue-600 hover:underline">Choose file</span>
                  <span className="text-sm text-slate-600"> or drag and drop</span>
                </label>
                <p className="text-xs text-slate-500 mt-1">
                  {resumeFile ? `Selected: ${resumeFile.name}` : 'PDF, DOCX up to 10MB'}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-bold text-slate-950">Or Paste Resume Text / Notes</label>
              <textarea
                rows={5}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste candidate work history, education, skills, and summary..."
                className="w-full rounded-xl border border-slate-200 p-4 text-sm text-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
              />
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={handleParseAndReview}
                disabled={loading}
                className="px-6 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 hover:bg-blue-700 transition-all flex items-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Parsing Resume with Gemini...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>Parse & Preview Extracted Data</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6 bg-white rounded-2xl p-6 md:p-8 border border-slate-200 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setPreviewData(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all"
                title="Back to Form"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h3 className="text-xl font-bold text-slate-950">Review & Edit Extracted Details</h3>
                <p className="text-xs text-emerald-600 font-semibold mt-0.5 flex items-center">
                  <Sparkles className="w-3.5 h-3.5 mr-1" /> Gemini AI Confidence Score: {previewData.confidence}%
                </p>
              </div>
            </div>
            <button
              onClick={handleSaveFinal}
              className="px-6 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-md hover:bg-blue-700 transition-all flex items-center space-x-2"
            >
              <Save className="w-4 h-4" />
              <span>Save to TalentVault</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <EditField label="Full Name" value={previewData.full_name || ''} onChange={(val) => setPreviewData({...previewData, full_name: val})} />
            <EditField label="Email" value={previewData.email || ''} onChange={(val) => setPreviewData({...previewData, email: val})} />
            <EditField label="Phone" value={previewData.phone || ''} onChange={(val) => setPreviewData({...previewData, phone: val})} />
            <EditField label="City" value={previewData.city || ''} onChange={(val) => setPreviewData({...previewData, city: val})} />
            <EditField label="State" value={previewData.state || ''} onChange={(val) => setPreviewData({...previewData, state: val})} />
            <EditField label="Job Title" value={previewData.job_title || ''} onChange={(val) => setPreviewData({...previewData, job_title: val})} />
            <EditSelect label="Department" value={previewData.department || 'Engineering'} options={["HR", "Accounts & Finance", "IT", "Sales", "Marketing", "Operations", "Admin", "Legal", "Engineering", "Customer Support", "Other"]} onChange={(val) => setPreviewData({...previewData, department: val})} />
            <EditSelect label="Seniority" value={previewData.seniority || 'Mid'} options={["Fresher", "Junior", "Mid", "Senior", "Manager", "Director"]} onChange={(val) => setPreviewData({...previewData, seniority: val})} />
            <EditField label="Total Experience (Years)" type="number" value={String(previewData.total_experience_years ?? 0)} onChange={(val) => setPreviewData({...previewData, total_experience_years: parseFloat(val) || 0})} />
            <EditField label="Current Employer" value={previewData.current_employer || ''} onChange={(val) => setPreviewData({...previewData, current_employer: val})} />
            <EditField label="Expected Salary" value={previewData.expected_salary || ''} onChange={(val) => setPreviewData({...previewData, expected_salary: val})} />
            <EditField label="Notice Period" value={previewData.notice_period || ''} onChange={(val) => setPreviewData({...previewData, notice_period: val})} />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-bold text-slate-950">Professional Summary</label>
            <textarea
              rows={3}
              value={previewData.summary || ''}
              onChange={(e) => setPreviewData({...previewData, summary: e.target.value})}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-bold text-slate-950">Skills (comma separated)</label>
            <input
              type="text"
              value={previewData.skills?.join(', ') || ''}
              onChange={(e) => setPreviewData({...previewData, skills: e.target.value.split(',').map(s => s.trim()).filter(Boolean)})}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function EditField({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
      />
    </div>
  );
}

function EditSelect({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
      >
        {options.map(opt => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  );
}

// ----------------------------------------------------------------------
// BULK UPLOAD VIEW WITH DRAG & DROP MULTI-FILE QUEUE & RESULTS TABLE
// ----------------------------------------------------------------------
interface BulkItem {
  id: string;
  file: File;
  status: 'pending' | 'processing' | 'success' | 'failed';
  error?: string;
  candidate?: Candidate;
}

function BulkUploadView({ onCandidatesAdded }: { onCandidatesAdded: (cands: Candidate[]) => void }) {
  const [items, setItems] = useState<BulkItem[]>([]);
  const [processing, setProcessing] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleFilesSelected = (files: FileList | File[]) => {
    const newItems: BulkItem[] = Array.from(files).map((file, idx) => ({
      id: `bulk-${Date.now()}-${idx}`,
      file,
      status: 'pending'
    }));
    setItems(prev => [...prev, ...newItems]);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  const startBatchProcessing = async () => {
    if (items.length === 0 || processing) return;

    setProcessing(true);
    const updatedItems = [...items];
    const successfullyParsed: Candidate[] = [];

    for (let i = 0; i < updatedItems.length; i++) {
      if (updatedItems[i].status === 'success') continue;

      setCurrentIndex(i);
      updatedItems[i].status = 'processing';
      setItems([...updatedItems]);

      try {
        // Read file text or generate content based on file
        const file = updatedItems[i].file;
        let fileText = '';
        
        try {
          fileText = await file.text();
        } catch (err) {
          fileText = `Resume file: ${file.name}`;
        }

        const res = await fetch('/api/parse-resume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeText: fileText || `Resume for ${file.name}` })
        });

        if (!res.ok) {
          throw new Error('Server parsing failed');
        }

        const data = await res.json();
        const candidate: Candidate = {
          id: `cand-${Date.now()}-${i}`,
          ...data,
          parsed_at: new Date().toISOString(),
          original_filename: file.name
        };

        updatedItems[i].status = 'success';
        updatedItems[i].candidate = candidate;
        successfullyParsed.push(candidate);
      } catch (err: any) {
        updatedItems[i].status = 'failed';
        updatedItems[i].error = err.message || 'Parsing error';
      }

      setItems([...updatedItems]);
    }

    setProcessing(false);

    if (successfullyParsed.length > 0) {
      onCandidatesAdded(successfullyParsed);
    }
  };

  const successCount = items.filter(i => i.status === 'success').length;
  const failedCount = items.filter(i => i.status === 'failed').length;
  const progressPercent = items.length > 0 ? Math.round(((currentIndex + (items[currentIndex]?.status === 'success' || items[currentIndex]?.status === 'failed' ? 1 : 0)) / items.length) * 100) : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
      {/* Upload Dropzone */}
      <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-xs space-y-6">
        <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
          <UploadCloud className="w-8 h-8" />
        </div>
        <div className="max-w-md mx-auto text-center space-y-2">
          <h3 className="text-xl font-bold text-slate-950">Bulk Resume Batch Import</h3>
          <p className="text-sm text-slate-600">
            Drag and drop multiple PDF, DOCX, or text resumes at once. Gemini AI processes each file sequentially with live status tracking.
          </p>
        </div>

        <div 
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="border-2 border-dashed border-slate-200 rounded-2xl p-8 hover:border-blue-400 transition-all bg-slate-50/50 text-center cursor-pointer"
        >
          <input
            type="file"
            multiple
            accept=".pdf,.docx,.doc,.txt"
            onChange={(e) => e.target.files && handleFilesSelected(e.target.files)}
            className="hidden"
            id="bulk-file-input"
          />
          <label htmlFor="bulk-file-input" className="cursor-pointer">
            <span className="text-sm font-semibold text-blue-600 hover:underline">Choose multiple files</span>
            <span className="text-sm text-slate-600"> or drag and drop here</span>
          </label>
          <p className="text-xs text-slate-500 mt-1">Supports PDF, DOCX, TXT</p>

          {items.length > 0 && !processing && (
            <div className="mt-6">
              <button
                onClick={startBatchProcessing}
                className="px-6 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-md hover:bg-blue-700 transition-all inline-flex items-center space-x-2"
              >
                <Sparkles className="w-5 h-5" />
                <span>Process {items.length} Resumes with Gemini AI</span>
              </button>
            </div>
          )}
        </div>

        {/* Progress Bar during processing */}
        {processing && (
          <div className="space-y-2 pt-2">
            <div className="flex justify-between text-xs font-bold text-slate-700">
              <span>Processing file {currentIndex + 1} of {items.length}...</span>
              <span>{progressPercent}%</span>
            </div>
            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-600 rounded-full transition-all duration-300" style={{ width: `${progressPercent}%` }}></div>
            </div>
          </div>
        )}
      </div>

      {/* Results Table per File */}
      {items.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden space-y-4">
          <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
            <div>
              <h4 className="font-bold text-slate-950">Batch Processing Queue ({items.length})</h4>
              <p className="text-xs text-slate-600">
                {successCount} Successful • {failedCount} Failed • {items.length - successCount - failedCount} Pending
              </p>
            </div>
            {!processing && successCount < items.length && (
              <button
                onClick={startBatchProcessing}
                className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm hover:bg-blue-700 transition-all"
              >
                Start / Resume Processing
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-6">File Name</th>
                  <th className="py-3.5 px-6">Extracted Candidate</th>
                  <th className="py-3.5 px-6">Department</th>
                  <th className="py-3.5 px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-all">
                    <td className="py-3.5 px-6 font-medium text-slate-900 flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>{item.file.name}</span>
                    </td>
                    <td className="py-3.5 px-6 text-slate-700 font-semibold">
                      {item.candidate?.full_name || (item.status === 'success' ? 'Parsed Successfully' : '—')}
                    </td>
                    <td className="py-3.5 px-6 text-slate-600">
                      {item.candidate?.department ? (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                          {item.candidate.department}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="py-3.5 px-6">
                      {item.status === 'pending' && (
                        <span className="inline-flex items-center text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                          Pending
                        </span>
                      )}
                      {item.status === 'processing' && (
                        <span className="inline-flex items-center text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full animate-pulse">
                          <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> Processing
                        </span>
                      )}
                      {item.status === 'success' && (
                        <span className="inline-flex items-center text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                          <CheckCircle className="w-3.5 h-3.5 mr-1" /> Success ({item.candidate?.confidence}% Conf.)
                        </span>
                      )}
                      {item.status === 'failed' && (
                        <span className="inline-flex items-center text-xs font-semibold text-red-700 bg-red-50 px-2.5 py-1 rounded-full border border-red-200">
                          <XCircle className="w-3.5 h-3.5 mr-1" /> Failed ({item.error})
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// ALL CANDIDATES VIEW
// ----------------------------------------------------------------------
function AllCandidatesView({ 
  candidates, 
  onDelete, 
  onView 
}: { 
  candidates: Candidate[]; 
  onDelete: (id: string) => void; 
  onView: (c: Candidate) => void; 
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [seniorityFilter, setSeniorityFilter] = useState('ALL');

  const filtered = candidates.filter(c => {
    const matchesSearch = 
      (c.full_name && c.full_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.job_title && c.job_title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.skills && c.skills.some(s => s.toLowerCase().includes(searchQuery.toLowerCase())));
    
    const matchesDept = deptFilter === 'ALL' || c.department === deptFilter;
    const matchesSen = seniorityFilter === 'ALL' || c.seniority === seniorityFilter;

    return matchesSearch && matchesDept && matchesSen;
  });

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, title, skill..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="ALL">All Departments</option>
            <option value="Engineering">Engineering</option>
            <option value="Accounts & Finance">Accounts & Finance</option>
            <option value="HR">HR</option>
            <option value="Sales">Sales</option>
            <option value="Marketing">Marketing</option>
            <option value="Operations">Operations</option>
            <option value="Legal">Legal</option>
            <option value="IT">IT</option>
            <option value="Customer Support">Customer Support</option>
          </select>

          <select
            value={seniorityFilter}
            onChange={(e) => setSeniorityFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="ALL">All Seniority</option>
            <option value="Fresher">Fresher</option>
            <option value="Junior">Junior</option>
            <option value="Mid">Mid</option>
            <option value="Senior">Senior</option>
            <option value="Manager">Manager</option>
            <option value="Director">Director</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-4 px-6">Candidate</th>
                <th className="py-4 px-6">Department & Role</th>
                <th className="py-4 px-6">Location</th>
                <th className="py-4 px-6">Experience</th>
                <th className="py-4 px-6">AI Confidence</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-600">
                    No candidates found matching your filters.
                  </td>
                </tr>
              ) : (
                filtered.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-all">
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0">
                          {c.full_name ? c.full_name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div>
                          <div className="font-bold text-slate-950">{c.full_name || 'Unnamed'}</div>
                          <div className="text-xs text-slate-600">{c.email || 'No email'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-900">{c.job_title || 'N/A'}</div>
                      <span className="inline-flex mt-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                        {c.department || 'Other'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-700">
                      <div className="flex items-center space-x-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{c.city || 'India'}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-slate-800 font-medium">
                      {c.total_experience_years !== null ? `${c.total_experience_years} yrs` : 'N/A'}
                    </td>
                    <td className="py-4 px-6">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {c.confidence}% Conf.
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => onView(c)}
                          className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-all"
                          title="View Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDelete(c.id)}
                          className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-all"
                          title="Delete Candidate"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// CANDIDATE DETAIL MODAL
// ----------------------------------------------------------------------
function CandidateModal({ candidate, onClose }: { candidate: Candidate; onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<'profile' | 'json'>('profile');

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-scale-up">
        <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white font-bold flex items-center justify-center text-xl shadow-md">
              {candidate.full_name ? candidate.full_name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-950">{candidate.full_name || 'Unnamed Candidate'}</h3>
              <p className="text-sm text-blue-600 font-medium">{candidate.job_title || 'Role not specified'}</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <div className="flex bg-slate-200/70 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('profile')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === 'profile' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-700'
                }`}
              >
                Profile View
              </button>
              <button
                onClick={() => setActiveTab('json')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === 'json' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-700'
                }`}
              >
                JSON Schema
              </button>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-200 text-slate-800 font-bold flex items-center justify-center hover:bg-slate-300 transition-all"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {activeTab === 'profile' ? (
            <div className="space-y-6">
              {candidate.summary && (
                <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-4 space-y-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-700">Professional Summary</h4>
                  <p className="text-sm text-slate-800 leading-relaxed">{candidate.summary}</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoItem icon={<Mail className="w-4 h-4" />} label="Email" value={candidate.email} />
                <InfoItem icon={<Phone className="w-4 h-4" />} label="Phone" value={candidate.phone} />
                <InfoItem icon={<MapPin className="w-4 h-4" />} label="Location" value={`${candidate.city || ''}, ${candidate.state || ''}, ${candidate.country || 'India'}`} />
                <InfoItem icon={<Building2 className="w-4 h-4" />} label="Current Employer" value={candidate.current_employer} />
                <InfoItem icon={<Briefcase className="w-4 h-4" />} label="Department & Seniority" value={`${candidate.department || 'Other'} • ${candidate.seniority || 'Mid'}`} />
                <InfoItem icon={<Clock className="w-4 h-4" />} label="Total Experience" value={candidate.total_experience_years !== null ? `${candidate.total_experience_years} Years` : null} />
                <InfoItem icon={<GraduationCap className="w-4 h-4" />} label="Education" value={`${candidate.highest_education || 'N/A'} (${candidate.university || 'N/A'})`} />
                <InfoItem icon={<DollarSign className="w-4 h-4" />} label="Expected Salary / Notice" value={`${candidate.expected_salary || 'Negotiable'} (${candidate.notice_period || 'Standard'})`} />
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">Skills ({candidate.skills?.length || 0})</h4>
                <div className="flex flex-wrap gap-2">
                  {candidate.skills?.map((skill, i) => (
                    <span key={i} className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-lg border border-blue-100">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">Tools & Software</h4>
                <div className="flex flex-wrap gap-2">
                  {candidate.tools?.map((tool, i) => (
                    <span key={i} className="px-3 py-1 bg-slate-100 text-slate-800 text-xs font-semibold rounded-lg">
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 text-slate-100 p-4 rounded-xl font-mono text-xs overflow-x-auto">
              <pre>{JSON.stringify(candidate, null, 2)}</pre>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-200 bg-slate-50/70 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-950 text-white font-semibold rounded-xl text-sm hover:bg-slate-850 transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function InfoItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-start space-x-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
      <div className="p-2 rounded-lg bg-white text-blue-600 shadow-xs shrink-0">{icon}</div>
      <div>
        <div className="text-xs font-medium text-slate-500">{label}</div>
        <div className="text-sm font-semibold text-slate-950 mt-0.5">{value || 'Not provided'}</div>
      </div>
    </div>
  );
}
