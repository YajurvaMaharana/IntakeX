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
  FileSpreadsheet,
  ArrowUpDown,
  SlidersHorizontal,
  MessageSquare,
  MessageCircle,
  AlertTriangle,
  BarChart3,
  Target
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
  status?: string;
  notes?: string;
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
    summary: "Senior Full Stack Engineer with 6.5+ years of experience designing and scaling microservices and web applications.",
    confidence: 96,
    missing_fields: [],
    parsed_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    original_filename: "priya_sharma_resume.pdf",
    status: "Shortlisted",
    notes: "Strong technical background. Excellent culture fit for core engineering squad."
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
    summary: "Detail-oriented Senior Financial Analyst with 5 years in corporate finance, budgeting, and statutory compliance.",
    confidence: 78,
    missing_fields: ["linkedin", "notice_period"],
    parsed_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    original_filename: "amit_verma_cv.docx",
    status: "New",
    notes: "Awaiting notice period confirmation."
  },
  {
    id: "cand-3",
    full_name: "Neha Gupta",
    email: "neha.gupta@example.com",
    phone: "+919988776655",
    linkedin: "https://linkedin.com/in/neha-gupta",
    city: "Gurugram",
    state: "Haryana",
    country: "India",
    department: "Marketing",
    job_title: "Growth Marketing Manager",
    seniority: "Manager",
    total_experience_years: 7.0,
    current_employer: "Zomato",
    skills: ["Digital Marketing", "SEO", "SEM", "Performance Marketing", "Google Analytics", "Content Strategy"],
    tools: ["Google Ads", "Meta Ads Manager", "HubSpot", "Looker Studio"],
    certifications: ["Google Analytics Certified"],
    highest_education: "MBA in Marketing",
    university: "MDI Gurgaon",
    languages: ["English", "Hindi"],
    notice_period: "45 Days",
    expected_salary: "₹32,00,000",
    summary: "Growth Marketing Manager with 7 years scaling user acquisition and retention for high-growth tech brands.",
    confidence: 94,
    missing_fields: [],
    parsed_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    original_filename: "neha_gupta_resume.pdf",
    status: "Shortlisted",
    notes: "Top-tier candidate."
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
  const [activeTab, setActiveTab] = useState<'dashboard' | 'add' | 'bulk' | 'all' | 'match'>('dashboard');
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

  const [initialFilters, setInitialFilters] = useState<{
    dept?: string;
    city?: string;
    seniority?: string;
    status?: string;
    newThisWeek?: boolean;
  }>({});

  useEffect(() => {
    localStorage.setItem('talentvault_candidates', JSON.stringify(candidates));
  }, [candidates]);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);

  const [pendingCandidate, setPendingCandidate] = useState<Candidate | null>(null);
  const [duplicateMatch, setDuplicateMatch] = useState<Candidate | null>(null);

  const handleAttemptAddCandidate = (newCandidate: Candidate) => {
    const duplicate = candidates.find(c => {
      const emailMatch = newCandidate.email && c.email && c.email.toLowerCase() === newCandidate.email.toLowerCase();
      const phoneMatch = newCandidate.phone && c.phone && c.phone.replace(/[^0-9]/g, '') === newCandidate.phone.replace(/[^0-9]/g, '');
      return emailMatch || phoneMatch;
    });

    if (duplicate) {
      setPendingCandidate(newCandidate);
      setDuplicateMatch(duplicate);
    } else {
      setCandidates(prev => [{ ...newCandidate, status: newCandidate.status || 'New', notes: newCandidate.notes || '' }, ...prev]);
      showToast(`Successfully saved ${newCandidate.full_name || 'Candidate'} to vault!`);
      setActiveTab('all');
    }
  };

  const handleMergeDuplicate = () => {
    if (!pendingCandidate || !duplicateMatch) return;
    setCandidates(prev => prev.map(c => {
      if (c.id === duplicateMatch.id) {
        return {
          ...c,
          ...pendingCandidate,
          id: c.id,
          notes: c.notes || pendingCandidate.notes
        };
      }
      return c;
    }));
    showToast(`Merged duplicate profile for ${pendingCandidate.full_name}!`);
    setPendingCandidate(null);
    setDuplicateMatch(null);
    setActiveTab('all');
  };

  const handleSkipDuplicate = () => {
    showToast(`Skipped duplicate candidate.`);
    setPendingCandidate(null);
    setDuplicateMatch(null);
  };

  const handleUpdateCandidate = (updated: Candidate) => {
    setCandidates(prev => prev.map(c => c.id === updated.id ? updated : c));
    setSelectedCandidate(updated);
    showToast(`Updated profile for ${updated.full_name || 'Candidate'}`);
  };

  const handleNavigateWithFilter = (filter: { dept?: string; city?: string; seniority?: string; status?: string; newThisWeek?: boolean }) => {
    setInitialFilters(filter);
    setActiveTab('all');
  };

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
              onClick={() => { setInitialFilters({}); setActiveTab('dashboard'); }}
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
              active={activeTab === 'match'}
              onClick={() => setActiveTab('match')}
              icon={<Target className="w-5 h-5" />}
              label="Match Job"
            />
            <SidebarButton
              active={activeTab === 'all'}
              onClick={() => { setInitialFilters({}); setActiveTab('all'); }}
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
              {activeTab === 'match' && 'AI Job Description Matching'}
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
              onNavigateFilter={handleNavigateWithFilter}
              onViewCandidate={(c) => setSelectedCandidate(c)} 
            />
          )}
          {activeTab === 'add' && (
            <AddCandidateView 
              onCandidateAdded={handleAttemptAddCandidate} 
            />
          )}
          {activeTab === 'bulk' && (
            <BulkUploadView 
              onCandidatesAdded={(newCands) => {
                const formatted = newCands.map(c => ({ ...c, status: 'New', notes: '' }));
                setCandidates(prev => [...formatted, ...prev]);
                showToast(`Successfully bulk imported ${newCands.length} candidates!`);
                setActiveTab('all');
              }} 
            />
          )}
          {activeTab === 'match' && (
            <MatchJobView 
              candidates={candidates} 
              onViewCandidate={(c) => setSelectedCandidate(c)} 
            />
          )}
          {activeTab === 'all' && (
            <AllCandidatesView 
              candidates={candidates} 
              initialFilters={initialFilters}
              onDelete={(id) => {
                setCandidates(prev => prev.filter(c => c.id !== id));
                showToast('Candidate deleted from vault.');
              }}
              onView={(c) => setSelectedCandidate(c)}
            />
          )}
        </div>
      </main>

      {pendingCandidate && duplicateMatch && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-scale-up border border-slate-200">
            <div className="flex items-center space-x-3 text-amber-600">
              <AlertTriangle className="w-7 h-7" />
              <h3 className="text-lg font-bold text-slate-950">Duplicate Candidate Detected</h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              A candidate with the same email (<span className="font-semibold text-slate-800">{pendingCandidate.email}</span>) or phone already exists in TalentVault as <span className="font-bold text-slate-900">{duplicateMatch.full_name}</span>.
            </p>
            <div className="flex space-x-3 pt-2">
              <button
                onClick={handleSkipDuplicate}
                className="flex-1 px-4 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl text-sm hover:bg-slate-200 transition-all"
              >
                Skip
              </button>
              <button
                onClick={handleMergeDuplicate}
                className="flex-1 px-4 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-sm hover:bg-blue-700 transition-all shadow-md"
              >
                Merge Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedCandidate && (
        <CandidateProfileModal 
          candidate={selectedCandidate} 
          onUpdate={handleUpdateCandidate}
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
// MATCH JOB VIEW
// ----------------------------------------------------------------------
function MatchJobView({ 
  candidates, 
  onViewCandidate 
}: { 
  candidates: Candidate[]; 
  onViewCandidate: (c: Candidate) => void; 
}) {
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [matchedResults, setMatchedResults] = useState<{ candidate_id: string; score: number; reason: string }[] | null>(null);

  const sampleJD = `We are looking for a Senior Full Stack Engineer with 5+ years of experience building scalable web applications. 
Required Skills: React, TypeScript, Node.js, PostgreSQL, AWS, Docker.
Location: Bengaluru or Remote. Responsibilities include building core architecture, mentoring junior engineers, and leading delivery sprints.`;

  const handleMatch = async () => {
    if (!jobDescription.trim()) {
      setError('Please paste a job description first.');
      return;
    }
    if (candidates.length === 0) {
      setError('No candidates in vault to match against.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/match-job', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobDescription, candidates })
      });

      if (!res.ok) {
        throw new Error('Failed to compute job match from server.');
      }

      const data = await res.json();
      setMatchedResults(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error occurred during AI job matching.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
      <div className="bg-white rounded-2xl p-6 md:p-8 border border-slate-200 shadow-xs space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-slate-950">AI Job Description Matcher</h3>
            <p className="text-sm text-slate-600 mt-0.5">
              Paste a job description below. Gemini AI will score every candidate in your vault from 0 to 100 and output the top 10 matches with a one-line reason.
            </p>
          </div>
          <button
            onClick={() => setJobDescription(sampleJD)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-all"
          >
            Load Sample JD
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-3 text-sm">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <textarea
          rows={6}
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste job description requirements, technical stack, experience, and responsibilities..."
          className="w-full rounded-xl border border-slate-200 p-4 text-sm text-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
        />

        <div className="flex justify-end">
          <button
            onClick={handleMatch}
            disabled={loading}
            className="px-6 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 hover:bg-blue-700 transition-all flex items-center space-x-2 disabled:opacity-50"
          >
            {loading ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>Scoring Candidates with Gemini AI...</span>
              </>
            ) : (
              <>
                <Target className="w-5 h-5" />
                <span>Score & Rank Top 10 Candidates</span>
              </>
            )}
          </button>
        </div>
      </div>

      {matchedResults && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h4 className="text-lg font-bold text-slate-950">Top Matched Candidates ({matchedResults.length})</h4>
            <span className="text-xs text-slate-500 font-medium">Ranked by Gemini AI</span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="divide-y divide-slate-100">
              {matchedResults.map((match, idx) => {
                const candidate = candidates.find(c => c.id === match.candidate_id);
                if (!candidate) return null;

                return (
                  <div key={candidate.id} className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:bg-slate-50/80 transition-all">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 font-extrabold flex items-center justify-center text-base shrink-0 shadow-xs">
                        #{idx + 1}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center space-x-3">
                          <h5 className="font-bold text-slate-950 text-base">{candidate.full_name}</h5>
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                            {candidate.job_title || 'General'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 italic">
                          <span className="font-semibold text-slate-700">Match Reason:</span> "{match.reason}"
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-6 w-full md:w-auto justify-between md:justify-end">
                      <div className="text-right">
                        <div className="text-xl font-extrabold text-blue-600">{match.score}%</div>
                        <div className="text-[10px] text-slate-400 font-semibold uppercase">Match Score</div>
                      </div>
                      <button
                        onClick={() => onViewCandidate(candidate)}
                        className="px-4 py-2 bg-slate-900 text-white font-semibold rounded-xl text-xs shadow-sm hover:bg-slate-800 transition-all flex items-center space-x-1"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" /> View Profile
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// DASHBOARD VIEW
// ----------------------------------------------------------------------
function DashboardView({ 
  candidates, 
  onNavigateFilter,
  onViewCandidate 
}: { 
  candidates: Candidate[]; 
  onNavigateFilter: (filter: { dept?: string; city?: string; seniority?: string; status?: string; newThisWeek?: boolean }) => void;
  onViewCandidate: (c: Candidate) => void;
}) {
  const totalCount = candidates.length;
  const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const newThisWeekCount = candidates.filter(c => new Date(c.parsed_at).getTime() >= oneWeekAgo).length;

  const deptCounts: Record<string, number> = {};
  const cityCounts: Record<string, number> = {};
  const seniorityCounts: Record<string, number> = {};
  const statusCounts: Record<string, number> = {};

  candidates.forEach(c => {
    const dept = c.department || 'Other';
    deptCounts[dept] = (deptCounts[dept] || 0) + 1;

    const city = c.city || 'India';
    cityCounts[city] = (cityCounts[city] || 0) + 1;

    const sen = c.seniority || 'Mid';
    seniorityCounts[sen] = (seniorityCounts[sen] || 0) + 1;

    const st = c.status || 'New';
    statusCounts[st] = (statusCounts[st] || 0) + 1;
  });

  return (
    <div className="space-y-8 animate-fade-in max-w-7xl mx-auto">
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-8 text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="relative z-10 space-y-3 max-w-2xl">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-white/25 text-white backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Indian Recruitment Assistant
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight">TalentVault Executive Dashboard</h2>
          <p className="text-blue-100 text-base leading-relaxed">
            Click any metric card or chart breakdown below to instantly filter and review candidates across your pipeline.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div onClick={() => onNavigateFilter({})} className="cursor-pointer">
          <MetricCard title="Total Candidates" value={totalCount} icon={<Users className="w-6 h-6 text-blue-600" />} change="All active records" />
        </div>
        <div onClick={() => onNavigateFilter({ newThisWeek: true })} className="cursor-pointer">
          <MetricCard title="New This Week" value={newThisWeekCount} icon={<TrendingUp className="w-6 h-6 text-emerald-600" />} change="Added past 7 days" />
        </div>
        <div onClick={() => onNavigateFilter({ status: 'Shortlisted' })} className="cursor-pointer">
          <MetricCard title="Shortlisted" value={statusCounts['Shortlisted'] || 0} icon={<CheckCircle2 className="w-6 h-6 text-purple-600" />} change="Ready for interview" />
        </div>
        <div onClick={() => onNavigateFilter({ status: 'Placed' })} className="cursor-pointer">
          <MetricCard title="Placed Candidates" value={statusCounts['Placed'] || 0} icon={<Award className="w-6 h-6 text-amber-600" />} change="Successfully hired" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg text-slate-950 flex items-center">
              <BarChart3 className="w-5 h-5 mr-2 text-blue-600" /> Candidates by Department
            </h3>
            <span className="text-xs text-slate-500 font-medium">Click to filter</span>
          </div>
          <div className="space-y-4">
            {Object.entries(deptCounts).map(([dept, count]) => {
              const percentage = Math.round((count / totalCount) * 100);
              return (
                <div 
                  key={dept} 
                  onClick={() => onNavigateFilter({ dept })}
                  className="space-y-1.5 cursor-pointer group p-2 rounded-xl hover:bg-blue-50/50 transition-all"
                >
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold text-slate-800 group-hover:text-blue-600 transition-colors">{dept}</span>
                    <span className="font-bold text-slate-950">{count} ({percentage}%)</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-600 rounded-full group-hover:bg-blue-700 transition-colors" style={{ width: `${percentage}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg text-slate-950 flex items-center">
              <MapPin className="w-5 h-5 mr-2 text-indigo-600" /> Candidates by City
            </h3>
            <span className="text-xs text-slate-500 font-medium">Click to filter</span>
          </div>
          <div className="space-y-4">
            {Object.entries(cityCounts).map(([city, count]) => {
              const percentage = Math.round((count / totalCount) * 100);
              return (
                <div 
                  key={city} 
                  onClick={() => onNavigateFilter({ city })}
                  className="space-y-1.5 cursor-pointer group p-2 rounded-xl hover:bg-indigo-50/50 transition-all"
                >
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors">{city}</span>
                    <span className="font-bold text-slate-950">{count} ({percentage}%)</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-600 rounded-full group-hover:bg-indigo-700 transition-colors" style={{ width: `${percentage}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg text-slate-950 flex items-center">
              <Briefcase className="w-5 h-5 mr-2 text-sky-600" /> Candidates by Seniority
            </h3>
            <span className="text-xs text-slate-500 font-medium">Click to filter</span>
          </div>
          <div className="space-y-4">
            {Object.entries(seniorityCounts).map(([seniority, count]) => {
              const percentage = Math.round((count / totalCount) * 100);
              return (
                <div 
                  key={seniority} 
                  onClick={() => onNavigateFilter({ seniority })}
                  className="space-y-1.5 cursor-pointer group p-2 rounded-xl hover:bg-sky-50/50 transition-all"
                >
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold text-slate-800 group-hover:text-sky-600 transition-colors">{seniority}</span>
                    <span className="font-bold text-slate-950">{count} ({percentage}%)</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-sky-500 rounded-full group-hover:bg-sky-600 transition-colors" style={{ width: `${percentage}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg text-slate-950 flex items-center">
              <ShieldCheck className="w-5 h-5 mr-2 text-emerald-600" /> Candidates by Status
            </h3>
            <span className="text-xs text-slate-500 font-medium">Click to filter</span>
          </div>
          <div className="space-y-4">
            {Object.entries(statusCounts).map(([status, count]) => {
              const percentage = Math.round((count / totalCount) * 100);
              return (
                <div 
                  key={status} 
                  onClick={() => onNavigateFilter({ status })}
                  className="space-y-1.5 cursor-pointer group p-2 rounded-xl hover:bg-emerald-50/50 transition-all"
                >
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold text-slate-800 group-hover:text-emerald-600 transition-colors">{status}</span>
                    <span className="font-bold text-slate-950">{count} ({percentage}%)</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full group-hover:bg-emerald-600 transition-colors" style={{ width: `${percentage}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, icon, change }: { title: string; value: string | number; icon: React.ReactNode; change: string }) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-400 hover:shadow-md transition-all">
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
// ADD CANDIDATE VIEW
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
        original_filename: resumeFile?.name || 'manual_entry.txt',
        status: 'New',
        notes: ''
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
// BULK UPLOAD VIEW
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
          original_filename: file.name,
          status: 'New',
          notes: ''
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
// ALL CANDIDATES VIEW WITH EXPORT CSV BUTTON
// ----------------------------------------------------------------------
function AllCandidatesView({ 
  candidates, 
  initialFilters,
  onDelete, 
  onView 
}: { 
  candidates: Candidate[]; 
  initialFilters: { dept?: string; city?: string; seniority?: string; status?: string; newThisWeek?: boolean };
  onDelete: (id: string) => void; 
  onView: (c: Candidate) => void; 
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState(initialFilters.city || 'ALL');
  const [deptFilter, setDeptFilter] = useState(initialFilters.dept || 'ALL');
  const [seniorityFilter, setSeniorityFilter] = useState(initialFilters.seniority || 'ALL');
  const [statusFilter, setStatusFilter] = useState(initialFilters.status || 'ALL');
  const [minExp, setMinExp] = useState(0);
  const [maxExp, setMaxExp] = useState(25);
  const [selectedSkill, setSelectedSkill] = useState('ALL');

  const [sortField, setSortField] = useState<keyof Candidate>('full_name');
  const [sortAsc, setSortAsc] = useState(true);

  const allLocations = Array.from(new Set(candidates.map(c => c.city).filter(Boolean))) as string[];
  const allDepts = Array.from(new Set(candidates.map(c => c.department).filter(Boolean))) as string[];
  const allSeniorities = Array.from(new Set(candidates.map(c => c.seniority).filter(Boolean))) as string[];
  const allStatuses = ["New", "Shortlisted", "Contacted", "Placed", "Rejected"];
  const allSkills = Array.from(new Set(candidates.flatMap(c => c.skills || []))) as string[];

  const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  const filtered = candidates.filter(c => {
    const q = searchQuery.toLowerCase();
    const nameMatch = c.full_name?.toLowerCase().includes(q) || false;
    const titleMatch = c.job_title?.toLowerCase().includes(q) || false;
    const skillMatch = c.skills?.some(s => s.toLowerCase().includes(q)) || false;
    const matchesSearch = !q || nameMatch || titleMatch || skillMatch;

    const matchesLocation = locationFilter === 'ALL' || c.city === locationFilter;
    const matchesDept = deptFilter === 'ALL' || c.department === deptFilter;
    const matchesSen = seniorityFilter === 'ALL' || c.seniority === seniorityFilter;
    const matchesStatus = statusFilter === 'ALL' || (c.status || 'New') === statusFilter;

    const matchesNewWeek = !initialFilters.newThisWeek || new Date(c.parsed_at).getTime() >= oneWeekAgo;

    const exp = c.total_experience_years ?? 0;
    const matchesExp = exp >= minExp && exp <= maxExp;

    const matchesSkillFilter = selectedSkill === 'ALL' || (c.skills && c.skills.includes(selectedSkill));

    return matchesSearch && matchesLocation && matchesDept && matchesSen && matchesStatus && matchesNewWeek && matchesExp && matchesSkillFilter;
  });

  const sorted = [...filtered].sort((a, b) => {
    let aVal: any = a[sortField];
    let bVal: any = b[sortField];

    if (aVal === null || aVal === undefined) aVal = '';
    if (bVal === null || bVal === undefined) bVal = '';

    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return sortAsc ? aVal - bVal : bVal - aVal;
    }

    const comp = String(aVal).localeCompare(String(bVal));
    return sortAsc ? comp : -comp;
  });

  const handleSort = (field: keyof Candidate) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      "Full Name", "Email", "Phone", "City", "State", "Country", 
      "Department", "Job Title", "Seniority", "Total Experience (Years)", 
      "Current Employer", "Skills", "Tools", "Education", "University", 
      "Expected Salary", "Notice Period", "Status", "Confidence %", "Date Added"
    ];

    const rows = sorted.map(c => [
      `"${c.full_name || ''}"`,
      `"${c.email || ''}"`,
      `"${c.phone || ''}"`,
      `"${c.city || ''}"`,
      `"${c.state || ''}"`,
      `"${c.country || ''}"`,
      `"${c.department || ''}"`,
      `"${c.job_title || ''}"`,
      `"${c.seniority || ''}"`,
      c.total_experience_years ?? '',
      `"${c.current_employer || ''}"`,
      `"${(c.skills || []).join(', ')}"`,
      `"${(c.tools || []).join(', ')}"`,
      `"${c.highest_education || ''}"`,
      `"${c.university || ''}"`,
      `"${c.expected_salary || ''}"`,
      `"${c.notice_period || ''}"`,
      `"${c.status || 'New'}"`,
      c.confidence,
      `"${c.parsed_at ? new Date(c.parsed_at).toLocaleDateString() : ''}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `talentvault_candidates_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      {(initialFilters.dept || initialFilters.city || initialFilters.seniority || initialFilters.status || initialFilters.newThisWeek) && (
        <div className="bg-blue-50 border border-blue-200 px-5 py-3 rounded-xl flex items-center justify-between text-xs font-semibold text-blue-900">
          <span>Showing filtered results from Dashboard selection.</span>
          <button 
            onClick={() => {
              setLocationFilter('ALL');
              setDeptFilter('ALL');
              setSeniorityFilter('ALL');
              setStatusFilter('ALL');
            }}
            className="text-blue-600 hover:underline"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Toolbar with Export Button */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, skills, job title..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex flex-wrap gap-3 w-full md:w-auto items-center">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Departments</option>
              {allDepts.map(d => <option key={d} value={d}>{d}</option>)}
            </select>

            <select
              value={seniorityFilter}
              onChange={(e) => setSeniorityFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Seniority</option>
              {allSeniorities.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Cities</option>
              {allLocations.map(l => <option key={l} value={l}>{l}</option>)}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Statuses</option>
              {allStatuses.map(st => <option key={st} value={st}>{st}</option>)}
            </select>

            {/* Export CSV Button */}
            <button
              onClick={handleExportCSV}
              className="px-4 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-sm shadow-md hover:bg-blue-700 transition-all flex items-center space-x-2"
              title="Export filtered candidates to CSV/Excel"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-col md:flex-row gap-6 items-center justify-between text-sm">
          <div className="flex items-center space-x-4 w-full md:w-auto">
            <span className="font-semibold text-slate-700 flex items-center">
              <SlidersHorizontal className="w-4 h-4 mr-1.5 text-blue-600" /> Experience Range: {minExp} - {maxExp} yrs
            </span>
            <input
              type="range"
              min={0}
              max={25}
              value={maxExp}
              onChange={(e) => setMaxExp(parseInt(e.target.value))}
              className="w-36 accent-blue-600 cursor-pointer"
            />
          </div>

          <div className="flex items-center space-x-3 w-full md:w-auto">
            <span className="font-semibold text-slate-700">Filter Skill:</span>
            <select
              value={selectedSkill}
              onChange={(e) => setSelectedSkill(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Skills</option>
              {allSkills.map(sk => <option key={sk} value={sk}>{sk}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-4 px-6 cursor-pointer hover:bg-slate-100 transition-all" onClick={() => handleSort('full_name')}>
                  <div className="flex items-center space-x-1.5">
                    <span>Candidate</span>
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </th>
                <th className="py-4 px-6 cursor-pointer hover:bg-slate-100 transition-all" onClick={() => handleSort('department')}>
                  <div className="flex items-center space-x-1.5">
                    <span>Department</span>
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </th>
                <th className="py-4 px-6 cursor-pointer hover:bg-slate-100 transition-all" onClick={() => handleSort('job_title')}>
                  <div className="flex items-center space-x-1.5">
                    <span>Job Title</span>
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </th>
                <th className="py-4 px-6 cursor-pointer hover:bg-slate-100 transition-all" onClick={() => handleSort('city')}>
                  <div className="flex items-center space-x-1.5">
                    <span>City</span>
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </th>
                <th className="py-4 px-6 cursor-pointer hover:bg-slate-100 transition-all" onClick={() => handleSort('total_experience_years')}>
                  <div className="flex items-center space-x-1.5">
                    <span>Experience</span>
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </th>
                <th className="py-4 px-6 cursor-pointer hover:bg-slate-100 transition-all" onClick={() => handleSort('status')}>
                  <div className="flex items-center space-x-1.5">
                    <span>Status</span>
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-600">
                    No candidates found matching your filters.
                  </td>
                </tr>
              ) : (
                sorted.map(c => {
                  const hasIssues = (c.missing_fields && c.missing_fields.length > 0) || c.confidence < 85;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-all cursor-pointer" onClick={() => onView(c)}>
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0 relative">
                            {c.full_name ? c.full_name.charAt(0).toUpperCase() : 'U'}
                            {hasIssues && (
                              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-white" title="Low confidence or missing fields"></span>
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-slate-950 hover:text-blue-600 transition-colors flex items-center space-x-2">
                              <span>{c.full_name || 'Unnamed'}</span>
                              {hasIssues && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                                  Review Needed
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-600">{c.email || 'No email'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                          {c.department || 'Other'}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-semibold text-slate-900">
                        {c.job_title || 'N/A'}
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
                      <td className="py-4 px-6" onClick={(e) => e.stopPropagation()}>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                          (c.status || 'New') === 'Shortlisted' ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                          (c.status || 'New') === 'Placed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          (c.status || 'New') === 'Contacted' ? 'bg-sky-50 text-sky-700 border border-sky-200' :
                          (c.status || 'New') === 'Rejected' ? 'bg-red-50 text-red-700 border border-red-200' :
                          'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}>
                          {c.status || 'New'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// CANDIDATE PROFILE MODAL
// ----------------------------------------------------------------------
function CandidateProfileModal({ 
  candidate, 
  onUpdate, 
  onClose 
}: { 
  candidate: Candidate; 
  onUpdate: (c: Candidate) => void; 
  onClose: () => void; 
}) {
  const [activeTab, setActiveTab] = useState<'profile' | 'resume' | 'json'>('profile');
  const [status, setStatus] = useState(candidate.status || 'New');
  const [notes, setNotes] = useState(candidate.notes || '');

  const hasIssues = (candidate.missing_fields && candidate.missing_fields.length > 0) || candidate.confidence < 85;

  const handleStatusChange = (newStatus: string) => {
    setStatus(newStatus);
    onUpdate({ ...candidate, status: newStatus, notes });
  };

  const handleNotesChange = (newNotes: string) => {
    setNotes(newNotes);
    onUpdate({ ...candidate, status, notes: newNotes });
  };

  const cleanPhone = candidate.phone ? candidate.phone.replace(/[^0-9+]/g, '') : '';
  const whatsappUrl = cleanPhone ? `https://wa.me/${cleanPhone.replace('+', '')}` : '#';
  const callUrl = cleanPhone ? `tel:${cleanPhone}` : '#';
  const emailUrl = candidate.email ? `mailto:${candidate.email}` : '#';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-2xl animate-scale-up">
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between bg-slate-50/70 gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white font-bold flex items-center justify-center text-2xl shadow-md">
              {candidate.full_name ? candidate.full_name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h3 className="text-2xl font-extrabold text-slate-950">{candidate.full_name || 'Unnamed Candidate'}</h3>
                {hasIssues && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200 flex items-center">
                    <AlertTriangle className="w-3.5 h-3.5 mr-1 text-red-500" /> Review Needed
                  </span>
                )}
              </div>
              <p className="text-sm text-blue-600 font-semibold">{candidate.job_title || 'Role not specified'} • {candidate.current_employer || 'Independent'}</p>
            </div>
          </div>

          <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-slate-500 uppercase">Status:</span>
              <select
                value={status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="New">New</option>
                <option value="Shortlisted">Shortlisted</option>
                <option value="Contacted">Contacted</option>
                <option value="Placed">Placed</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-200 text-slate-800 font-bold flex items-center justify-center hover:bg-slate-300 transition-all"
            >
              ✕
            </button>
          </div>
        </div>

        {hasIssues && (
          <div className="bg-red-50 border-b border-red-200 px-6 py-2.5 text-xs text-red-700 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <span>
              <strong>Attention:</strong> This profile has low AI confidence ({candidate.confidence}%) {candidate.missing_fields?.length > 0 ? `and missing fields (${candidate.missing_fields.join(', ')})` : ''}. Please verify details.
            </span>
          </div>
        )}

        <div className="px-6 border-b border-slate-200 bg-white flex space-x-6">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-3.5 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'profile' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Candidate Profile & Extracted Data
          </button>
          <button
            onClick={() => setActiveTab('resume')}
            className={`py-3.5 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'resume' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Original Resume Viewer
          </button>
          <button
            onClick={() => setActiveTab('json')}
            className={`py-3.5 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'json' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            JSON Schema View
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50">
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <a
                    href={callUrl}
                    className="px-4 py-2.5 bg-blue-600 text-white font-semibold rounded-xl text-xs shadow-md hover:bg-blue-700 transition-all flex items-center space-x-2"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Call Candidate</span>
                  </a>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2.5 bg-emerald-600 text-white font-semibold rounded-xl text-xs shadow-md hover:bg-emerald-700 transition-all flex items-center space-x-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={emailUrl}
                    className="px-4 py-2.5 bg-slate-900 text-white font-semibold rounded-xl text-xs shadow-md hover:bg-slate-800 transition-all flex items-center space-x-2"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Send Email</span>
                  </a>
                </div>

                <div className="text-xs font-semibold text-slate-500 flex items-center">
                  <Sparkles className="w-4 h-4 text-emerald-600 mr-1.5" /> AI Confidence: {candidate.confidence}%
                </div>
              </div>

              {candidate.summary && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-5 space-y-2 shadow-xs">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center">
                    <Sparkles className="w-4 h-4 mr-1.5" /> AI Professional Summary
                  </h4>
                  <p className="text-sm text-slate-800 leading-relaxed font-medium">{candidate.summary}</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoCard icon={<Mail className="w-4 h-4" />} label="Email Address" value={candidate.email} />
                <InfoCard icon={<Phone className="w-4 h-4" />} label="Phone Number" value={candidate.phone} />
                <InfoCard icon={<MapPin className="w-4 h-4" />} label="Location" value={`${candidate.city || ''}, ${candidate.state || ''}, ${candidate.country || 'India'}`} />
                <InfoCard icon={<Building2 className="w-4 h-4" />} label="Current Employer" value={candidate.current_employer} />
                <InfoCard icon={<Briefcase className="w-4 h-4" />} label="Department & Seniority" value={`${candidate.department || 'Other'} • ${candidate.seniority || 'Mid'}`} />
                <InfoCard icon={<Clock className="w-4 h-4" />} label="Total Experience" value={candidate.total_experience_years !== null ? `${candidate.total_experience_years} Years` : null} />
                <InfoCard icon={<GraduationCap className="w-4 h-4" />} label="Education" value={`${candidate.highest_education || 'N/A'} (${candidate.university || 'N/A'})`} />
                <InfoCard icon={<DollarSign className="w-4 h-4" />} label="Expected Salary / Notice" value={`${candidate.expected_salary || 'Negotiable'} (${candidate.notice_period || 'Standard'})`} />
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Skills ({candidate.skills?.length || 0})</h4>
                <div className="flex flex-wrap gap-2">
                  {candidate.skills?.map((skill, i) => (
                    <span key={i} className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-lg border border-blue-100">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center">
                  <MessageSquare className="w-4 h-4 mr-1.5 text-blue-600" /> Recruiter Notes & Comments
                </h4>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => handleNotesChange(e.target.value)}
                  placeholder="Add private interview notes, compensation discussions, or feedback here..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          )}

          {activeTab === 'resume' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center space-x-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <span className="font-bold text-slate-900">{candidate.original_filename || 'candidate_resume.pdf'}</span>
                </div>
                <span className="text-xs text-slate-500">Parsed: {new Date(candidate.parsed_at).toLocaleDateString()}</span>
              </div>
              <div className="bg-slate-900 text-slate-100 p-5 rounded-xl font-mono text-xs overflow-x-auto leading-relaxed whitespace-pre-wrap">
                {candidate.summary ? `Resume Summary & Extracted Profile Data:\n\n${candidate.summary}\n\nExperience: ${candidate.total_experience_years} years\nCurrent Employer: ${candidate.current_employer}\nSkills: ${candidate.skills.join(', ')}\nTools: ${candidate.tools?.join(', ')}\nEducation: ${candidate.highest_education} (${candidate.university})` : 'Original resume text document.'}
              </div>
            </div>
          )}

          {activeTab === 'json' && (
            <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl font-mono text-xs overflow-x-auto shadow-inner">
              <pre>{JSON.stringify(candidate, null, 2)}</pre>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-200 bg-white flex justify-between items-center">
          <span className="text-xs text-slate-500">Candidate ID: {candidate.id}</span>
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-slate-950 text-white font-semibold rounded-xl text-sm hover:bg-slate-850 transition-all shadow-md"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function InfoCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-start space-x-3 p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
      <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 shadow-xs shrink-0">{icon}</div>
      <div>
        <div className="text-xs font-semibold text-slate-400">{label}</div>
        <div className="text-sm font-bold text-slate-900 mt-0.5">{value || 'Not provided'}</div>
      </div>
    </div>
  );
}
