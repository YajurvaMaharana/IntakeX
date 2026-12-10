import React, { useState, useEffect, useRef } from 'react';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { auth, googleProvider, db, storage, ref, uploadBytes, getDownloadURL, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut, onAuthStateChanged, updateProfile, sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink, OperationType, logFirestoreError, User } from './firebase';
import { collection, doc, setDoc, deleteDoc, onSnapshot, getDoc, getDocs } from 'firebase/firestore';
import PipelineView from './components/PipelineView';
import CandidateProfileModal, { getLocalDateString } from './components/CandidateProfileModal';
import WeeklyCandidatesChart from './components/WeeklyCandidatesChart';
import ShareWithClientModal from './components/ShareWithClientModal';
import type { CompanyBranding } from './utils/clientShareExport';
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
  ChevronDown,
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
  Target,
  Sun,
  Moon,
  Menu,
  X,
  Lock,
  LogOut,
  UserCheck,
  Play,
  Columns3,
  History,
  ArrowRight,
  PhoneCall,
  CalendarClock,
  Bell,
  Bookmark,
  Share2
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
  userId?: string;
  resume_url?: string;
  tags?: string[];
  stage_history?: StageHistoryItem[];
  activity_log?: ActivityLogItem[];
  follow_up?: FollowUpReminder | null;
  last_contacted_at?: string | null;
  availability?: CandidateAvailability | null;
}

export type CandidateAvailability = 'Immediately' | '15 days' | '30 days' | '60+ days';

export function getEffectiveAvailability(c: Pick<Candidate, 'availability' | 'notice_period'>): CandidateAvailability | null {
  if (c.availability) return c.availability;
  const raw = (c.notice_period || '').toString().toLowerCase().trim();
  if (!raw) return null;
  if (raw.includes('immed') || raw === '0' || raw === '0 days' || raw.includes('now')) return 'Immediately';
  if (raw.includes('15') || raw.includes('2 week')) return '15 days';
  if (raw.includes('30') || raw.includes('1 month') || raw.includes('one month')) return '30 days';
  if (raw.includes('60') || raw.includes('90') || raw.includes('2 month') || raw.includes('3 month')) return '60+ days';
  const numMatch = raw.match(/\d+/);
  if (numMatch) {
    const days = parseInt(numMatch[0], 10);
    if (days <= 3) return 'Immediately';
    if (days <= 15) return '15 days';
    if (days <= 30) return '30 days';
    return '60+ days';
  }
  return null;
}

export interface SavedFilter {
  id: string;
  name: string;
  searchQuery?: string;
  department?: string;
  seniority?: string;
  status?: string;
  tag?: string;
  availability?: string;
  city?: string;
  minExperience?: number | null;
  maxExperience?: number | null;
  keywords?: string[];
  createdBy?: string;
  createdAt: string;
}

export type ActivityType = 'note' | 'call' | 'whatsapp' | 'email' | 'status' | 'followup';

export interface ActivityLogItem {
  id: string;
  type: ActivityType;
  title: string;
  details?: string;
  date: string;
  user: string;
}

export interface FollowUpReminder {
  date: string;
  note: string;
  setBy: string;
  setAt: string;
}

export type PipelineStage =
  | 'Sourced'
  | 'Shortlisted'
  | 'Submitted to Client'
  | 'Interview'
  | 'Offered'
  | 'Placed'
  | 'Rejected';

export interface StageHistoryItem {
  openingId: string;
  openingTitle: string;
  clientName: string;
  fromStage: PipelineStage | null;
  toStage: PipelineStage;
  date: string;
  changedBy: string;
}

export interface PipelineEntry {
  id: string;
  openingId: string;
  candidateId: string;
  stage: PipelineStage;
  addedAt: string;
  updatedAt: string;
  updatedBy: string;
  matchScore?: number | null;
  matchReason?: string | null;
  notes?: string;
}

export interface Client {
  id: string;
  company_name: string;
  contact_person: string;
  phone: string;
  email: string;
  city: string;
  industry: string;
  userId?: string;
}

export interface JobOpening {
  id: string;
  clientId: string;
  title: string;
  department: string;
  city: string;
  salary_range: string;
  experience_required: string;
  vacancies: number;
  status: 'Open' | 'On hold' | 'Closed';
  userId?: string;
}

const VALID_AVAILABILITIES: CandidateAvailability[] = ['Immediately', '15 days', '30 days', '60+ days'];
const VALID_PIPELINE_STAGES: PipelineStage[] = [
  'Sourced',
  'Shortlisted',
  'Submitted to Client',
  'Interview',
  'Offered',
  'Placed',
  'Rejected'
];

function sanitizeSafeId(rawId: unknown, prefix: string): string {
  const base = typeof rawId === 'string' ? rawId.trim() : '';
  const cleaned = base.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function toOptionalSanitizedString(value: unknown, maxLen: number): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value.slice(0, maxLen);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).slice(0, maxLen);
  if (Array.isArray(value)) {
    const joined = value
      .filter((item) => item !== null && item !== undefined)
      .map((item) => (typeof item === 'string' ? item : typeof item === 'object' ? JSON.stringify(item) : String(item)))
      .join(', ')
      .trim();
    return joined ? joined.slice(0, maxLen) : null;
  }
  return null;
}

function toSanitizedStringList(value: unknown, maxItems: number): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== null && item !== undefined)
      .map((item) => (typeof item === 'string' ? item : typeof item === 'object' ? JSON.stringify(item) : String(item)))
      .slice(0, maxItems);
  }
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, maxItems);
  }
  return [];
}

function toSanitizedObjectList<T>(value: unknown, maxItems: number): T[] {
  if (Array.isArray(value)) {
    return value.filter((item) => item !== null && item !== undefined).slice(0, maxItems) as T[];
  }
  return [];
}

function sanitizeParsedAt(value: unknown): string {
  if (typeof value === 'string' && value.trim()) return value.trim().slice(0, 100);
  if (value && typeof value === 'object' && typeof (value as any).toDate === 'function') {
    try {
      return (value as any).toDate().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    try {
      return new Date(value).toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  return new Date().toISOString();
}

function sanitizeFollowUp(value: unknown): FollowUpReminder | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const raw = value as Record<string, any>;
  if (typeof raw.date !== 'string' || !raw.date.trim()) return null;
  const cleanDate = raw.date.trim().slice(0, 30);
  return {
    date: cleanDate,
    note: toOptionalSanitizedString(raw.note, 2000) ?? '',
    setBy: toOptionalSanitizedString(raw.setBy, 200) ?? '',
    setAt: toOptionalSanitizedString(raw.setAt, 100) ?? new Date().toISOString()
  };
}

function sanitizeCandidateForWrite(
  raw: Record<string, any>,
  fallbackId: string,
  fallbackUserId?: string
): Candidate {
  const safeId = sanitizeSafeId(raw.id || fallbackId, 'cand');
  const rawExp = raw.total_experience_years;
  let expYears: number | null = null;
  if (typeof rawExp === 'number' && Number.isFinite(rawExp)) {
    expYears = rawExp;
  } else if (typeof rawExp === 'string' && rawExp.trim()) {
    const parsed = parseFloat(rawExp);
    if (Number.isFinite(parsed)) expYears = parsed;
  }

  const rawConf = raw.confidence;
  let confidence = 0;
  if (typeof rawConf === 'number' && Number.isFinite(rawConf)) {
    confidence = Math.max(0, Math.min(100, rawConf));
  } else if (typeof rawConf === 'string' && rawConf.trim()) {
    const parsed = parseFloat(rawConf);
    if (Number.isFinite(parsed)) confidence = Math.max(0, Math.min(100, parsed));
  }

  const rawAvail = raw.availability;
  const availability: CandidateAvailability | null =
    typeof rawAvail === 'string' && VALID_AVAILABILITIES.includes(rawAvail as CandidateAvailability)
      ? (rawAvail as CandidateAvailability)
      : null;

  const rawResume = typeof raw.resume_url === 'string' ? raw.resume_url : null;
  // Keep resume_url safely within both the Firestore 1 MiB document limit and security rule cap
  const safeResumeUrl = rawResume && rawResume.length <= 980000 ? rawResume : undefined;

  const clean: Record<string, any> = {
    id: safeId,
    full_name: toOptionalSanitizedString(raw.full_name, 500),
    email: toOptionalSanitizedString(raw.email, 300),
    phone: toOptionalSanitizedString(raw.phone, 100),
    linkedin: toOptionalSanitizedString(raw.linkedin, 1000),
    city: toOptionalSanitizedString(raw.city, 200),
    state: toOptionalSanitizedString(raw.state, 200),
    country: toOptionalSanitizedString(raw.country, 200),
    department: toOptionalSanitizedString(raw.department, 200),
    job_title: toOptionalSanitizedString(raw.job_title, 500),
    seniority: toOptionalSanitizedString(raw.seniority, 200),
    total_experience_years: expYears,
    current_employer: toOptionalSanitizedString(raw.current_employer, 500),
    skills: toSanitizedStringList(raw.skills, 200),
    tools: toSanitizedStringList(raw.tools, 200),
    certifications: toSanitizedStringList(raw.certifications, 200),
    highest_education: toOptionalSanitizedString(raw.highest_education, 500),
    university: toOptionalSanitizedString(raw.university, 500),
    languages: toSanitizedStringList(raw.languages, 100),
    notice_period: toOptionalSanitizedString(raw.notice_period, 200),
    expected_salary: toOptionalSanitizedString(raw.expected_salary, 200),
    summary: toOptionalSanitizedString(raw.summary, 20000),
    confidence,
    missing_fields: toSanitizedStringList(raw.missing_fields, 200),
    parsed_at: sanitizeParsedAt(raw.parsed_at),
    status: toOptionalSanitizedString(raw.status, 100) || 'New',
    notes: toOptionalSanitizedString(raw.notes, 20000) ?? '',
    tags: toSanitizedStringList(raw.tags, 200),
    stage_history: toSanitizedObjectList<StageHistoryItem>(raw.stage_history, 500),
    activity_log: toSanitizedObjectList<ActivityLogItem>(raw.activity_log, 500),
    follow_up: sanitizeFollowUp(raw.follow_up),
    last_contacted_at: toOptionalSanitizedString(raw.last_contacted_at, 100),
    availability
  };

  const origFilename = toOptionalSanitizedString(raw.original_filename, 500);
  if (origFilename !== null) clean.original_filename = origFilename;
  if (safeResumeUrl !== undefined) clean.resume_url = safeResumeUrl;
  const resolvedUserId = toOptionalSanitizedString(raw.userId || fallbackUserId, 128);
  if (resolvedUserId !== null) clean.userId = resolvedUserId;

  return clean as Candidate;
}

const INITIAL_CANDIDATES: Candidate[] = [];

function InTakeXLogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="8" className="fill-blue-600" />
      <path d="M9 9L23 23M23 9L9 23" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
      <circle cx="16" cy="13" r="3" className="fill-white" />
      <path d="M11 22C11 19.7909 13.2386 18 16 18C18.7614 18 21 19.7909 21 22" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authInitializing, setAuthInitializing] = useState(true);

  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user: User | null) => {
      setFirebaseUser(user);
      setAuthInitializing(false);
    });
    return () => unsubscribe();
  }, []);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('intakex_dark') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('intakex_dark', String(darkMode));
  }, [darkMode]);

  const [activeTab, setActiveTab] = useState<'dashboard' | 'add' | 'bulk' | 'all' | 'match' | 'team' | 'clients' | 'openings' | 'pipeline'>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [openings, setOpenings] = useState<JobOpening[]>([]);
  const [pipelineEntries, setPipelineEntries] = useState<PipelineEntry[]>([]);
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>([]);
  const [companyBranding, setCompanyBranding] = useState<CompanyBranding>({
    company_name: 'InTakeX Staffing',
    tagline: 'Confidential Candidate Presentation',
    logo_data_url: null
  });
  const [hasCustomBranding, setHasCustomBranding] = useState(false);
  const [shareModalCandidates, setShareModalCandidates] = useState<Candidate[] | null>(null);
  const [selectedPipelineOpeningId, setSelectedPipelineOpeningId] = useState<string | null>(null);
  const [activeTeamId, setActiveTeamId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<'admin' | 'recruiter'>('recruiter');
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [invites, setInvites] = useState<any[]>([]);
  const [teamReady, setTeamReady] = useState(false);

  const clearAllTenantState = () => {
    setActiveTeamId(null);
    setTeamReady(false);
    setCandidates([]);
    setClients([]);
    setOpenings([]);
    setPipelineEntries([]);
    setSavedFilters([]);
    setCompanyBranding({
      company_name: 'InTakeX Staffing',
      tagline: 'Confidential Candidate Presentation',
      logo_data_url: null
    });
    setHasCustomBranding(false);
    setShareModalCandidates(null);
    setSelectedPipelineOpeningId(null);
    setUserRole('recruiter');
    setTeamMembers([]);
    setInvites([]);
    setSelectedCandidate(null);
    setPendingCandidate(null);
    setDuplicateMatch(null);
    setInitialFilters({});
    setActiveTab('dashboard');
    setMobileMenuOpen(false);
  };

  const handleSignOut = async () => {
    clearAllTenantState();
    try {
      localStorage.removeItem('intakex_candidates');
      localStorage.removeItem('emailForSignIn');
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith('intakex_team_migrated_')) {
          localStorage.removeItem(key);
        }
      });
      sessionStorage.clear();
    } catch {
      // Ignore storage errors
    }
    await signOut(auth);
  };

  useEffect(() => {
    if (isSignInWithEmailLink(auth, window.location.href)) {
      let email = window.localStorage.getItem('emailForSignIn');
      if (!email) {
        email = window.prompt('Please provide your email for confirmation');
      }
      if (email) {
        signInWithEmailLink(auth, email, window.location.href)
          .then(() => {
            window.localStorage.removeItem('emailForSignIn');
            showToast('Successfully signed in via email link!');
          })
          .catch((error) => {
            console.error('Error signing in with email link:', error);
            showToast(error.message || 'Failed to sign in with email link.');
          });
      }
    }
  }, []);

  useEffect(() => {
    clearAllTenantState();
    if (!firebaseUser) {
      return;
    }

    let cancelled = false;
    const userId = firebaseUser.uid;
    const userEmail = (firebaseUser.email || '').trim().toLowerCase();
    const displayName = (firebaseUser.displayName || userEmail.split('@')[0] || 'Staff Member').slice(0, 150);
    const isLegacyOwner = userEmail === 'valentinine14feb@gmail.com' && firebaseUser.emailVerified === true;

    const pickFields = (source: Record<string, any>, allowed: string[]) => {
      const out: Record<string, any> = {};
      allowed.forEach((k) => {
        if (source[k] !== undefined) out[k] = source[k];
      });
      return out;
    };

    const findPendingInvite = async (): Promise<{ teamId: string; inviteId: string; role: 'admin' | 'recruiter' } | null> => {
      if (!userEmail) return null;
      const params = new URLSearchParams(window.location.search);
      const urlTeam = params.get('team');
      const urlInvite = params.get('invite');

      if (urlTeam && urlInvite && urlTeam !== 'default-team') {
        try {
          const invSnap = await getDoc(doc(db, 'teams', urlTeam, 'invites', urlInvite));
          if (invSnap.exists()) {
            const d = invSnap.data();
            if (d.status === 'pending' && typeof d.email === 'string' && d.email.toLowerCase() === userEmail) {
              return {
                teamId: urlTeam,
                inviteId: urlInvite,
                role: d.role === 'admin' ? 'admin' : 'recruiter'
              };
            }
          }
        } catch {
          // Ignore invalid URL invite and fall back to pending_invites lookup
        }
      }

      try {
        const lookupSnap = await getDoc(doc(db, 'pending_invites', userEmail));
        if (lookupSnap.exists()) {
          const lookup = lookupSnap.data();
          if (
            typeof lookup.teamId === 'string' &&
            lookup.teamId !== 'default-team' &&
            typeof lookup.inviteId === 'string'
          ) {
            const invSnap = await getDoc(doc(db, 'teams', lookup.teamId, 'invites', lookup.inviteId));
            if (invSnap.exists()) {
              const d = invSnap.data();
              if (d.status === 'pending' && typeof d.email === 'string' && d.email.toLowerCase() === userEmail) {
                return {
                  teamId: lookup.teamId,
                  inviteId: lookup.inviteId,
                  role: d.role === 'admin' ? 'admin' : 'recruiter'
                };
              }
            }
          }
        }
      } catch {
        // No pending invite accessible for this email
      }

      return null;
    };

    const createFreshEmptyTeam = async (): Promise<{ teamId: string; role: 'admin' }> => {
      const now = new Date().toISOString();
      const baseId = `team-${userId}`;
      let newTeamId = baseId;
      let baseExists = false;
      try {
        const existingSnap = await getDoc(doc(db, 'teams', baseId));
        baseExists = existingSnap.exists();
      } catch {
        baseExists = true;
      }

      if (baseExists) {
        newTeamId = `team-${userId}-${Date.now()}`;
      }

      await setDoc(doc(db, 'teams', newTeamId), {
        id: newTeamId,
        ownerUid: userId,
        createdAt: now
      });

      await setDoc(doc(db, 'teams', newTeamId, 'members', userId), {
        uid: userId,
        email: userEmail,
        displayName,
        role: 'admin',
        createdAt: now
      });

      await setDoc(doc(db, 'users', userId), {
        teamId: newTeamId,
        role: 'admin'
      });

      return { teamId: newTeamId, role: 'admin' };
    };

    const migrateLegacyDefaultTeam = async (targetTeamId: string): Promise<number> => {
      let migratedCandidates = 0;

      // 1. Candidates (sanitize each record individually so one malformed legacy doc never blocks the rest)
      try {
        const snap = await getDocs(collection(db, 'teams', 'default-team', 'candidates'));
        for (const docSnap of snap.docs) {
          try {
            const raw = docSnap.data();
            const payload = sanitizeCandidateForWrite(raw, docSnap.id, userId);
            await setDoc(doc(db, 'teams', targetTeamId, 'candidates', payload.id), payload);
            await deleteDoc(doc(db, 'teams', 'default-team', 'candidates', docSnap.id));
            migratedCandidates += 1;
          } catch (docErr) {
            console.warn(`Skipping legacy candidate ${docSnap.id} during migration:`, docErr);
          }
        }
      } catch (e) {
        console.warn('Legacy candidates migration read skipped:', e);
      }

      // 2. Clients
      try {
        const snap = await getDocs(collection(db, 'teams', 'default-team', 'clients'));
        for (const docSnap of snap.docs) {
          try {
            const raw = docSnap.data();
            const safeId = sanitizeSafeId(raw.id || docSnap.id, 'client');
            const payload = pickFields(
              {
                id: safeId,
                company_name: toOptionalSanitizedString(raw.company_name, 200) || 'Client',
                contact_person: toOptionalSanitizedString(raw.contact_person, 200) ?? '',
                phone: toOptionalSanitizedString(raw.phone, 50) ?? '',
                email: toOptionalSanitizedString(raw.email, 200) ?? '',
                city: toOptionalSanitizedString(raw.city, 100) ?? '',
                industry: toOptionalSanitizedString(raw.industry, 100) ?? '',
                userId: toOptionalSanitizedString(raw.userId || userId, 128) || userId
              },
              ['id', 'company_name', 'contact_person', 'phone', 'email', 'city', 'industry', 'userId']
            );
            await setDoc(doc(db, 'teams', targetTeamId, 'clients', safeId), payload);
            await deleteDoc(doc(db, 'teams', 'default-team', 'clients', docSnap.id));
          } catch (docErr) {
            console.warn(`Skipping legacy client ${docSnap.id} during migration:`, docErr);
          }
        }
      } catch (e) {
        console.warn('Legacy clients migration read skipped:', e);
      }

      // 3. Openings
      try {
        const snap = await getDocs(collection(db, 'teams', 'default-team', 'openings'));
        for (const docSnap of snap.docs) {
          try {
            const raw = docSnap.data();
            const safeId = sanitizeSafeId(raw.id || docSnap.id, 'opening');
            const safeClientId = typeof raw.clientId === 'string' && raw.clientId.trim() ? sanitizeSafeId(raw.clientId, 'client') : null;
            const title = toOptionalSanitizedString(raw.title, 200);
            const validStatus = ['Open', 'On hold', 'Closed'].includes(raw.status) ? raw.status : 'Open';
            const parsedVac = typeof raw.vacancies === 'number' && Number.isFinite(raw.vacancies)
              ? Math.max(0, Math.min(10000, raw.vacancies))
              : 1;
            if (safeClientId && title) {
              const payload = pickFields(
                {
                  id: safeId,
                  clientId: safeClientId,
                  title,
                  department: toOptionalSanitizedString(raw.department, 100) ?? '',
                  city: toOptionalSanitizedString(raw.city, 100) ?? '',
                  salary_range: toOptionalSanitizedString(raw.salary_range, 100) ?? '',
                  experience_required: toOptionalSanitizedString(raw.experience_required, 100) ?? '',
                  vacancies: parsedVac,
                  status: validStatus,
                  userId: toOptionalSanitizedString(raw.userId || userId, 128) || userId
                },
                ['id', 'clientId', 'title', 'department', 'city', 'salary_range', 'experience_required', 'vacancies', 'status', 'userId']
              );
              await setDoc(doc(db, 'teams', targetTeamId, 'openings', safeId), payload);
            }
            await deleteDoc(doc(db, 'teams', 'default-team', 'openings', docSnap.id));
          } catch (docErr) {
            console.warn(`Skipping legacy opening ${docSnap.id} during migration:`, docErr);
          }
        }
      } catch (e) {
        console.warn('Legacy openings migration read skipped:', e);
      }

      // 4. Pipeline
      try {
        const snap = await getDocs(collection(db, 'teams', 'default-team', 'pipeline'));
        for (const docSnap of snap.docs) {
          try {
            const raw = docSnap.data();
            const safeId = sanitizeSafeId(raw.id || docSnap.id, 'pipe');
            const safeOpeningId = typeof raw.openingId === 'string' && raw.openingId.trim() ? sanitizeSafeId(raw.openingId, 'opening') : null;
            const safeCandId = typeof raw.candidateId === 'string' && raw.candidateId.trim() ? sanitizeSafeId(raw.candidateId, 'cand') : null;
            const stage: PipelineStage = VALID_PIPELINE_STAGES.includes(raw.stage) ? raw.stage : 'Sourced';
            if (safeOpeningId && safeCandId) {
              const score = typeof raw.matchScore === 'number' && Number.isFinite(raw.matchScore)
                ? Math.max(0, Math.min(100, raw.matchScore))
                : null;
              const payload = pickFields(
                {
                  id: safeId,
                  openingId: safeOpeningId,
                  candidateId: safeCandId,
                  stage,
                  addedAt: sanitizeParsedAt(raw.addedAt),
                  updatedAt: sanitizeParsedAt(raw.updatedAt),
                  updatedBy: toOptionalSanitizedString(raw.updatedBy, 200) ?? '',
                  matchScore: score,
                  matchReason: toOptionalSanitizedString(raw.matchReason, 1000),
                  notes: toOptionalSanitizedString(raw.notes, 2000) ?? ''
                },
                ['id', 'openingId', 'candidateId', 'stage', 'addedAt', 'updatedAt', 'updatedBy', 'matchScore', 'matchReason', 'notes']
              );
              await setDoc(doc(db, 'teams', targetTeamId, 'pipeline', safeId), payload);
            }
            await deleteDoc(doc(db, 'teams', 'default-team', 'pipeline', docSnap.id));
          } catch (docErr) {
            console.warn(`Skipping legacy pipeline entry ${docSnap.id} during migration:`, docErr);
          }
        }
      } catch (e) {
        console.warn('Legacy pipeline migration read skipped:', e);
      }

      // 5. Saved filters
      try {
        const snap = await getDocs(collection(db, 'teams', 'default-team', 'saved_filters'));
        for (const docSnap of snap.docs) {
          try {
            const raw = docSnap.data();
            const safeId = sanitizeSafeId(raw.id || docSnap.id, 'filter');
            const name = toOptionalSanitizedString(raw.name, 120);
            if (name) {
              const minExp = typeof raw.minExperience === 'number' && Number.isFinite(raw.minExperience)
                ? Math.max(0, Math.min(60, raw.minExperience))
                : null;
              const maxExp = typeof raw.maxExperience === 'number' && Number.isFinite(raw.maxExperience)
                ? Math.max(0, Math.min(60, raw.maxExperience))
                : null;
              const payload = pickFields(
                {
                  id: safeId,
                  name,
                  searchQuery: toOptionalSanitizedString(raw.searchQuery, 300) ?? '',
                  department: toOptionalSanitizedString(raw.department, 100) ?? 'all',
                  seniority: toOptionalSanitizedString(raw.seniority, 100) ?? 'all',
                  status: toOptionalSanitizedString(raw.status, 100) ?? 'all',
                  tag: toOptionalSanitizedString(raw.tag, 100) ?? 'all',
                  availability: toOptionalSanitizedString(raw.availability, 50) ?? 'all',
                  city: toOptionalSanitizedString(raw.city, 100) ?? '',
                  minExperience: minExp,
                  maxExperience: maxExp,
                  keywords: toSanitizedStringList(raw.keywords, 30),
                  createdBy: toOptionalSanitizedString(raw.createdBy, 200) ?? '',
                  createdAt: sanitizeParsedAt(raw.createdAt)
                },
                [
                  'id', 'name', 'searchQuery', 'department', 'seniority', 'status',
                  'tag', 'availability', 'city', 'minExperience', 'maxExperience',
                  'keywords', 'createdBy', 'createdAt'
                ]
              );
              await setDoc(doc(db, 'teams', targetTeamId, 'saved_filters', safeId), payload);
            }
            await deleteDoc(doc(db, 'teams', 'default-team', 'saved_filters', docSnap.id));
          } catch (docErr) {
            console.warn(`Skipping legacy saved filter ${docSnap.id} during migration:`, docErr);
          }
        }
      } catch (e) {
        console.warn('Legacy saved_filters migration read skipped:', e);
      }

      // 6. Branding settings
      try {
        const brandingSnap = await getDoc(doc(db, 'teams', 'default-team', 'settings', 'branding'));
        if (brandingSnap.exists()) {
          const raw = brandingSnap.data();
          const logoUrl = typeof raw.logo_data_url === 'string' && raw.logo_data_url.length <= 250000 ? raw.logo_data_url : null;
          const payload = pickFields(
            {
              company_name: toOptionalSanitizedString(raw.company_name, 200) || 'InTakeX Staffing',
              tagline: toOptionalSanitizedString(raw.tagline, 200) ?? '',
              logo_data_url: logoUrl,
              updatedAt: sanitizeParsedAt(raw.updatedAt),
              updatedBy: toOptionalSanitizedString(raw.updatedBy, 200) ?? ''
            },
            ['company_name', 'tagline', 'logo_data_url', 'updatedAt', 'updatedBy']
          );
          await setDoc(doc(db, 'teams', targetTeamId, 'settings', 'branding'), payload);
          await deleteDoc(doc(db, 'teams', 'default-team', 'settings', 'branding'));
        }
      } catch (e) {
        console.warn('Legacy branding migration skipped:', e);
      }

      // 7. Invites (keep pending invites pointed at new team; clean up legacy)
      try {
        const snap = await getDocs(collection(db, 'teams', 'default-team', 'invites'));
        for (const docSnap of snap.docs) {
          try {
            const raw = docSnap.data();
            const safeId = sanitizeSafeId(raw.id || docSnap.id, 'invite');
            if (raw.status === 'pending' && typeof raw.email === 'string' && raw.email.trim()) {
              const cleanEmail = raw.email.trim().toLowerCase().slice(0, 200);
              const invRole = raw.role === 'admin' ? 'admin' : 'recruiter';
              const createdAt = sanitizeParsedAt(raw.createdAt);
              const invitedBy = toOptionalSanitizedString(raw.invitedBy || userEmail, 200) || userEmail;
              await setDoc(doc(db, 'teams', targetTeamId, 'invites', safeId), {
                id: safeId,
                teamId: targetTeamId,
                email: cleanEmail,
                role: invRole,
                invitedBy,
                createdAt,
                status: 'pending'
              });
              await setDoc(doc(db, 'pending_invites', cleanEmail), {
                email: cleanEmail,
                teamId: targetTeamId,
                inviteId: safeId,
                role: invRole,
                invitedBy,
                createdAt
              });
            }
            await deleteDoc(doc(db, 'teams', 'default-team', 'invites', docSnap.id));
          } catch (docErr) {
            console.warn(`Skipping legacy invite ${docSnap.id} during migration:`, docErr);
          }
        }
      } catch (e) {
        console.warn('Legacy invites migration read skipped:', e);
      }

      // 8. Clear all legacy default-team memberships so no other account remains linked
      try {
        const snap = await getDocs(collection(db, 'teams', 'default-team', 'members'));
        for (const docSnap of snap.docs) {
          try {
            await deleteDoc(doc(db, 'teams', 'default-team', 'members', docSnap.id));
          } catch (docErr) {
            console.warn(`Skipping legacy member cleanup ${docSnap.id}:`, docErr);
          }
        }
      } catch (e) {
        console.warn('Legacy members cleanup skipped:', e);
      }

      return migratedCandidates;
    };

    (async () => {
      try {
        const userDocRef = doc(db, 'users', userId);
        const userSnap = await getDoc(userDocRef);

        let resolvedTeamId: string | null = null;
        let resolvedRole: 'admin' | 'recruiter' = 'admin';

        // 1. Returning user with a valid non-default teamId
        if (userSnap.exists()) {
          const userData = userSnap.data();
          const storedTeamId = typeof userData.teamId === 'string' ? userData.teamId : null;
          if (storedTeamId && storedTeamId !== 'default-team') {
            try {
              const memberSnap = await getDoc(doc(db, 'teams', storedTeamId, 'members', userId));
              if (memberSnap.exists()) {
                resolvedTeamId = storedTeamId;
                resolvedRole = memberSnap.data().role === 'admin' ? 'admin' : 'recruiter';

                // Ensure users/{uid} contains ONLY { teamId, role }
                const keys = Object.keys(userData);
                if (keys.length !== 2 || userData.role !== resolvedRole) {
                  await setDoc(userDocRef, { teamId: resolvedTeamId, role: resolvedRole });
                }

                // If legacy admin owner has any remaining legacy default-team docs, finish migrating them
                if (isLegacyOwner) {
                  const moved = await migrateLegacyDefaultTeam(resolvedTeamId);
                  if (moved > 0 && !cancelled) {
                    showToast(`Migrated ${moved} candidates into your private team.`);
                  }
                }
              }
            } catch {
              // User is no longer a member of storedTeamId; fall through to invite or new team
            }
          }
        }

        // 2. Legacy Admin account migrating from default-team to their own private team
        if (!resolvedTeamId && isLegacyOwner) {
          const ownerTeamId = `team-${userId}`;
          const now = new Date().toISOString();
          const teamRootSnap = await getDoc(doc(db, 'teams', ownerTeamId));
          if (!teamRootSnap.exists()) {
            await setDoc(doc(db, 'teams', ownerTeamId), {
              id: ownerTeamId,
              ownerUid: userId,
              createdAt: now
            });
          }
          const ownerMemberRef = doc(db, 'teams', ownerTeamId, 'members', userId);
          let memberExists = false;
          try {
            const memberSnap = await getDoc(ownerMemberRef);
            memberExists = memberSnap.exists();
          } catch {
            memberExists = false;
          }
          if (!memberExists) {
            await setDoc(ownerMemberRef, {
              uid: userId,
              email: userEmail,
              displayName,
              role: 'admin',
              createdAt: now
            });
          }
          await setDoc(userDocRef, {
            teamId: ownerTeamId,
            role: 'admin'
          });

          const moved = await migrateLegacyDefaultTeam(ownerTeamId);
          resolvedTeamId = ownerTeamId;
          resolvedRole = 'admin';
          if (moved > 0 && !cancelled) {
            showToast(`Migrated ${moved} existing candidates into your private team.`);
          }
        }

        // 3. New signup / first login (or detached legacy user): check pending invite ONLY; otherwise create brand new empty team
        if (!resolvedTeamId) {
          const pendingInvite = await findPendingInvite();
          if (pendingInvite) {
            const now = new Date().toISOString();
            await setDoc(doc(db, 'teams', pendingInvite.teamId, 'members', userId), {
              uid: userId,
              email: userEmail,
              displayName,
              role: pendingInvite.role,
              inviteId: pendingInvite.inviteId,
              createdAt: now
            });
            await setDoc(
              doc(db, 'teams', pendingInvite.teamId, 'invites', pendingInvite.inviteId),
              { status: 'accepted' },
              { merge: true }
            );
            await deleteDoc(doc(db, 'pending_invites', userEmail)).catch(() => {});
            await setDoc(userDocRef, {
              teamId: pendingInvite.teamId,
              role: pendingInvite.role
            });

            if (window.location.search.includes('invite=') || window.location.search.includes('team=')) {
              window.history.replaceState({}, '', window.location.pathname);
            }

            resolvedTeamId = pendingInvite.teamId;
            resolvedRole = pendingInvite.role;
          } else {
            const fresh = await createFreshEmptyTeam();
            resolvedTeamId = fresh.teamId;
            resolvedRole = fresh.role;
          }
        }

        if (!cancelled) {
          setActiveTeamId(resolvedTeamId);
          setUserRole(resolvedRole);
          setTeamReady(true);
        }
      } catch (err) {
        logFirestoreError(err, OperationType.WRITE, `users/${userId}`);
        if (!cancelled) {
          setTeamReady(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [firebaseUser]);

  useEffect(() => {
    if (!firebaseUser || !teamReady || !activeTeamId) return;

    const teamPath = `teams/${activeTeamId}`;
    const membersColRef = collection(db, 'teams', activeTeamId, 'members');
    const invitesColRef = collection(db, 'teams', activeTeamId, 'invites');
    const candidatesColRef = collection(db, 'teams', activeTeamId, 'candidates');
    const clientsColRef = collection(db, 'teams', activeTeamId, 'clients');
    const openingsColRef = collection(db, 'teams', activeTeamId, 'openings');
    const pipelineColRef = collection(db, 'teams', activeTeamId, 'pipeline');
    const savedFiltersColRef = collection(db, 'teams', activeTeamId, 'saved_filters');
    const brandingDocRef = doc(db, 'teams', activeTeamId, 'settings', 'branding');

    const unsubscribeMembers = onSnapshot(membersColRef, (snapshot) => {
      const members: any[] = [];
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        members.push({ id: docSnap.id, ...data });
        if (docSnap.id === firebaseUser.uid && (data.role === 'admin' || data.role === 'recruiter')) {
          setUserRole(data.role);
        }
      });
      setTeamMembers(members);
    }, (err) => {
      logFirestoreError(err, OperationType.LIST, `${teamPath}/members`);
    });

    const unsubscribeInvites = onSnapshot(invitesColRef, (snapshot) => {
      const invs: any[] = [];
      snapshot.forEach(docSnap => {
        invs.push({ id: docSnap.id, ...docSnap.data() });
      });
      setInvites(invs);
    }, (err) => {
      logFirestoreError(err, OperationType.LIST, `${teamPath}/invites`);
    });

    const unsubscribeCandidates = onSnapshot(candidatesColRef, (snapshot) => {
      const loaded: Candidate[] = [];
      snapshot.forEach((docSnap) => {
        loaded.push({ id: docSnap.id, ...docSnap.data() } as Candidate);
      });
      loaded.sort((a, b) => new Date(b.parsed_at).getTime() - new Date(a.parsed_at).getTime());
      setCandidates(loaded);
    }, (err) => {
      logFirestoreError(err, OperationType.LIST, `${teamPath}/candidates`);
    });

    const unsubscribeClients = onSnapshot(clientsColRef, (snapshot) => {
      const loaded: Client[] = [];
      snapshot.forEach(docSnap => {
        loaded.push({ id: docSnap.id, ...docSnap.data() } as Client);
      });
      setClients(loaded);
    }, (err) => {
      logFirestoreError(err, OperationType.LIST, `${teamPath}/clients`);
    });

    const unsubscribeOpenings = onSnapshot(openingsColRef, (snapshot) => {
      const loaded: JobOpening[] = [];
      snapshot.forEach(docSnap => {
        loaded.push({ id: docSnap.id, ...docSnap.data() } as JobOpening);
      });
      setOpenings(loaded);
    }, (err) => {
      logFirestoreError(err, OperationType.LIST, `${teamPath}/openings`);
    });

    const unsubscribePipeline = onSnapshot(pipelineColRef, (snapshot) => {
      const loaded: PipelineEntry[] = [];
      snapshot.forEach(docSnap => {
        loaded.push({ id: docSnap.id, ...docSnap.data() } as PipelineEntry);
      });
      setPipelineEntries(loaded);
    }, (err) => {
      logFirestoreError(err, OperationType.LIST, `${teamPath}/pipeline`);
    });

    const unsubscribeSavedFilters = onSnapshot(savedFiltersColRef, (snapshot) => {
      const loaded: SavedFilter[] = [];
      snapshot.forEach(docSnap => {
        loaded.push({ id: docSnap.id, ...docSnap.data() } as SavedFilter);
      });
      loaded.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setSavedFilters(loaded);
    }, (err) => {
      logFirestoreError(err, OperationType.LIST, `${teamPath}/saved_filters`);
    });

    const unsubscribeBranding = onSnapshot(brandingDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setCompanyBranding({
          company_name: typeof data.company_name === 'string' && data.company_name.trim() ? data.company_name : 'InTakeX Staffing',
          tagline: typeof data.tagline === 'string' ? data.tagline : 'Confidential Candidate Presentation',
          logo_data_url: typeof data.logo_data_url === 'string' ? data.logo_data_url : null,
          updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
          updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined
        });
        setHasCustomBranding(true);
      } else {
        setHasCustomBranding(false);
      }
    }, (err) => {
      logFirestoreError(err, OperationType.GET, `${teamPath}/settings/branding`);
    });

    return () => {
      unsubscribeMembers();
      unsubscribeInvites();
      unsubscribeCandidates();
      unsubscribeClients();
      unsubscribeOpenings();
      unsubscribePipeline();
      unsubscribeSavedFilters();
      unsubscribeBranding();
    };
  }, [firebaseUser, teamReady, activeTeamId]);

  const [initialFilters, setInitialFilters] = useState<{
    dept?: string;
    city?: string;
    seniority?: string;
    status?: string;
    newThisWeek?: boolean;
  }>({});

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [pendingCandidate, setPendingCandidate] = useState<Candidate | null>(null);
  const [duplicateMatch, setDuplicateMatch] = useState<Candidate | null>(null);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    if (!emailInput || (authMode !== 'forgot' && !passwordInput)) {
      setAuthError('Please fill in all required fields.');
      return;
    }
    setAuthLoading(true);
    try {
      if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, emailInput, passwordInput);
        showToast('Successfully logged in!');
      } else if (authMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, emailInput, passwordInput);
        if (nameInput.trim() && cred.user) {
          await updateProfile(cred.user, { displayName: nameInput.trim() });
        }
        showToast('Account created successfully!');
      } else if (authMode === 'forgot') {
        await sendPasswordResetEmail(auth, emailInput);
        setAuthSuccess('Password reset email sent! Check your inbox.');
      }
    } catch (err: any) {
      console.error(err);
      let msg = err.message || 'Authentication failed.';
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        msg = 'Invalid email or password.';
      } else if (err.code === 'auth/email-already-in-use') {
        msg = 'This email address is already in use. Please log in.';
      } else if (err.code === 'auth/weak-password') {
        msg = 'Password should be at least 6 characters.';
      }
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Successfully signed in with Google!');
    } catch (err: any) {
      console.error(err);
      if (err.code !== 'auth/popup-closed-by-user') {
        setAuthError(err.message || 'Google sign-in failed.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAttemptAddCandidate = async (newCandidate: Candidate) => {
    const userId = firebaseUser?.uid;
    if (!userId || !activeTeamId) return;

    const duplicate = candidates.find(c => {
      const emailMatch = newCandidate.email && c.email && c.email.toLowerCase() === newCandidate.email.toLowerCase();
      const phoneMatch = newCandidate.phone && c.phone && c.phone.replace(/[^0-9]/g, '') === newCandidate.phone.replace(/[^0-9]/g, '');
      return emailMatch || phoneMatch;
    });

    if (duplicate) {
      setPendingCandidate(newCandidate);
      setDuplicateMatch(duplicate);
    } else {
      const candidateToSave = sanitizeCandidateForWrite(
        { ...newCandidate, status: newCandidate.status || 'New', notes: newCandidate.notes || '', userId },
        newCandidate.id,
        userId
      );
      try {
        await setDoc(doc(db, 'teams', activeTeamId, 'candidates', candidateToSave.id), candidateToSave);
        showToast(`Successfully saved ${candidateToSave.full_name || 'Candidate'} to vault!`);
        setActiveTab('all');
      } catch (err: any) {
        logFirestoreError(err, OperationType.CREATE, `teams/${activeTeamId}/candidates/${candidateToSave.id}`);
        showToast('Error saving candidate to database.');
      }
    }
  };

  const handleMergeDuplicate = async () => {
    const userId = firebaseUser?.uid;
    if (!userId || !activeTeamId || !pendingCandidate || !duplicateMatch) return;
    const merged = sanitizeCandidateForWrite(
      {
        ...duplicateMatch,
        ...pendingCandidate,
        id: duplicateMatch.id,
        notes: duplicateMatch.notes || pendingCandidate.notes,
        userId
      },
      duplicateMatch.id,
      userId
    );
    try {
      await setDoc(doc(db, 'teams', activeTeamId, 'candidates', merged.id), merged);
      showToast(`Merged duplicate profile for ${pendingCandidate.full_name}!`);
      setPendingCandidate(null);
      setDuplicateMatch(null);
      setActiveTab('all');
    } catch (err: any) {
      logFirestoreError(err, OperationType.UPDATE, `teams/${activeTeamId}/candidates/${merged.id}`);
      showToast('Error merging duplicate candidate.');
    }
  };

  const handleSkipDuplicate = () => {
    showToast(`Skipped duplicate candidate.`);
    setPendingCandidate(null);
    setDuplicateMatch(null);
  };

  const handleDeleteCandidate = async (id: string) => {
    if (!activeTeamId) return;
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can delete candidates.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'teams', activeTeamId, 'candidates', id));
      showToast('Candidate deleted from vault.');
    } catch (err: any) {
      console.error(err);
      showToast('Error deleting candidate.');
    }
  };

  const currentUserName = firebaseUser?.displayName || firebaseUser?.email || 'Recruiter';

  const handleUpdateCandidate = async (updated: Candidate, silentToast = false) => {
    const userId = firebaseUser?.uid;
    if (!userId || !activeTeamId) return;
    try {
      const existing = candidates.find(c => c.id === updated.id);
      const patch: Record<string, any> = { id: updated.id, userId };
      Object.entries(updated).forEach(([key, value]) => {
        if (value === undefined) return;
        if (!existing || JSON.stringify((existing as any)[key]) !== JSON.stringify(value)) {
          patch[key] = value;
        }
      });
      await setDoc(doc(db, 'teams', activeTeamId, 'candidates', updated.id), patch, { merge: true });
      setSelectedCandidate((prev) => (prev && prev.id === updated.id ? updated : prev));
      if (!silentToast) {
        showToast(`Updated profile for ${updated.full_name || 'Candidate'}`);
      }
    } catch (err: any) {
      logFirestoreError(err, OperationType.UPDATE, `teams/${activeTeamId}/candidates/${updated.id}`);
      showToast('Error updating candidate.');
    }
  };

  const handleMarkAsContacted = async (cand: Candidate, callNote?: string) => {
    const userId = firebaseUser?.uid;
    if (!userId || !activeTeamId) return;
    const now = new Date().toISOString();
    const callActivity: ActivityLogItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: 'call',
      title: 'Marked as contacted (Phone Call)',
      details: callNote?.trim() || '',
      date: now,
      user: currentUserName
    };
    const nextLog = [callActivity, ...(cand.activity_log || [])].slice(0, 500);
    const updated: Candidate = {
      ...cand,
      last_contacted_at: now,
      activity_log: nextLog
    };
    try {
      await setDoc(
        doc(db, 'teams', activeTeamId, 'candidates', cand.id),
        { id: cand.id, last_contacted_at: now, activity_log: nextLog },
        { merge: true }
      );
      setSelectedCandidate((prev) => (prev && prev.id === cand.id ? updated : prev));
      showToast(`Call logged for ${cand.full_name || 'Candidate'}`);
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `teams/${activeTeamId}/candidates/${cand.id}`);
      showToast('Error logging call.');
    }
  };

  const handleCompleteFollowUp = async (cand: Candidate) => {
    if (!cand.follow_up || !activeTeamId) return;
    const now = new Date().toISOString();
    const prev = cand.follow_up;
    const doneActivity: ActivityLogItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: 'followup',
      title: `Follow-up completed (${prev.date})`,
      details: prev.note || '',
      date: now,
      user: currentUserName
    };
    const nextLog = [doneActivity, ...(cand.activity_log || [])].slice(0, 500);
    try {
      await setDoc(
        doc(db, 'teams', activeTeamId, 'candidates', cand.id),
        { id: cand.id, follow_up: null, activity_log: nextLog },
        { merge: true }
      );
      setSelectedCandidate((prevSel) =>
        prevSel && prevSel.id === cand.id
          ? { ...prevSel, follow_up: null, activity_log: nextLog }
          : prevSel
      );
      showToast(`Follow-up completed for ${cand.full_name || 'Candidate'}`);
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `teams/${activeTeamId}/candidates/${cand.id}`);
      showToast('Error completing follow-up.');
    }
  };

  const handleSaveFilter = async (filterData: Omit<SavedFilter, 'id' | 'createdAt' | 'createdBy'>) => {
    if (!activeTeamId) return;
    const cleanName = filterData.name.trim().slice(0, 120);
    if (!cleanName) return;
    const id = `filter-${Date.now()}`;
    const payload: SavedFilter = {
      id,
      name: cleanName,
      searchQuery: filterData.searchQuery || '',
      department: filterData.department || 'all',
      seniority: filterData.seniority || 'all',
      status: filterData.status || 'all',
      tag: filterData.tag || 'all',
      availability: filterData.availability || 'all',
      city: filterData.city || '',
      minExperience: filterData.minExperience ?? null,
      maxExperience: filterData.maxExperience ?? null,
      keywords: (filterData.keywords || []).slice(0, 30),
      createdBy: currentUserName,
      createdAt: new Date().toISOString()
    };
    try {
      await setDoc(doc(db, 'teams', activeTeamId, 'saved_filters', id), payload);
      showToast(`Saved filter "${cleanName}"`);
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `teams/${activeTeamId}/saved_filters/${id}`);
      showToast('Error saving filter.');
    }
  };

  const handleDeleteSavedFilter = async (filterId: string) => {
    if (!activeTeamId) return;
    try {
      await deleteDoc(doc(db, 'teams', activeTeamId, 'saved_filters', filterId));
      showToast('Removed saved filter.');
    } catch (err) {
      logFirestoreError(err, OperationType.DELETE, `teams/${activeTeamId}/saved_filters/${filterId}`);
      showToast('Error deleting saved filter.');
    }
  };

  const handleAddStaffMember = async (email: string, role: 'admin' | 'recruiter') => {
    if (!activeTeamId) return;
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can invite staff.');
      return;
    }
    try {
      const cleanEmail = email.trim().toLowerCase();
      const inviteId = `invite-${Date.now()}`;
      const now = new Date().toISOString();
      const inviteData = {
        id: inviteId,
        teamId: activeTeamId,
        email: cleanEmail,
        role,
        invitedBy: firebaseUser?.email || 'Admin',
        createdAt: now,
        status: 'pending'
      };
      await setDoc(doc(db, 'teams', activeTeamId, 'invites', inviteId), inviteData);
      await setDoc(doc(db, 'pending_invites', cleanEmail), {
        email: cleanEmail,
        teamId: activeTeamId,
        inviteId,
        role,
        invitedBy: firebaseUser?.email || 'Admin',
        createdAt: now
      });

      const inviteUrl = `${window.location.origin}?team=${encodeURIComponent(activeTeamId)}&invite=${encodeURIComponent(inviteId)}&email=${encodeURIComponent(cleanEmail)}`;
      const actionCodeSettings = {
        url: inviteUrl,
        handleCodeInApp: true
      };
      await sendSignInLinkToEmail(auth, cleanEmail, actionCodeSettings);
      window.localStorage.setItem('emailForSignIn', cleanEmail);

      showToast(`Invitation sent to ${cleanEmail}`);
    } catch (e: any) {
      console.error(e);
      showToast(e.message || 'Error sending staff invite.');
    }
  };

  const handleResendInvite = async (inv: any) => {
    if (!activeTeamId) return;
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can resend invites.');
      return;
    }
    try {
      const inviteUrl = `${window.location.origin}?team=${encodeURIComponent(activeTeamId)}&invite=${encodeURIComponent(inv.id)}&email=${encodeURIComponent(inv.email)}`;
      const actionCodeSettings = {
        url: inviteUrl,
        handleCodeInApp: true
      };
      await sendSignInLinkToEmail(auth, inv.email, actionCodeSettings);
      window.localStorage.setItem('emailForSignIn', inv.email);
      showToast(`Invitation sent to ${inv.email}`);
    } catch (e: any) {
      console.error(e);
      showToast(e.message || 'Error resending invite.');
    }
  };

  const handleCopyInviteLink = (inv: any) => {
    if (!activeTeamId) return;
    const inviteLink = `${window.location.origin}?team=${encodeURIComponent(activeTeamId)}&invite=${encodeURIComponent(inv.id)}&email=${encodeURIComponent(inv.email)}`;
    navigator.clipboard.writeText(inviteLink);
    showToast(`Invite link copied to clipboard for ${inv.email}!`);
  };

  const handleShareWhatsApp = (inv: any) => {
    if (!activeTeamId) return;
    const inviteLink = `${window.location.origin}?team=${encodeURIComponent(activeTeamId)}&invite=${encodeURIComponent(inv.id)}&email=${encodeURIComponent(inv.email)}`;
    const roleName = inv.role === 'admin' ? 'Admin' : 'Recruiter';
    const message = `Hi, you have been invited to join InTakeX as ${roleName}. Open ${inviteLink} and sign in with ${inv.email}.`;
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleRemoveInvite = async (inviteId: string) => {
    if (!activeTeamId) return;
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can remove invites.');
      return;
    }
    try {
      const targetInv = invites.find((i: any) => i.id === inviteId);
      await deleteDoc(doc(db, 'teams', activeTeamId, 'invites', inviteId));
      if (targetInv?.email) {
        await deleteDoc(doc(db, 'pending_invites', String(targetInv.email).toLowerCase())).catch(() => {});
      }
      showToast('Invite removed successfully.');
    } catch (e: any) {
      console.error(e);
      showToast('Error removing invite.');
    }
  };

  const handleRemoveStaffMember = async (uid: string) => {
    if (!activeTeamId) return;
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can remove staff.');
      return;
    }
    if (uid === firebaseUser?.uid) {
      showToast('You cannot remove your own active admin account.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'teams', activeTeamId, 'members', uid));
      await deleteDoc(doc(db, 'users', uid)).catch(() => {});
      showToast('Staff member removed from team.');
    } catch (e: any) {
      console.error(e);
      showToast('Error removing staff member.');
    }
  };

  const handleUpdateStaffRole = async (uid: string, newRole: 'admin' | 'recruiter') => {
    if (!activeTeamId) return;
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can change staff roles.');
      return;
    }
    try {
      await setDoc(doc(db, 'teams', activeTeamId, 'members', uid), { role: newRole }, { merge: true });
      await setDoc(doc(db, 'users', uid), { teamId: activeTeamId, role: newRole }, { merge: true }).catch(() => {});
      showToast(`Updated staff role to ${newRole === 'admin' ? 'Admin' : 'Recruiter'}.`);
    } catch (e: any) {
      console.error(e);
      showToast('Error updating staff role.');
    }
  };

  const handleAddClient = async (clientData: Omit<Client, 'id'>) => {
    const userId = firebaseUser?.uid;
    if (!userId || !activeTeamId) return;
    try {
      const id = `client-${Date.now()}`;
      const newClient = { ...clientData, id, userId };
      await setDoc(doc(db, 'teams', activeTeamId, 'clients', id), newClient);
      showToast(`Successfully added client ${clientData.company_name}!`);
    } catch (e: any) {
      console.error(e);
      showToast('Error saving client.');
    }
  };

  const handleDeleteClient = async (id: string) => {
    if (!activeTeamId) return;
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can delete clients.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'teams', activeTeamId, 'clients', id));
      showToast('Client deleted successfully.');
    } catch (e: any) {
      console.error(e);
      showToast('Error deleting client.');
    }
  };

  const handleAddOpening = async (openingData: Omit<JobOpening, 'id'>) => {
    const userId = firebaseUser?.uid;
    if (!userId || !activeTeamId) return;
    try {
      const id = `opening-${Date.now()}`;
      const newOpening = { ...openingData, id, userId };
      await setDoc(doc(db, 'teams', activeTeamId, 'openings', id), newOpening);
      showToast(`Successfully created job opening for ${openingData.title}!`);
    } catch (e: any) {
      console.error(e);
      showToast('Error saving job opening.');
    }
  };

  const handleDeleteOpening = async (id: string) => {
    if (!activeTeamId) return;
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can delete job openings.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'teams', activeTeamId, 'openings', id));
      showToast('Job opening deleted.');
    } catch (e: any) {
      console.error(e);
      showToast('Error deleting opening.');
    }
  };

  const handleUpdateOpeningStatus = async (id: string, status: 'Open' | 'On hold' | 'Closed') => {
    if (!activeTeamId) return;
    try {
      await setDoc(doc(db, 'teams', activeTeamId, 'openings', id), { status }, { merge: true });
      showToast(`Updated opening status to ${status}.`);
    } catch (e: any) {
      logFirestoreError(e, OperationType.UPDATE, `teams/${activeTeamId}/openings/${id}`);
      showToast('Error updating opening status.');
    }
  };

  const mapPipelineStageToCandidateStatus = (stage: PipelineStage): string => {
    switch (stage) {
      case 'Placed': return 'Hired';
      case 'Offered': return 'Offered';
      case 'Interview': return 'Interviewing';
      case 'Shortlisted':
      case 'Submitted to Client': return 'Shortlisted';
      case 'Rejected': return 'Rejected';
      default: return 'New';
    }
  };

  const handleAddToPipeline = async (
    openingId: string,
    candidateId: string,
    initialStage: PipelineStage = 'Sourced',
    matchScore?: number | null,
    matchReason?: string | null
  ) => {
    if (!activeTeamId) return;
    const opening = openings.find(o => o.id === openingId);
    const cand = candidates.find(c => c.id === candidateId);
    if (!opening || !cand) return;

    const client = clients.find(cl => cl.id === opening.clientId);
    const clientName = client?.company_name || 'Client';
    const now = new Date().toISOString();
    const changedBy = firebaseUser?.displayName || firebaseUser?.email || 'Recruiter';
    const entryId = `${openingId}__${candidateId}`;
    const existingEntry = pipelineEntries.find(e => e.id === entryId);

    const entryPayload: PipelineEntry = {
      id: entryId,
      openingId,
      candidateId,
      stage: initialStage,
      addedAt: existingEntry?.addedAt || now,
      updatedAt: now,
      updatedBy: changedBy,
      matchScore: matchScore !== undefined ? matchScore : (existingEntry?.matchScore ?? null),
      matchReason: matchReason !== undefined ? matchReason : (existingEntry?.matchReason ?? null),
      notes: existingEntry?.notes || ''
    };

    const historyItem: StageHistoryItem = {
      openingId,
      openingTitle: opening.title,
      clientName,
      fromStage: existingEntry ? existingEntry.stage : null,
      toStage: initialStage,
      date: now,
      changedBy
    };

    const updatedHistory = [...(cand.stage_history || []), historyItem];
    const stageActivity: ActivityLogItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: 'status',
      title: existingEntry
        ? `Pipeline: ${existingEntry.stage} → ${initialStage}`
        : `Added to Pipeline: ${initialStage}`,
      details: `${opening.title} • ${clientName}`,
      date: now,
      user: changedBy
    };
    const updatedActivityLog = [stageActivity, ...(cand.activity_log || [])].slice(0, 500);
    const updatedTags = Array.from(new Set([...(cand.tags || []), opening.title]));
    const mappedStatus = mapPipelineStageToCandidateStatus(initialStage);

    try {
      await setDoc(doc(db, 'teams', activeTeamId, 'pipeline', entryId), entryPayload, { merge: true });
      await setDoc(
        doc(db, 'teams', activeTeamId, 'candidates', candidateId),
        {
          status: mappedStatus,
          tags: updatedTags,
          stage_history: updatedHistory,
          activity_log: updatedActivityLog
        },
        { merge: true }
      );
      showToast(`Added ${cand.full_name || 'Candidate'} to "${opening.title}" (${initialStage})`);
    } catch (err) {
      logFirestoreError(err, OperationType.WRITE, `teams/${activeTeamId}/pipeline/${entryId}`);
      showToast('Error adding candidate to pipeline.');
    }
  };

  const handleMovePipelineStage = async (entry: PipelineEntry, newStage: PipelineStage) => {
    if (!activeTeamId || entry.stage === newStage) return;
    const opening = openings.find(o => o.id === entry.openingId);
    const cand = candidates.find(c => c.id === entry.candidateId);
    const client = opening ? clients.find(cl => cl.id === opening.clientId) : null;
    const now = new Date().toISOString();
    const changedBy = firebaseUser?.displayName || firebaseUser?.email || 'Recruiter';

    const updatedEntry: PipelineEntry = {
      ...entry,
      stage: newStage,
      updatedAt: now,
      updatedBy: changedBy
    };

    const historyItem: StageHistoryItem = {
      openingId: entry.openingId,
      openingTitle: opening?.title || 'Job Opening',
      clientName: client?.company_name || 'Client',
      fromStage: entry.stage,
      toStage: newStage,
      date: now,
      changedBy
    };

    try {
      await setDoc(doc(db, 'teams', activeTeamId, 'pipeline', entry.id), updatedEntry, { merge: true });
      if (cand) {
        const updatedHistory = [...(cand.stage_history || []), historyItem];
        const stageActivity: ActivityLogItem = {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: 'status',
          title: `Pipeline: ${entry.stage} → ${newStage}`,
          details: `${opening?.title || 'Job Opening'}${client?.company_name ? ` • ${client.company_name}` : ''}`,
          date: now,
          user: changedBy
        };
        const updatedActivityLog = [stageActivity, ...(cand.activity_log || [])].slice(0, 500);
        const mappedStatus = mapPipelineStageToCandidateStatus(newStage);
        await setDoc(
          doc(db, 'teams', activeTeamId, 'candidates', cand.id),
          {
            status: mappedStatus,
            stage_history: updatedHistory,
            activity_log: updatedActivityLog
          },
          { merge: true }
        );
      }
      showToast(`Moved ${cand?.full_name || 'Candidate'} to ${newStage}`);
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `teams/${activeTeamId}/pipeline/${entry.id}`);
      showToast('Error updating candidate pipeline stage.');
    }
  };

  const handleRemoveFromPipeline = async (entryId: string) => {
    if (!activeTeamId) return;
    try {
      await deleteDoc(doc(db, 'teams', activeTeamId, 'pipeline', entryId));
      showToast('Removed candidate from pipeline board.');
    } catch (err) {
      logFirestoreError(err, OperationType.DELETE, `teams/${activeTeamId}/pipeline/${entryId}`);
      showToast('Error removing candidate from pipeline.');
    }
  };

  const handleOpenOpeningBoard = (openingId: string) => {
    setSelectedPipelineOpeningId(openingId);
    setActiveTab('pipeline');
  };

  const handleNavigateWithFilter = (filter: { dept?: string; city?: string; seniority?: string; status?: string; newThisWeek?: boolean }) => {
    setInitialFilters(filter);
    setActiveTab('all');
  };

  const handleSaveBranding = async (next: CompanyBranding) => {
    if (!activeTeamId) return;
    const cleanName = (next.company_name || 'InTakeX Staffing').trim().slice(0, 200);
    const cleanTagline = (next.tagline || '').trim().slice(0, 200) || null;
    const cleanLogo =
      typeof next.logo_data_url === 'string' && next.logo_data_url.length <= 250000
        ? next.logo_data_url
        : null;
    const payload = {
      company_name: cleanName,
      tagline: cleanTagline,
      logo_data_url: cleanLogo,
      updatedAt: new Date().toISOString(),
      updatedBy: currentUserName.slice(0, 200)
    };
    try {
      await setDoc(doc(db, 'teams', activeTeamId, 'settings', 'branding'), payload);
      setCompanyBranding(payload);
      setHasCustomBranding(true);
      showToast('Company branding saved for client exports.');
    } catch (err) {
      logFirestoreError(err, OperationType.WRITE, `teams/${activeTeamId}/settings/branding`);
      showToast('Could not save company branding.');
      throw err;
    }
  };

  if (authInitializing || (firebaseUser && !teamReady)) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center font-sans">
        <div className="flex flex-col items-center space-y-4">
          <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
          <p className="text-sm font-medium text-slate-400">Loading InTakeX...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className={`min-h-screen ${darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'} flex items-center justify-center p-4 font-sans`}>
        <div className="absolute top-6 right-6">
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 shadow-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
            title="Toggle Dark Mode"
          >
            {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-700" />}
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-8 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6">
          <div className="text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white font-bold flex items-center justify-center mx-auto shadow-lg shadow-blue-500/20">
              <InTakeXLogo className="w-9 h-9" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">InTakeX Staff Portal</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Secure Resume Parsing & Candidate Categorization Assistant
            </p>
          </div>

          {authError && (
            <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl text-xs flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                <span>{authError}</span>
              </div>
            </div>
          )}

          {authSuccess && (
            <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 px-4 py-3 rounded-xl text-xs flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>{authSuccess}</span>
            </div>
          )}

          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              onClick={() => { setAuthMode('login'); setAuthError(null); setAuthSuccess(null); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${authMode === 'login' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setAuthMode('signup'); setAuthError(null); setAuthSuccess(null); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${authMode === 'signup' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'signup' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Full Name</label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Priya Sharma"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Email Address</label>
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="staff@intakex.in"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {authMode !== 'forgot' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Password</label>
                  {authMode === 'login' && (
                    <button
                      type="button"
                      onClick={() => { setAuthMode('forgot'); setAuthError(null); setAuthSuccess(null); }}
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 hover:bg-blue-700 transition-all flex items-center justify-center space-x-2 text-sm disabled:opacity-50"
            >
              {authLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <UserCheck className="w-4 h-4" />}
              <span>
                {authMode === 'login' && 'Sign In'}
                {authMode === 'signup' && 'Create Account'}
                {authMode === 'forgot' && 'Send Reset Email'}
              </span>
            </button>
          </form>

          {authMode !== 'forgot' && (
            <>
              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
                <span className="flex-shrink mx-4 text-xs text-slate-400 uppercase font-semibold">Or</span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
              </div>

              <button
                onClick={handleGoogleSignIn}
                disabled={authLoading}
                className="w-full py-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-sm shadow-sm hover:bg-slate-50 dark:hover:bg-slate-750 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.15v3.15C3.15 21.32 7.23 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.15C.42 8.05 0 9.71 0 12s.42 3.95 1.15 5.42l4.13-3.15z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.23 0 3.15 2.68 1.15 6.58l4.13 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                </svg>
                <span>Sign in with Google</span>
              </button>
            </>
          )}

          {authMode === 'forgot' && (
            <div className="text-center">
              <button
                onClick={() => { setAuthMode('login'); setAuthError(null); setAuthSuccess(null); }}
                className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline"
              >
                Back to Sign In
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'} flex flex-col md:flex-row font-sans transition-colors duration-200`}>
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl border border-slate-700 flex items-center space-x-3 animate-slide-up">
          <Sparkles className="w-5 h-5 text-blue-400" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      <div className="md:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between shrink-0 sticky top-0 z-30">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center">
            <InTakeXLogo className="w-6 h-6" />
          </div>
          <h1 className="font-bold text-base text-slate-950 dark:text-white">InTakeX</h1>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-4 space-y-2 z-40 shadow-xl animate-fade-in">
          <SidebarButton active={activeTab === 'dashboard'} onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }} icon={<LayoutDashboard className="w-5 h-5" />} label="Dashboard" />
          <SidebarButton active={activeTab === 'add'} onClick={() => { setActiveTab('add'); setMobileMenuOpen(false); }} icon={<UserPlus className="w-5 h-5" />} label="Add Candidate" />
          <SidebarButton active={activeTab === 'bulk'} onClick={() => { setActiveTab('bulk'); setMobileMenuOpen(false); }} icon={<UploadCloud className="w-5 h-5" />} label="Bulk Upload" />
          <SidebarButton active={activeTab === 'match'} onClick={() => { setActiveTab('match'); setMobileMenuOpen(false); }} icon={<Target className="w-5 h-5" />} label="Match Job" />
          <SidebarButton active={activeTab === 'all'} onClick={() => { setActiveTab('all'); setMobileMenuOpen(false); }} icon={<Users className="w-5 h-5" />} label="All Candidates" badge={candidates.length} />
          <SidebarButton active={activeTab === 'clients'} onClick={() => { setActiveTab('clients'); setMobileMenuOpen(false); }} icon={<Building2 className="w-5 h-5" />} label="Clients" badge={clients.length} />
          <SidebarButton active={activeTab === 'openings'} onClick={() => { setActiveTab('openings'); setMobileMenuOpen(false); }} icon={<Briefcase className="w-5 h-5" />} label="Job Openings" badge={openings.filter(o => o.status === 'Open').length} />
          <SidebarButton active={activeTab === 'pipeline'} onClick={() => { setActiveTab('pipeline'); setMobileMenuOpen(false); }} icon={<Columns3 className="w-5 h-5" />} label="Pipeline" badge={pipelineEntries.length} />
          <SidebarButton active={activeTab === 'team'} onClick={() => { setActiveTab('team'); setMobileMenuOpen(false); }} icon={<ShieldCheck className="w-5 h-5" />} label="Team & Staff" badge={teamMembers.length} />
          
          <button
            onClick={handleSignOut}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all"
          >
            <LogOut className="w-5 h-5" />
            <span>Sign Out</span>
          </button>
        </div>
      )}

      <aside className="hidden md:flex w-72 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex-col justify-between shrink-0 shadow-xs">
        <div>
          <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
                <InTakeXLogo className="w-7 h-7" />
              </div>
              <div>
                <h1 className="font-bold text-lg text-slate-950 dark:text-white tracking-tight">InTakeX</h1>
                <p className="text-xs text-blue-600 dark:text-blue-400 font-medium tracking-wide uppercase">Hire Faster. Hire Smarter.</p>
              </div>
            </div>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
              title="Toggle Dark Mode"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
            </button>
          </div>

          <nav className="p-4 space-y-1.5">
            <SidebarButton active={activeTab === 'dashboard'} onClick={() => { setInitialFilters({}); setActiveTab('dashboard'); }} icon={<LayoutDashboard className="w-5 h-5" />} label="Dashboard" />
            <SidebarButton active={activeTab === 'add'} onClick={() => setActiveTab('add')} icon={<UserPlus className="w-5 h-5" />} label="Add Candidate" />
            <SidebarButton active={activeTab === 'bulk'} onClick={() => setActiveTab('bulk')} icon={<UploadCloud className="w-5 h-5" />} label="Bulk Upload" />
            <SidebarButton active={activeTab === 'match'} onClick={() => setActiveTab('match')} icon={<Target className="w-5 h-5" />} label="Match Job" />
            <SidebarButton active={activeTab === 'all'} onClick={() => { setInitialFilters({}); setActiveTab('all'); }} icon={<Users className="w-5 h-5" />} label="All Candidates" badge={candidates.length} />
            <SidebarButton active={activeTab === 'clients'} onClick={() => setActiveTab('clients')} icon={<Building2 className="w-5 h-5" />} label="Clients" badge={clients.length} />
            <SidebarButton active={activeTab === 'openings'} onClick={() => setActiveTab('openings')} icon={<Briefcase className="w-5 h-5" />} label="Job Openings" badge={openings.filter(o => o.status === 'Open').length} />
            <SidebarButton active={activeTab === 'pipeline'} onClick={() => setActiveTab('pipeline')} icon={<Columns3 className="w-5 h-5" />} label="Pipeline" badge={pipelineEntries.length} />
            <SidebarButton active={activeTab === 'team'} onClick={() => setActiveTab('team')} icon={<ShieldCheck className="w-5 h-5" />} label="Team & Staff" badge={teamMembers.length} />
          </nav>
        </div>

        <div className="p-4 space-y-3">
          <div className="flex items-center space-x-3 px-3 py-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
              {firebaseUser?.displayName ? firebaseUser.displayName.charAt(0).toUpperCase() : (firebaseUser?.email?.charAt(0).toUpperCase() || 'U')}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center space-x-2">
                <div className="text-xs font-bold text-slate-950 dark:text-white truncate">
                  {firebaseUser?.displayName || firebaseUser?.email?.split('@')[0] || 'Staff User'}
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${userRole === 'admin' ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'}`}>
                  {userRole === 'admin' ? 'Admin' : 'Recruiter'}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {firebaseUser?.email || ''}
              </div>
            </div>
          </div>

          <button
            onClick={handleSignOut}
            className="w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl font-semibold text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="hidden md:flex h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 md:px-8 items-center justify-between shrink-0 sticky top-0 z-20">
          <h2 className="text-xl font-bold text-slate-950 dark:text-white">
            {activeTab === 'dashboard' && 'Recruitment Dashboard'}
            {activeTab === 'add' && 'Add & Parse New Candidate'}
            {activeTab === 'bulk' && 'Bulk Resume Upload & Parsing'}
            {activeTab === 'match' && 'AI Job Description Matching'}
            {activeTab === 'all' && 'All Candidate Vault'}
            {activeTab === 'clients' && 'Client Portfolio'}
            {activeTab === 'openings' && 'Job Openings & Placement Pipeline'}
            {activeTab === 'pipeline' && 'Recruitment Pipeline Board'}
            {activeTab === 'team' && 'Team & Staff Management'}
          </h2>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
            <span className="w-2 h-2 rounded-full bg-blue-600 mr-2 animate-pulse"></span>
            India Staffing Hub
          </span>
        </header>

        <div key={activeTeamId || firebaseUser.uid} className="p-4 sm:p-6 md:p-8 flex-1">
          {activeTab === 'dashboard' && (
            <DashboardView
              candidates={candidates}
              openings={openings}
              pipelineEntries={pipelineEntries}
              onNavigateFilter={handleNavigateWithFilter}
              onViewCandidate={(c) => setSelectedCandidate(c)}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onMarkContacted={handleMarkAsContacted}
              onCompleteFollowUp={handleCompleteFollowUp}
            />
          )}
          {activeTab === 'add' && (
            <AddCandidateView teamId={activeTeamId} onCandidateAdded={handleAttemptAddCandidate} />
          )}
          {activeTab === 'bulk' && (
            <BulkUploadView
              teamId={activeTeamId}
              existingCandidates={candidates}
              onCandidateImported={async (c) => {
                const userId = firebaseUser?.uid;
                if (!userId || !activeTeamId) {
                  throw new Error('Not signed in to an active team.');
                }
                const toSave = sanitizeCandidateForWrite(
                  { ...c, status: 'New', notes: '', userId },
                  c.id,
                  userId
                );
                try {
                  await setDoc(doc(db, 'teams', activeTeamId, 'candidates', toSave.id), toSave);
                } catch (e: any) {
                  logFirestoreError(e, OperationType.CREATE, `teams/${activeTeamId}/candidates/${toSave.id}`);
                  throw new Error(e?.message || 'Failed to save candidate to database.');
                }
              }}
              onBatchFinished={(summary) => {
                if (summary.imported > 0) {
                  const extras: string[] = [];
                  if (summary.duplicates > 0) extras.push(`${summary.duplicates} duplicate skipped`);
                  if (summary.failed > 0) extras.push(`${summary.failed} failed`);
                  showToast(
                    extras.length > 0
                      ? `Imported ${summary.imported} candidates (${extras.join(', ')}).`
                      : `Successfully bulk imported ${summary.imported} candidates!`
                  );
                } else if (summary.duplicates > 0 && summary.failed === 0) {
                  showToast(`All ${summary.duplicates} files were skipped as duplicates.`);
                }
              }}
              onViewVault={() => setActiveTab('all')}
            />
          )}
          {activeTab === 'match' && (
            <MatchJobView candidates={candidates} onViewCandidate={(c) => setSelectedCandidate(c)} />
          )}
          {activeTab === 'all' && (
            <AllCandidatesView
              teamId={activeTeamId}
              candidates={candidates}
              initialFilters={initialFilters}
              savedFilters={savedFilters}
              onSaveFilter={handleSaveFilter}
              onDeleteSavedFilter={handleDeleteSavedFilter}
              onDelete={handleDeleteCandidate}
              onView={(c) => setSelectedCandidate(c)}
              onShareCandidates={(list) => setShareModalCandidates(list)}
              onNavigateAdd={() => setActiveTab('add')}
              userRole={userRole}
              currentUserName={currentUserName}
              showToast={showToast}
            />
          )}
          {activeTab === 'clients' && (
            <ClientsView clients={clients} openings={openings} candidates={candidates} pipelineEntries={pipelineEntries} onAddClient={handleAddClient} onDeleteClient={handleDeleteClient} userRole={userRole} showToast={showToast} />
          )}
          {activeTab === 'openings' && (
            <JobOpeningsView openings={openings} clients={clients} candidates={candidates} pipelineEntries={pipelineEntries} onAddOpening={handleAddOpening} onDeleteOpening={handleDeleteOpening} onUpdateStatus={handleUpdateOpeningStatus} onAddToPipeline={handleAddToPipeline} onOpenBoard={handleOpenOpeningBoard} onViewCandidate={(c: Candidate) => setSelectedCandidate(c)} showToast={showToast} />
          )}
          {activeTab === 'pipeline' && (
            <PipelineView
              openings={openings}
              clients={clients}
              candidates={candidates}
              pipelineEntries={pipelineEntries}
              selectedOpeningId={selectedPipelineOpeningId}
              onSelectOpening={setSelectedPipelineOpeningId}
              onMoveStage={handleMovePipelineStage}
              onAddToPipeline={handleAddToPipeline}
              onRemoveFromPipeline={handleRemoveFromPipeline}
              onViewCandidate={(c) => setSelectedCandidate(c)}
              onNavigateOpenings={() => setActiveTab('openings')}
            />
          )}
          {activeTab === 'team' && (
            <TeamManagementView teamMembers={teamMembers} invites={invites} userRole={userRole} currentUserEmail={firebaseUser?.email || ''} onAddMember={handleAddStaffMember} onRemoveMember={handleRemoveStaffMember} onRemoveInvite={handleRemoveInvite} onResendInvite={handleResendInvite} onCopyLink={handleCopyInviteLink} onWhatsApp={handleShareWhatsApp} onUpdateRole={handleUpdateStaffRole} />
          )}
        </div>
      </main>

      {pendingCandidate && duplicateMatch && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center space-x-3 text-amber-600">
              <AlertTriangle className="w-7 h-7" />
              <h3 className="text-lg font-bold text-slate-950 dark:text-white">Duplicate Candidate Detected</h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              A candidate with the same email or phone already exists in InTakeX as <span className="font-bold text-slate-900 dark:text-white">{duplicateMatch.full_name}</span>.
            </p>
            <div className="flex space-x-3 pt-2">
              <button onClick={handleSkipDuplicate} className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-sm">Skip</button>
              <button onClick={handleMergeDuplicate} className="flex-1 px-4 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-sm shadow-md">Merge Profile</button>
            </div>
          </div>
        </div>
      )}

      {selectedCandidate && (
        <CandidateProfileModal
          candidate={candidates.find(c => c.id === selectedCandidate.id) || selectedCandidate}
          currentUserName={currentUserName}
          openings={openings}
          clients={clients}
          pipelineEntries={pipelineEntries}
          onUpdate={handleUpdateCandidate}
          onMarkContacted={handleMarkAsContacted}
          onShareWithClient={(c) => setShareModalCandidates([c])}
          onClose={() => setSelectedCandidate(null)}
          showToast={showToast}
        />
      )}

      {shareModalCandidates && shareModalCandidates.length > 0 && (
        <ShareWithClientModal
          candidates={shareModalCandidates}
          branding={companyBranding}
          hasCustomBranding={hasCustomBranding}
          clients={clients}
          openings={openings}
          onSaveBranding={handleSaveBranding}
          onClose={() => setShareModalCandidates(null)}
          showToast={showToast}
        />
      )}
    </div>
  );
}

function SidebarButton({ active, onClick, icon, label, badge }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; badge?: number }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl font-medium text-sm transition-all ${
        active ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
      }`}
    >
      <div className="flex items-center space-x-3">
        {icon}
        <span>{label}</span>
      </div>
      {badge !== undefined && (
        <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${active ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}>
          {badge}
        </span>
      )}
    </button>
  );
}

function DashboardView({
  candidates,
  openings,
  pipelineEntries,
  onNavigateFilter,
  onViewCandidate,
  onNavigateTab,
  onMarkContacted,
  onCompleteFollowUp
}: {
  candidates: Candidate[];
  openings: JobOpening[];
  pipelineEntries: PipelineEntry[];
  onNavigateFilter: (f: any) => void;
  onViewCandidate: (c: Candidate) => void;
  onNavigateTab: (tab: any) => void;
  onMarkContacted: (c: Candidate) => void;
  onCompleteFollowUp: (c: Candidate) => void;
}) {
  const total = candidates.length;
  const newCount = candidates.filter(c => c.status === 'New').length;
  const interviewingCount = candidates.filter(c => c.status === 'Interviewing' || c.status === 'Shortlisted').length;
  const offeredCount = candidates.filter(c => c.status === 'Offered' || c.status === 'Hired').length;

  // Placements this month (Pipeline 'Placed' entries updated this month + Hired candidates this month, deduped)
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const isThisMonth = (dateStr?: string | null) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return !Number.isNaN(d.getTime()) && d.getFullYear() === currentYear && d.getMonth() === currentMonth;
  };
  const placedCandidateIdsThisMonth = new Set<string>();
  pipelineEntries.forEach((entry) => {
    if (entry.stage === 'Placed' && isThisMonth(entry.updatedAt)) {
      placedCandidateIdsThisMonth.add(entry.candidateId);
    }
  });
  candidates.forEach((c) => {
    if (c.status === 'Hired') {
      const hiredInLog = (c.activity_log || []).some(
        (a) => a.type === 'status' && /hired|placed/i.test(a.title) && isThisMonth(a.date)
      );
      const hiredInStage = (c.stage_history || []).some(
        (s) => s.toStage === 'Placed' && isThisMonth(s.date)
      );
      if (hiredInLog || hiredInStage || isThisMonth(c.parsed_at)) {
        placedCandidateIdsThisMonth.add(c.id);
      }
    }
  });
  const placementsThisMonth = placedCandidateIdsThisMonth.size;

  // Open vacancies across active ('Open') job openings
  const openJobOpenings = openings.filter(o => o.status === 'Open');
  const openVacanciesCount = openJobOpenings.reduce((sum, o) => sum + (Number(o.vacancies) || 0), 0);
  const currentMonthLabel = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const todayStr = getLocalDateString();
  const todaysFollowUps = candidates.filter(c => c.follow_up?.date === todayStr);
  const overdueFollowUps = candidates
    .filter(c => c.follow_up?.date && c.follow_up.date < todayStr)
    .sort((a, b) => (a.follow_up?.date || '').localeCompare(b.follow_up?.date || ''));

  const deptCounts: Record<string, number> = {};
  candidates.forEach(c => {
    const d = c.department || 'Other';
    deptCounts[d] = (deptCounts[d] || 0) + 1;
  });

  const recentCandidates = candidates.slice(0, 5);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div onClick={() => onNavigateTab('all')} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:border-blue-500 transition-all cursor-pointer">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Vault</span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <h3 className="text-3xl font-extrabold text-slate-950 dark:text-white">{total}</h3>
            <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold flex items-center">View all <ChevronRight className="w-3.5 h-3.5 ml-0.5" /></span>
          </div>
        </div>

        <div onClick={() => onNavigateTab('pipeline')} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 shadow-xs hover:border-emerald-500 transition-all cursor-pointer">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Placements This Month</span>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <h3 className="text-3xl font-extrabold text-slate-950 dark:text-white">{placementsThisMonth}</h3>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center">{currentMonthLabel} <ChevronRight className="w-3.5 h-3.5 ml-0.5" /></span>
          </div>
        </div>

        <div onClick={() => onNavigateTab('openings')} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 shadow-xs hover:border-indigo-500 transition-all cursor-pointer">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Open Vacancies</span>
            <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
              <Briefcase className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <h3 className="text-3xl font-extrabold text-slate-950 dark:text-white">{openVacanciesCount}</h3>
            <span className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold flex items-center">
              {openJobOpenings.length} open {openJobOpenings.length === 1 ? 'role' : 'roles'} <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
            </span>
          </div>
        </div>

        <div onClick={() => onNavigateFilter({ status: 'New' })} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:border-blue-500 transition-all cursor-pointer">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">New Resumes</span>
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <h3 className="text-3xl font-extrabold text-slate-950 dark:text-white">{newCount}</h3>
            <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold flex items-center">Review <ChevronRight className="w-3.5 h-3.5 ml-0.5" /></span>
          </div>
        </div>

        <div onClick={() => onNavigateFilter({ status: 'Interviewing' })} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:border-blue-500 transition-all cursor-pointer">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Interviewing</span>
            <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400">
              <Target className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <h3 className="text-3xl font-extrabold text-slate-950 dark:text-white">{interviewingCount}</h3>
            <span className="text-xs text-purple-600 dark:text-purple-400 font-semibold flex items-center">Active <ChevronRight className="w-3.5 h-3.5 ml-0.5" /></span>
          </div>
        </div>

        <div onClick={() => onNavigateFilter({ status: 'Offered' })} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:border-blue-500 transition-all cursor-pointer">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Offered / Hired</span>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <h3 className="text-3xl font-extrabold text-slate-950 dark:text-white">{offeredCount}</h3>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center">Success <ChevronRight className="w-3.5 h-3.5 ml-0.5" /></span>
          </div>
        </div>
      </div>

      {/* Candidates Added per Week Line Chart */}
      <WeeklyCandidatesChart candidates={candidates} />

      {/* Follow-up Reminders Row: Today's Follow-ups & Overdue */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Follow-ups Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-amber-200/80 dark:border-amber-900/60 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
                <CalendarClock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-950 dark:text-white">Today&apos;s Follow-ups</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Scheduled for {todayStr}</p>
              </div>
            </div>
            <span className="text-sm font-extrabold px-3 py-1 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
              {todaysFollowUps.length}
            </span>
          </div>

          {todaysFollowUps.length === 0 ? (
            <div className="py-6 text-center rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              No follow-ups due today. Open any candidate profile to schedule a follow-up reminder.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {todaysFollowUps.map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div
                    onClick={() => onViewCandidate(c)}
                    className="min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="font-bold text-sm text-slate-950 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 truncate">
                      {c.full_name || 'Unnamed Candidate'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {c.job_title || 'General'} {c.phone ? `• ${c.phone}` : ''}
                    </div>
                    {c.follow_up?.note && (
                      <p className="text-xs text-amber-800 dark:text-amber-300 font-medium mt-1">
                        {c.follow_up.note}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center space-x-1.5 shrink-0">
                    <button
                      onClick={() => onMarkContacted(c)}
                      className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center space-x-1"
                      title="Log phone call"
                    >
                      <PhoneCall className="w-3 h-3" />
                      <span>Contacted</span>
                    </button>
                    <button
                      onClick={() => onCompleteFollowUp(c)}
                      className="px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-500 rounded-lg text-[11px] font-bold flex items-center space-x-1"
                      title="Mark follow-up done"
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Done</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Overdue Follow-ups Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-red-200/80 dark:border-red-900/60 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-950 dark:text-white">Overdue</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Missed follow-up reminders</p>
              </div>
            </div>
            <span className="text-sm font-extrabold px-3 py-1 rounded-full bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300">
              {overdueFollowUps.length}
            </span>
          </div>

          {overdueFollowUps.length === 0 ? (
            <div className="py-6 text-center rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              All caught up! No overdue candidate follow-ups.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {overdueFollowUps.map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-xl bg-red-50/50 dark:bg-red-950/20 border border-red-200/70 dark:border-red-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div
                    onClick={() => onViewCandidate(c)}
                    className="min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-slate-950 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 truncate">
                        {c.full_name || 'Unnamed Candidate'}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 shrink-0">
                        Due {c.follow_up?.date}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {c.job_title || 'General'} {c.phone ? `• ${c.phone}` : ''}
                    </div>
                    {c.follow_up?.note && (
                      <p className="text-xs text-red-700 dark:text-red-300 font-medium mt-1">
                        {c.follow_up.note}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center space-x-1.5 shrink-0">
                    <button
                      onClick={() => onMarkContacted(c)}
                      className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center space-x-1"
                      title="Log phone call"
                    >
                      <PhoneCall className="w-3 h-3" />
                      <span>Contacted</span>
                    </button>
                    <button
                      onClick={() => onCompleteFollowUp(c)}
                      className="px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-500 rounded-lg text-[11px] font-bold flex items-center space-x-1"
                      title="Mark follow-up done"
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Done</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-slate-950 dark:text-white flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              <span>Recently Parsed Candidates</span>
            </h3>
            <button onClick={() => onNavigateTab('all')} className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline">
              View All ({total})
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentCandidates.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">No candidates in vault yet. Add or upload resumes to get started.</div>
            ) : (
              recentCandidates.map(c => (
                <div key={c.id} onClick={() => onViewCandidate(c)} className="py-3.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 px-3 rounded-xl cursor-pointer transition-all">
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-bold flex items-center justify-center shrink-0 text-sm">
                      {c.full_name ? c.full_name.charAt(0).toUpperCase() : 'C'}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-slate-950 dark:text-white truncate">{c.full_name || 'Unnamed Candidate'}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{c.job_title || 'General'} • {c.current_employer || 'Independent'} • {c.total_experience_years !== null ? `${c.total_experience_years} yrs exp` : ''}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      c.status === 'Hired' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' :
                      c.status === 'Interviewing' ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300' :
                      c.status === 'Shortlisted' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' :
                      c.status === 'Rejected' ? 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300' :
                      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}>
                      {c.status || 'New'}
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <h3 className="font-bold text-base text-slate-950 dark:text-white flex items-center space-x-2">
            <Building2 className="w-5 h-5 text-blue-600" />
            <span>Department Distribution</span>
          </h3>
          <div className="space-y-3 pt-1">
            {Object.keys(deptCounts).length === 0 ? (
              <div className="text-sm text-slate-500 py-6 text-center">No department data available.</div>
            ) : (
              Object.entries(deptCounts).map(([dept, count]) => {
                const pct = Math.round((count / (total || 1)) * 100);
                return (
                  <div key={dept} onClick={() => onNavigateFilter({ dept })} className="space-y-1 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 p-2 rounded-xl transition-all">
                    <div className="flex justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                      <span>{dept}</span>
                      <span>{count} ({pct}%)</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }}></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

async function uploadResumeToTeamStorage(
  teamId: string | null,
  candidateId: string,
  file: File
): Promise<string | undefined> {
  if (!teamId || !file) return undefined;
  try {
    const safeName = file.name.replace(/[^a-zA-Z0-9._\-]/g, '_').slice(0, 120) || 'resume';
    const storageRef = ref(storage, `teams/${teamId}/resumes/${candidateId}/${safeName}`);
    await uploadBytes(storageRef, file);
    return await getDownloadURL(storageRef);
  } catch (err) {
    console.warn('Team resume storage upload skipped:', err);
    return undefined;
  }
}

function AddCandidateView({ teamId, onCandidateAdded }: { teamId: string | null; onCandidateAdded: (c: Candidate) => void }) {
  const [activeMode, setActiveMode] = useState<'upload' | 'paste' | 'manual'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [pasteText, setPasteText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [manualForm, setManualForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    department: 'IT',
    job_title: '',
    seniority: 'Mid',
    total_experience_years: 3,
    current_employer: '',
    skills: '',
    city: '',
    state: '',
    country: 'India',
    expected_salary: '',
    notice_period: '30 Days',
    availability: '30 days' as CandidateAvailability,
    summary: ''
  });

  const MAX_SINGLE_FILE_BYTES = 3 * 1024 * 1024;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      if (selected.size > MAX_SINGLE_FILE_BYTES) {
        setFile(null);
        setError(`File too large (${formatFileSize(selected.size)} — max 3 MB). Please compress the file or upload a smaller resume.`);
        return;
      }
      setFile(selected);
      setError(null);
    }
  };

  const handleParseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      let bodyData: any = {};
      if (activeMode === 'upload') {
        if (!file) {
          throw new Error('Please select a resume file (PDF, DOCX, or image).');
        }
        if (file.size > MAX_SINGLE_FILE_BYTES) {
          throw new Error(`File too large (${formatFileSize(file.size)} — max 3 MB). Please compress the file or upload a smaller resume.`);
        }
        const lowerName = file.name.toLowerCase();
        const inferredMime =
          file.type ||
          (lowerName.endsWith('.pdf')
            ? 'application/pdf'
            : lowerName.endsWith('.png')
              ? 'image/png'
              : lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')
                ? 'image/jpeg'
                : lowerName.endsWith('.webp')
                  ? 'image/webp'
                  : lowerName.endsWith('.txt')
                    ? 'text/plain'
                    : 'application/pdf');

        if (lowerName.endsWith('.docx') || inferredMime.includes('wordprocessingml')) {
          const arrayBuffer = await file.arrayBuffer();
          const result = await mammoth.extractRawText({ arrayBuffer });
          if (!result.value || !result.value.trim()) {
            throw new Error('No readable text found in this DOCX file. Try converting it to PDF or pasting the text.');
          }
          bodyData = { resumeText: result.value };
        } else if (lowerName.endsWith('.txt') || inferredMime === 'text/plain') {
          const textContent = await file.text();
          if (!textContent.trim()) {
            throw new Error('The uploaded text file is empty.');
          }
          bodyData = { resumeText: textContent };
        } else {
          const reader = new FileReader();
          const base64Promise = new Promise((resolve, reject) => {
            reader.onload = () => {
              const resStr = reader.result as string;
              const base64 = resStr.split(',')[1] || resStr;
              resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
          const base64 = await base64Promise;
          bodyData = { fileBase64: base64, mimeType: inferredMime };
        }
      } else if (activeMode === 'paste') {
        if (!pasteText.trim()) {
          throw new Error('Please paste resume text.');
        }
        bodyData = { resumeText: pasteText };
      }

      const res = await fetch('/api/parse-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });

      const data = await parseApiJsonResponse(res, 'Failed to parse resume.');

      const candId = `cand-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const uploadedResumeUrl = activeMode === 'upload' && file
        ? await uploadResumeToTeamStorage(teamId, candId, file)
        : undefined;

      const fallbackFileName = file?.name
        ? file.name.replace(/\.[^/.]+$/, '').replace(/[_\-]+/g, ' ').trim()
        : '';

      const newCand: Candidate = {
        id: candId,
        full_name: data.full_name || fallbackFileName || 'Unnamed Candidate',
        email: data.email || null,
        phone: data.phone || null,
        linkedin: data.linkedin || null,
        city: data.city || null,
        state: data.state || null,
        country: data.country || 'India',
        department: data.department || 'IT',
        job_title: data.job_title || null,
        seniority: data.seniority || 'Mid',
        total_experience_years: data.total_experience_years !== undefined ? data.total_experience_years : null,
        current_employer: data.current_employer || null,
        skills: Array.isArray(data.skills) ? data.skills : [],
        tools: Array.isArray(data.tools) ? data.tools : [],
        certifications: Array.isArray(data.certifications) ? data.certifications : [],
        highest_education: data.highest_education || null,
        university: data.university || null,
        languages: Array.isArray(data.languages) ? data.languages : [],
        notice_period: data.notice_period || null,
        availability: data.availability || getEffectiveAvailability({ availability: null, notice_period: data.notice_period || null }),
        expected_salary: data.expected_salary || null,
        summary: data.summary || null,
        confidence: typeof data.confidence === 'number' ? data.confidence : 85,
        missing_fields: Array.isArray(data.missing_fields) ? data.missing_fields : [],
        parsed_at: new Date().toISOString(),
        original_filename: file?.name || 'pasted_resume.txt',
        ...(uploadedResumeUrl ? { resume_url: uploadedResumeUrl } : {}),
        status: 'New',
        notes: '',
        tags: []
      };

      onCandidateAdded(newCand);

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error parsing resume.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualForm.full_name.trim()) {
      setError('Please provide candidate full name.');
      return;
    }
    const skillsList = manualForm.skills ? manualForm.skills.split(',').map(s => s.trim()).filter(Boolean) : [];
    const newCand: Candidate = {
      id: `cand-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      full_name: manualForm.full_name,
      email: manualForm.email || null,
      phone: manualForm.phone || null,
      linkedin: null,
      city: manualForm.city || null,
      state: manualForm.state || null,
      country: manualForm.country || 'India',
      department: manualForm.department as any,
      job_title: manualForm.job_title || null,
      seniority: manualForm.seniority as any,
      total_experience_years: Number(manualForm.total_experience_years) || 0,
      current_employer: manualForm.current_employer || null,
      skills: skillsList,
      tools: [],
      certifications: [],
      highest_education: null,
      university: null,
      languages: [],
      notice_period: manualForm.notice_period || null,
      availability: manualForm.availability,
      expected_salary: manualForm.expected_salary || null,
      summary: manualForm.summary || null,
      confidence: 90,
      missing_fields: [],
      parsed_at: new Date().toISOString(),
      original_filename: 'manual_entry',
      status: 'New',
      notes: '',
      tags: []
    };
    onCandidateAdded(newCand);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div>
          <h3 className="text-xl font-bold text-slate-950 dark:text-white">Add & Parse New Candidate</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Upload resume (PDF, DOCX, image) or paste text to instantly extract structured candidate profile with Gemini AI.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveMode('upload')}
            className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${activeMode === 'upload' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
          >
            Upload Resume File
          </button>
          <button
            type="button"
            onClick={() => setActiveMode('paste')}
            className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${activeMode === 'paste' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
          >
            Paste Resume Text
          </button>
          <button
            type="button"
            onClick={() => setActiveMode('manual')}
            className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${activeMode === 'manual' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
          >
            Manual Entry Form
          </button>
        </div>

        {activeMode === 'upload' && (
          <form onSubmit={handleParseSubmit} className="space-y-6">
            <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 text-center hover:border-blue-500 transition-all bg-slate-50/50 dark:bg-slate-800/30">
              <input
                type="file"
                accept=".pdf,.docx,.txt,image/*"
                onChange={handleFileChange}
                className="hidden"
                id="resume-file-input"
              />
              <label htmlFor="resume-file-input" className="cursor-pointer flex flex-col items-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-xs">
                  <UploadCloud className="w-7 h-7" />
                </div>
                <div>
                  <span className="text-sm font-bold text-slate-950 dark:text-white">Click to upload resume</span>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">PDF, DOCX, TXT or Scanned Image (max 3 MB)</p>
                </div>
                {file && (
                  <span className="inline-flex items-center px-3 py-1 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 rounded-full text-xs font-semibold">
                    <FileText className="w-3.5 h-3.5 mr-1.5" />
                    {file.name}
                  </span>
                )}
              </label>
            </div>

            <button
              type="submit"
              disabled={loading || !file}
              className="w-full py-3.5 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 hover:bg-blue-700 transition-all flex items-center justify-center space-x-2 text-sm disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{loading ? 'Parsing Resume with Gemini AI...' : 'Parse Resume & Add to Vault'}</span>
            </button>
          </form>
        )}

        {activeMode === 'paste' && (
          <form onSubmit={handleParseSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Paste Resume Content</label>
              <textarea
                rows={8}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Paste candidate resume text here..."
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={loading || !pasteText.trim()}
              className="w-full py-3.5 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 hover:bg-blue-700 transition-all flex items-center justify-center space-x-2 text-sm disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{loading ? 'Parsing Resume with Gemini AI...' : 'Parse Resume & Add to Vault'}</span>
            </button>
          </form>
        )}

        {activeMode === 'manual' && (
          <form onSubmit={handleManualSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Full Name *</label>
                <input
                  type="text"
                  required
                  value={manualForm.full_name}
                  onChange={(e) => setManualForm({ ...manualForm, full_name: e.target.value })}
                  placeholder="Rahul Verma"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Email</label>
                <input
                  type="email"
                  value={manualForm.email}
                  onChange={(e) => setManualForm({ ...manualForm, email: e.target.value })}
                  placeholder="rahul@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Phone (+91)</label>
                <input
                  type="text"
                  value={manualForm.phone}
                  onChange={(e) => setManualForm({ ...manualForm, phone: e.target.value })}
                  placeholder="+919876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Department</label>
                <select
                  value={manualForm.department}
                  onChange={(e) => setManualForm({ ...manualForm, department: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="IT">IT</option>
                  <option value="Sales">Sales</option>
                  <option value="Marketing">Marketing</option>
                  <option value="HR">HR</option>
                  <option value="Accounts & Finance">Accounts & Finance</option>
                  <option value="Operations">Operations</option>
                  <option value="Admin">Admin</option>
                  <option value="Legal">Legal</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Customer Support">Customer Support</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Job Title</label>
                <input
                  type="text"
                  value={manualForm.job_title}
                  onChange={(e) => setManualForm({ ...manualForm, job_title: e.target.value })}
                  placeholder="Senior Software Engineer"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Seniority</label>
                <select
                  value={manualForm.seniority}
                  onChange={(e) => setManualForm({ ...manualForm, seniority: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="Fresher">Fresher</option>
                  <option value="Junior">Junior</option>
                  <option value="Mid">Mid</option>
                  <option value="Senior">Senior</option>
                  <option value="Manager">Manager</option>
                  <option value="Director">Director</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Total Experience (Years)</label>
                <input
                  type="number"
                  step="0.5"
                  value={manualForm.total_experience_years}
                  onChange={(e) => setManualForm({ ...manualForm, total_experience_years: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Current Employer</label>
                <input
                  type="text"
                  value={manualForm.current_employer}
                  onChange={(e) => setManualForm({ ...manualForm, current_employer: e.target.value })}
                  placeholder="Infosys / TCS / Wipro"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Availability</label>
                <select
                  value={manualForm.availability}
                  onChange={(e) => setManualForm({ ...manualForm, availability: e.target.value as CandidateAvailability })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="Immediately">Immediately</option>
                  <option value="15 days">15 days</option>
                  <option value="30 days">30 days</option>
                  <option value="60+ days">60+ days</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">City</label>
                <input
                  type="text"
                  value={manualForm.city}
                  onChange={(e) => setManualForm({ ...manualForm, city: e.target.value })}
                  placeholder="Mumbai / Bengaluru / Pune"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Skills (Comma separated)</label>
              <input
                type="text"
                value={manualForm.skills}
                onChange={(e) => setManualForm({ ...manualForm, skills: e.target.value })}
                placeholder="React, TypeScript, Node.js, SQL"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Professional Summary</label>
              <textarea
                rows={3}
                value={manualForm.summary}
                onChange={(e) => setManualForm({ ...manualForm, summary: e.target.value })}
                placeholder="2-line summary of candidate professional profile..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              ></textarea>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 hover:bg-blue-700 transition-all flex items-center justify-center space-x-2 text-sm"
            >
              <UserPlus className="w-4 h-4" />
              <span>Save Candidate to Vault</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

interface BulkFileResult {
  id: string;
  file: File;
  status: 'pending' | 'processing' | 'imported' | 'duplicate' | 'failed';
  candidateName?: string | null;
  candidateEmail?: string | null;
  reason?: string;
}

const BULK_MAX_FILE_BYTES = 3 * 1024 * 1024;
const BULK_QUEUE_DELAY_MS = 3000;
const BULK_BACKOFF_SECONDS = [5, 10, 20, 40];

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

async function parseApiJsonResponse(res: Response, fallbackMessage: string): Promise<any> {
  if (res.status === 413) {
    try {
      const errData = await res.json();
      throw new Error(errData?.error || 'File too large (max 3 MB). Please compress or upload a smaller file.');
    } catch (e: any) {
      if (e instanceof Error && e.message && !e.message.toLowerCase().includes('json')) {
        throw e;
      }
      throw new Error('File too large (max 3 MB). Please compress or upload a smaller file.');
    }
  }
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    if (!res.ok) {
      throw new Error(`${fallbackMessage} (HTTP ${res.status})`);
    }
    throw new Error('Invalid JSON response returned by server.');
  }
  if (!res.ok) {
    throw new Error(data?.error || `${fallbackMessage} (HTTP ${res.status})`);
  }
  return data;
}

function BulkUploadView({
  teamId,
  existingCandidates,
  onCandidateImported,
  onBatchFinished,
  onViewVault
}: {
  teamId: string | null;
  existingCandidates: Candidate[];
  onCandidateImported: (cand: Candidate) => Promise<void>;
  onBatchFinished: (summary: { imported: number; duplicates: number; failed: number }) => void;
  onViewVault: () => void;
}) {
  const [results, setResults] = useState<BulkFileResult[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [statusHint, setStatusHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selected = Array.from(e.target.files);
      setResults(
        selected.map((file, idx) => ({
          id: `bulk-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          file,
          status: 'pending',
          candidateName: null,
          candidateEmail: null,
          reason: file.size > BULK_MAX_FILE_BYTES
            ? `File too large (${formatFileSize(file.size)} — max 3 MB)`
            : 'Queued'
        }))
      );
      setProgress({ current: 0, total: selected.length });
      setStatusHint(null);
      setError(null);
    }
  };

  const updateRow = (rowId: string, patch: Partial<BulkFileResult>) => {
    setResults((prev) => prev.map((row) => (row.id === rowId ? { ...row, ...patch } : row)));
  };

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const waitWithCountdown = async (seconds: number, label: string) => {
    for (let remaining = seconds; remaining > 0; remaining--) {
      setStatusHint(`${label} (${remaining}s)...`);
      await sleep(1000);
    }
    setStatusHint(null);
  };

  const runQueue = async (targetRows: BulkFileResult[]) => {
    if (targetRows.length === 0) return;

    setUploading(true);
    setProgress({ current: 0, total: targetRows.length });
    setStatusHint(null);
    setError(null);

    // Track existing candidate emails plus any newly imported emails in this session
    const knownEmails = new Set<string>();
    existingCandidates.forEach((c) => {
      if (c.email && c.email.trim()) {
        knownEmails.add(c.email.trim().toLowerCase());
      }
    });
    results.forEach((r) => {
      if (r.status === 'imported' && r.candidateEmail) {
        knownEmails.add(r.candidateEmail.trim().toLowerCase());
      }
    });

    // Reset target rows to pending before starting
    const targetIdSet = new Set(targetRows.map((r) => r.id));
    setResults((prev) =>
      prev.map((row) =>
        targetIdSet.has(row.id)
          ? { ...row, status: 'pending', reason: 'Queued' }
          : row
      )
    );

    let importedCount = 0;
    let duplicateCount = 0;
    let failedCount = 0;

    try {
      // Strict concurrency-1 sequential queue with 3-second delay between files
      for (let i = 0; i < targetRows.length; i++) {
        const row = targetRows[i];
        const file = row.file;

        if (i > 0) {
          setStatusHint(`Waiting 3s before next file (${i + 1} of ${targetRows.length})...`);
          await sleep(BULK_QUEUE_DELAY_MS);
          setStatusHint(null);
        }

        setProgress({ current: i + 1, total: targetRows.length });
        updateRow(row.id, { status: 'processing', reason: 'Parsing resume...' });

        // 1. Reject files over 3 MB immediately with clear reason
        if (file.size > BULK_MAX_FILE_BYTES) {
          failedCount += 1;
          updateRow(row.id, {
            status: 'failed',
            reason: `File too large (${formatFileSize(file.size)} — max 3 MB)`
          });
          continue;
        }

        // 2. Read file content
        let bodyData: any = {};
        try {
          const lowerName = file.name.toLowerCase();
          const inferredMime =
            file.type ||
            (lowerName.endsWith('.pdf')
              ? 'application/pdf'
              : lowerName.endsWith('.png')
                ? 'image/png'
                : lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')
                  ? 'image/jpeg'
                  : lowerName.endsWith('.webp')
                    ? 'image/webp'
                    : lowerName.endsWith('.txt')
                      ? 'text/plain'
                      : 'application/pdf');

          if (lowerName.endsWith('.docx') || inferredMime.includes('wordprocessingml')) {
            const arrayBuffer = await file.arrayBuffer();
            const result = await mammoth.extractRawText({ arrayBuffer });
            if (!result.value || !result.value.trim()) {
              failedCount += 1;
              updateRow(row.id, {
                status: 'failed',
                reason: 'Unreadable file — no readable text found in DOCX'
              });
              continue;
            }
            bodyData = { resumeText: result.value };
          } else if (lowerName.endsWith('.txt') || inferredMime === 'text/plain') {
            const textContent = await file.text();
            if (!textContent.trim()) {
              failedCount += 1;
              updateRow(row.id, {
                status: 'failed',
                reason: 'Unreadable file — text file is empty'
              });
              continue;
            }
            bodyData = { resumeText: textContent };
          } else {
            const base64 = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => {
                const resStr = String(reader.result || '');
                resolve(resStr.split(',')[1] || resStr);
              };
              reader.onerror = () => reject(new Error('Could not read file from disk'));
              reader.readAsDataURL(file);
            });
            if (!base64) {
              failedCount += 1;
              updateRow(row.id, {
                status: 'failed',
                reason: 'Unreadable file — empty file content'
              });
              continue;
            }
            bodyData = { fileBase64: base64, mimeType: inferredMime };
          }
        } catch (readErr: any) {
          failedCount += 1;
          updateRow(row.id, {
            status: 'failed',
            reason: `Unreadable file — ${readErr?.message || 'failed to read document'}`
          });
          continue;
        }

        // 3. Call /api/parse-resume with up to 4 retries (5s, 10s, 20s, 40s) on 429 or 503
        let parsedData: any = null;
        let failureReason: string | null = null;

        for (let attempt = 0; attempt <= BULK_BACKOFF_SECONDS.length; attempt++) {
          try {
            const res = await fetch('/api/parse-resume', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(bodyData)
            });

            let data: any = null;
            let jsonParseFailed = false;
            try {
              data = await res.json();
            } catch {
              jsonParseFailed = true;
            }

            const exactServerError =
              data?.error ||
              (data?.geminiMessage
                ? `[${data?.geminiCode || res.status}${data?.geminiStatus ? ` ${data.geminiStatus}` : ''}] ${data.geminiMessage}`
                : null);

            if (res.status === 429 || res.status === 503) {
              const statusLabel = res.status === 429 ? 'Rate limit (429)' : 'Service unavailable (503)';
              if (attempt < BULK_BACKOFF_SECONDS.length) {
                const backoffSec = BULK_BACKOFF_SECONDS[attempt];
                updateRow(row.id, {
                  status: 'processing',
                  reason: `${exactServerError || statusLabel} — retrying in ${backoffSec}s (retry ${attempt + 1}/${BULK_BACKOFF_SECONDS.length})`
                });
                await waitWithCountdown(
                  backoffSec,
                  `${statusLabel} on ${file.name} — retry ${attempt + 1}/${BULK_BACKOFF_SECONDS.length} in`
                );
                updateRow(row.id, {
                  status: 'processing',
                  reason: `Retrying parse (attempt ${attempt + 2})...`
                });
                continue;
              }
              failureReason = exactServerError || `${statusLabel} — exceeded ${BULK_BACKOFF_SECONDS.length} retries`;
              break;
            }

            if (res.status === 413 || data?.errorCode === 'file_too_large') {
              failureReason = exactServerError || 'File too large (max 3 MB)';
              break;
            }

            if (jsonParseFailed) {
              failureReason = res.ok
                ? 'Invalid JSON returned by parser'
                : `Invalid JSON response (HTTP ${res.status})`;
              break;
            }

            if (!res.ok) {
              if (exactServerError) {
                failureReason = exactServerError;
              } else if (data?.errorCode === 'invalid_json') {
                failureReason = 'Invalid JSON returned by parser';
              } else if (data?.errorCode === 'unreadable_file') {
                failureReason = 'Unreadable file';
              } else {
                failureReason = `Parse failed (HTTP ${res.status})`;
              }
              break;
            }

            if (!data || typeof data !== 'object' || Array.isArray(data)) {
              failureReason = 'Invalid JSON structure returned by parser';
              break;
            }

            parsedData = data;
            break;
          } catch (netErr: any) {
            if (attempt < BULK_BACKOFF_SECONDS.length) {
              const backoffSec = BULK_BACKOFF_SECONDS[attempt];
              updateRow(row.id, {
                status: 'processing',
                reason: `Network error — retrying in ${backoffSec}s (retry ${attempt + 1}/${BULK_BACKOFF_SECONDS.length})`
              });
              await waitWithCountdown(
                backoffSec,
                `Network error on ${file.name} — retry ${attempt + 1}/${BULK_BACKOFF_SECONDS.length} in`
              );
              continue;
            }
            failureReason = `Network error — ${netErr?.message || 'request failed'}`;
            break;
          }
        }

        if (!parsedData) {
          failedCount += 1;
          updateRow(row.id, {
            status: 'failed',
            reason: failureReason || 'Failed to parse resume'
          });
          continue;
        }

        // 4. Duplicate email check -> mark "Duplicate skipped"
        const normalizedEmail =
          typeof parsedData.email === 'string' && parsedData.email.trim()
            ? parsedData.email.trim().toLowerCase()
            : null;
        const fallbackName = file.name.replace(/\.[^/.]+$/, '').replace(/[_\-]+/g, ' ').trim();
        const candidateDisplayName = parsedData.full_name || fallbackName || 'Unnamed Candidate';

        if (normalizedEmail && knownEmails.has(normalizedEmail)) {
          duplicateCount += 1;
          updateRow(row.id, {
            status: 'duplicate',
            candidateName: candidateDisplayName,
            candidateEmail: normalizedEmail,
            reason: `Existing candidate with ${normalizedEmail}`
          });
          continue;
        }

        // 5. Save non-duplicate candidate to vault
        try {
          const candId = `cand-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
          const uploadedResumeUrl = await uploadResumeToTeamStorage(teamId, candId, file);
          const candidate: Candidate = {
            id: candId,
            full_name: candidateDisplayName,
            email: parsedData.email ? String(parsedData.email).trim() : null,
            phone: parsedData.phone || null,
            linkedin: parsedData.linkedin || null,
            city: parsedData.city || null,
            state: parsedData.state || null,
            country: parsedData.country || 'India',
            department: parsedData.department || 'IT',
            job_title: parsedData.job_title || null,
            seniority: parsedData.seniority || 'Mid',
            total_experience_years: parsedData.total_experience_years !== undefined ? parsedData.total_experience_years : null,
            current_employer: parsedData.current_employer || null,
            skills: Array.isArray(parsedData.skills) ? parsedData.skills : [],
            tools: Array.isArray(parsedData.tools) ? parsedData.tools : [],
            certifications: Array.isArray(parsedData.certifications) ? parsedData.certifications : [],
            highest_education: parsedData.highest_education || null,
            university: parsedData.university || null,
            languages: Array.isArray(parsedData.languages) ? parsedData.languages : [],
            notice_period: parsedData.notice_period || null,
            availability: parsedData.availability || getEffectiveAvailability({ availability: null, notice_period: parsedData.notice_period || null }),
            expected_salary: parsedData.expected_salary || null,
            summary: parsedData.summary || null,
            confidence: typeof parsedData.confidence === 'number' ? parsedData.confidence : 80,
            missing_fields: Array.isArray(parsedData.missing_fields) ? parsedData.missing_fields : [],
            parsed_at: new Date().toISOString(),
            original_filename: file.name,
            ...(uploadedResumeUrl ? { resume_url: uploadedResumeUrl } : {}),
            status: 'New',
            notes: '',
            tags: []
          };

          await onCandidateImported(candidate);
          if (normalizedEmail) {
            knownEmails.add(normalizedEmail);
          }
          importedCount += 1;
          updateRow(row.id, {
            status: 'imported',
            candidateName: candidate.full_name,
            candidateEmail: candidate.email,
            reason: 'Imported to vault'
          });
        } catch (saveErr: any) {
          failedCount += 1;
          updateRow(row.id, {
            status: 'failed',
            candidateName: candidateDisplayName,
            candidateEmail: normalizedEmail,
            reason: `Database save failed — ${saveErr?.message || 'could not save candidate'}`
          });
        }
      }

      onBatchFinished({
        imported: importedCount,
        duplicates: duplicateCount,
        failed: failedCount
      });
    } catch (err: any) {
      setError(err.message || 'Error during bulk upload.');
    } finally {
      setStatusHint(null);
      setUploading(false);
    }
  };

  const handleBulkUpload = () => {
    const runnable = results.filter((r) => r.status === 'pending' || r.status === 'failed');
    runQueue(runnable.length > 0 ? runnable : results);
  };

  const handleRetryFailed = () => {
    const failedRows = results.filter((r) => r.status === 'failed');
    if (failedRows.length > 0) {
      runQueue(failedRows);
    }
  };

  const importedTotal = results.filter((r) => r.status === 'imported').length;
  const duplicateTotal = results.filter((r) => r.status === 'duplicate').length;
  const failedTotal = results.filter((r) => r.status === 'failed').length;
  const pendingTotal = results.filter((r) => r.status === 'pending' || r.status === 'processing').length;
  const progressPercent = progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-slate-950 dark:text-white">Bulk Resume Upload & Parsing</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Files are queued one at a time (max 3 MB per file) with automatic rate-limit retries and duplicate email skipping.
            </p>
          </div>
          {importedTotal > 0 && !uploading && (
            <button
              type="button"
              onClick={onViewVault}
              className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition-all flex items-center space-x-1.5 self-start sm:self-auto"
            >
              <span>View Candidate Vault</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 text-center hover:border-blue-500 transition-all bg-slate-50/50 dark:bg-slate-800/30">
          <input
            type="file"
            multiple
            accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
            onChange={handleFilesChange}
            disabled={uploading}
            className="hidden"
            id="bulk-files-input"
          />
          <label htmlFor="bulk-files-input" className={`${uploading ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'} flex flex-col items-center space-y-3`}>
            <div className="w-14 h-14 rounded-2xl bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-xs">
              <UploadCloud className="w-7 h-7" />
            </div>
            <div>
              <span className="text-sm font-bold text-slate-950 dark:text-white">Select multiple resume files</span>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">PDF, DOCX, TXT, or image files (max 3 MB each)</p>
            </div>
            {results.length > 0 && (
              <span className="inline-flex items-center px-3 py-1 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 rounded-full text-xs font-semibold">
                <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5" />
                {results.length} resume {results.length === 1 ? 'file' : 'files'} selected
              </span>
            )}
          </label>
        </div>

        {uploading && (
          <div className="space-y-2 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap justify-between items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Processing {progress.current} of {progress.total}</span>
              <span>{progressPercent}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-blue-600 transition-all duration-300" style={{ width: `${progressPercent}%` }}></div>
            </div>
            {statusHint && (
              <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">{statusHint}</p>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            disabled={uploading || results.length === 0 || (pendingTotal === 0 && failedTotal === 0)}
            onClick={handleBulkUpload}
            className="flex-1 py-3.5 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 hover:bg-blue-700 transition-all flex items-center justify-center space-x-2 text-sm disabled:opacity-50"
          >
            {uploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>
              {uploading
                ? `Processing ${progress.current} of ${progress.total}...`
                : `Batch Parse & Import ${pendingTotal > 0 ? pendingTotal : results.length} Resumes`}
            </span>
          </button>

          {failedTotal > 0 && !uploading && (
            <button
              type="button"
              onClick={handleRetryFailed}
              className="px-5 py-3.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center space-x-2 text-sm"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry failed files ({failedTotal})</span>
            </button>
          )}
        </div>

        {results.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">Upload Results</h4>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                  Imported: {importedTotal}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                  Duplicate skipped: {duplicateTotal}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300">
                  Failed: {failedTotal}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2.5 px-3 font-bold">File</th>
                    <th className="py-2.5 px-3 font-bold">Candidate</th>
                    <th className="py-2.5 px-3 font-bold">Status</th>
                    <th className="py-2.5 px-3 font-bold">Details / Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {results.map((row) => (
                    <tr key={row.id} className="bg-white dark:bg-slate-900/60">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[200px]" title={row.file.name}>
                          {row.file.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {formatFileSize(row.file.size)}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        {row.candidateName ? (
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-white">{row.candidateName}</div>
                            {row.candidateEmail && (
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">{row.candidateEmail}</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {row.status === 'imported' && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Imported</span>
                          </span>
                        )}
                        {row.status === 'duplicate' && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Duplicate skipped</span>
                          </span>
                        )}
                        {row.status === 'failed' && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-bold">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Failed</span>
                          </span>
                        )}
                        {row.status === 'processing' && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold">
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Processing</span>
                          </span>
                        )}
                        {row.status === 'pending' && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Queued</span>
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 max-w-md">
                        <span
                          className={`break-words whitespace-pre-wrap ${
                            row.status === 'failed'
                              ? 'text-red-600 dark:text-red-400 font-medium'
                              : row.status === 'duplicate'
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {row.reason || '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MatchJobView({ candidates, onViewCandidate }: { candidates: Candidate[]; onViewCandidate: (c: Candidate) => void }) {
  const [jobDesc, setJobDesc] = useState('');
  const [loading, setLoading] = useState(false);
  const [matches, setMatches] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobDesc.trim()) {
      setError('Please enter a job description.');
      return;
    }
    if (candidates.length === 0) {
      setError('No candidates available in vault to match against.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const slimCandidates = candidates.map((c) => ({
        id: c.id,
        full_name: c.full_name,
        job_title: c.job_title,
        department: c.department,
        seniority: c.seniority,
        total_experience_years: c.total_experience_years,
        skills: c.skills,
        summary: c.summary
      }));
      const res = await fetch('/api/match-job', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobDescription: jobDesc, candidates: slimCandidates })
      });
      const data = await parseApiJsonResponse(res, 'Failed to match job description.');
      setMatches(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error matching job description.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div>
          <h3 className="text-xl font-bold text-slate-950 dark:text-white">AI Job Description Matching</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Paste a job description or requirements to instantly rank and evaluate all candidates in your team vault.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleMatch} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Job Description / Requirements</label>
            <textarea
              rows={6}
              value={jobDesc}
              onChange={(e) => setJobDesc(e.target.value)}
              placeholder="e.g. Looking for a Senior Full Stack Developer in Bangalore with 4+ years experience in React, TypeScript, Node.js, and AWS..."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
            ></textarea>
          </div>

          <button
            type="submit"
            disabled={loading || !jobDesc.trim()}
            className="w-full py-3.5 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 hover:bg-blue-700 transition-all flex items-center justify-center space-x-2 text-sm disabled:opacity-50"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Target className="w-4 h-4" />}
            <span>{loading ? 'Evaluating Candidates with AI...' : `Rank & Match Vault (${candidates.length} candidates)`}</span>
          </button>
        </form>

        {matches && (
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h4 className="font-bold text-base text-slate-950 dark:text-white flex items-center space-x-2">
              <Award className="w-5 h-5 text-amber-500" />
              <span>Ranked Candidate Matches</span>
            </h4>
            <div className="space-y-3">
              {matches
                .sort((a: any, b: any) => b.score - a.score)
                .map((m: any) => {
                  const cand = candidates.find(c => c.id === m.candidate_id);
                  if (!cand) return null;
                  return (
                    <div key={cand.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center space-x-3">
                          <h5 onClick={() => onViewCandidate(cand)} className="font-bold text-sm text-slate-950 dark:text-white hover:text-blue-600 cursor-pointer truncate">
                            {cand.full_name}
                          </h5>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            m.score >= 80 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' :
                            m.score >= 60 ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' :
                            'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                          }`}>
                            Score: {m.score}%
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{m.reason}</p>
                        <p className="text-[11px] text-slate-400">{cand.job_title || 'General'} • {cand.total_experience_years !== null ? `${cand.total_experience_years} yrs exp` : ''} • {cand.city || 'India'}</p>
                      </div>
                      <button
                        onClick={() => onViewCandidate(cand)}
                        className="px-3 py-2 bg-blue-600 text-white font-bold rounded-xl text-xs shrink-0 shadow-sm"
                      >
                        View Profile
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AllCandidatesView({
  teamId,
  candidates,
  initialFilters,
  savedFilters,
  onSaveFilter,
  onDeleteSavedFilter,
  onDelete,
  onView,
  onShareCandidates,
  onNavigateAdd,
  userRole,
  currentUserName,
  showToast
}: {
  teamId: string | null;
  candidates: Candidate[];
  initialFilters: any;
  savedFilters: SavedFilter[];
  onSaveFilter: (filter: Omit<SavedFilter, 'id' | 'createdAt' | 'createdBy'>) => Promise<void> | void;
  onDeleteSavedFilter: (id: string) => Promise<void> | void;
  onDelete: (id: string) => void;
  onView: (c: Candidate) => void;
  onShareCandidates: (list: Candidate[]) => void;
  onNavigateAdd: () => void;
  userRole: string;
  currentUserName: string;
  showToast: (msg: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState(initialFilters.dept || 'all');
  const [selectedSeniority, setSelectedSeniority] = useState(initialFilters.seniority || 'all');
  const [selectedStatus, setSelectedStatus] = useState(initialFilters.status || 'all');
  const [selectedTag, setSelectedTag] = useState('all');
  const [selectedAvailability, setSelectedAvailability] = useState('all');
  const [cityFilter, setCityFilter] = useState(initialFilters.city || '');
  const [minExpFilter, setMinExpFilter] = useState<string>('');
  const [maxExpFilter, setMaxExpFilter] = useState<string>('');
  const [aiKeywords, setAiKeywords] = useState<string[]>([]);

  // Natural-language AI Search state
  const [nlQuery, setNlQuery] = useState('');
  const [nlLoading, setNlLoading] = useState(false);
  const [nlExplanation, setNlExplanation] = useState<string | null>(null);

  // Saved filters UI state
  const [activeSavedFilterId, setActiveSavedFilterId] = useState<string | null>(null);
  const [showSaveFilterForm, setShowSaveFilterForm] = useState(false);
  const [saveFilterName, setSaveFilterName] = useState('');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatusModal, setBulkStatusModal] = useState(false);
  const [bulkTagModal, setBulkTagModal] = useState(false);
  const [bulkStatusValue, setBulkStatusValue] = useState('Shortlisted');
  const [bulkTagValue, setBulkTagValue] = useState('');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [exportMenuOpen]);

  useEffect(() => {
    if (initialFilters.dept) setSelectedDept(initialFilters.dept);
    if (initialFilters.status) setSelectedStatus(initialFilters.status);
    if (initialFilters.seniority) setSelectedSeniority(initialFilters.seniority);
    if (initialFilters.city) setCityFilter(initialFilters.city);
  }, [initialFilters]);

  const allTags = Array.from(new Set(candidates.flatMap(c => c.tags || [])));

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
    selectedDept !== 'all' ||
    selectedSeniority !== 'all' ||
    selectedStatus !== 'all' ||
    selectedTag !== 'all' ||
    selectedAvailability !== 'all' ||
    cityFilter.trim() ||
    minExpFilter !== '' ||
    maxExpFilter !== '' ||
    aiKeywords.length > 0
  );

  const handleClearAllFilters = () => {
    setSearchQuery('');
    setSelectedDept('all');
    setSelectedSeniority('all');
    setSelectedStatus('all');
    setSelectedTag('all');
    setSelectedAvailability('all');
    setCityFilter('');
    setMinExpFilter('');
    setMaxExpFilter('');
    setAiKeywords([]);
    setNlQuery('');
    setNlExplanation(null);
    setActiveSavedFilterId(null);
  };

  const handleApplySavedFilter = (sf: SavedFilter) => {
    setSearchQuery(sf.searchQuery || '');
    setSelectedDept(sf.department || 'all');
    setSelectedSeniority(sf.seniority || 'all');
    setSelectedStatus(sf.status || 'all');
    setSelectedTag(sf.tag || 'all');
    setSelectedAvailability(sf.availability || 'all');
    setCityFilter(sf.city || '');
    setMinExpFilter(sf.minExperience !== null && sf.minExperience !== undefined ? String(sf.minExperience) : '');
    setMaxExpFilter(sf.maxExperience !== null && sf.maxExperience !== undefined ? String(sf.maxExperience) : '');
    setAiKeywords(sf.keywords || []);
    setNlExplanation(null);
    setActiveSavedFilterId(sf.id);
    showToast(`Applied saved filter "${sf.name}"`);
  };

  const handleSubmitSaveFilter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveFilterName.trim()) return;
    await onSaveFilter({
      name: saveFilterName.trim(),
      searchQuery: searchQuery.trim(),
      department: selectedDept,
      seniority: selectedSeniority,
      status: selectedStatus,
      tag: selectedTag,
      availability: selectedAvailability,
      city: cityFilter.trim(),
      minExperience: minExpFilter !== '' ? Number(minExpFilter) : null,
      maxExperience: maxExpFilter !== '' ? Number(maxExpFilter) : null,
      keywords: aiKeywords
    });
    setSaveFilterName('');
    setShowSaveFilterForm(false);
  };

  const handleNaturalLanguageSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nlQuery.trim()) return;
    setNlLoading(true);
    setActiveSavedFilterId(null);
    try {
      const res = await fetch('/api/nl-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: nlQuery.trim(), availableTags: allTags })
      });
      const data = await parseApiJsonResponse(res, 'Natural-language search failed.');
      setSearchQuery('');
      setSelectedDept(data.department || 'all');
      setSelectedSeniority(data.seniority || 'all');
      setSelectedStatus(data.status || 'all');
      setSelectedTag(data.tag || 'all');
      setSelectedAvailability(data.availability || 'all');
      setCityFilter(data.city || '');
      setMinExpFilter(data.min_experience !== null && data.min_experience !== undefined ? String(data.min_experience) : '');
      setMaxExpFilter(data.max_experience !== null && data.max_experience !== undefined ? String(data.max_experience) : '');
      setAiKeywords(Array.isArray(data.keywords) ? data.keywords.filter(Boolean) : []);
      setNlExplanation(data.explanation || `Applied AI filters for "${nlQuery.trim()}"`);
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Error running AI search.');
    } finally {
      setNlLoading(false);
    }
  };

  const filtered = candidates.filter(c => {
    const searchableCorpus = [
      c.full_name,
      c.email,
      c.phone,
      c.job_title,
      c.department,
      c.current_employer,
      c.city,
      c.state,
      c.summary,
      ...(c.skills || []),
      ...(c.tools || []),
      ...(c.certifications || []),
      ...(c.tags || [])
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const q = searchQuery.trim().toLowerCase();
    const matchSearch = !q || searchableCorpus.includes(q);

    const matchAiKeywords =
      aiKeywords.length === 0 ||
      aiKeywords.every(kw => {
        const cleanKw = kw.trim().toLowerCase();
        if (!cleanKw) return true;
        if (searchableCorpus.includes(cleanKw)) return true;
        // Also match if every word in a multi-word keyword phrase appears in the candidate's profile
        const tokens = cleanKw.split(/\s+/).filter(t => t.length > 1);
        return tokens.length > 1 && tokens.every(t => searchableCorpus.includes(t));
      });

    const matchDept = selectedDept === 'all' || c.department === selectedDept;
    const matchSeniority = selectedSeniority === 'all' || c.seniority === selectedSeniority;
    const matchStatus = selectedStatus === 'all' || c.status === selectedStatus;
    const matchTag = selectedTag === 'all' || (c.tags && c.tags.includes(selectedTag));

    const effectiveAvail = getEffectiveAvailability(c);
    const matchAvailability = selectedAvailability === 'all' || effectiveAvail === selectedAvailability;

    const cleanCity = cityFilter.trim().toLowerCase();
    const matchCity =
      !cleanCity ||
      [c.city, c.state].some(loc => {
        if (!loc) return false;
        const lower = loc.toLowerCase();
        if (lower.includes(cleanCity)) return true;
        if ((cleanCity === 'bangalore' && lower.includes('bengaluru')) || (cleanCity === 'bengaluru' && lower.includes('bangalore'))) {
          return true;
        }
        return false;
      });

    const minExpNum = minExpFilter !== '' ? Number(minExpFilter) : null;
    const maxExpNum = maxExpFilter !== '' ? Number(maxExpFilter) : null;
    const expVal = c.total_experience_years;
    const matchMinExp = minExpNum === null || (expVal !== null && expVal !== undefined && expVal >= minExpNum);
    const matchMaxExp = maxExpNum === null || (expVal !== null && expVal !== undefined && expVal <= maxExpNum);

    return (
      matchSearch &&
      matchAiKeywords &&
      matchDept &&
      matchSeniority &&
      matchStatus &&
      matchTag &&
      matchAvailability &&
      matchCity &&
      matchMinExp &&
      matchMaxExp
    );
  });

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filtered.map(c => c.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(i => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleBulkDelete = async () => {
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can delete candidates.');
      return;
    }
    if (!window.confirm(`Are you sure you want to delete ${selectedIds.length} candidates?`)) return;
    for (const id of selectedIds) {
      await onDelete(id);
    }
    setSelectedIds([]);
    showToast(`Successfully deleted selected candidates.`);
  };

  const handleBulkStatusApply = async () => {
    if (!teamId) return;
    const now = new Date().toISOString();
    try {
      for (const id of selectedIds) {
        const cand = candidates.find(c => c.id === id);
        if (cand) {
          const prevStatus = cand.status || 'New';
          const statusActivity: ActivityLogItem = {
            id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            type: 'status',
            title: `Status changed from ${prevStatus} to ${bulkStatusValue}`,
            details: 'Updated via bulk action',
            date: now,
            user: currentUserName
          };
          const nextLog = [statusActivity, ...(cand.activity_log || [])].slice(0, 500);
          await setDoc(
            doc(db, 'teams', teamId, 'candidates', id),
            { id, status: bulkStatusValue, activity_log: nextLog },
            { merge: true }
          );
        }
      }
      setBulkStatusModal(false);
      setSelectedIds([]);
      showToast(`Updated status for selected candidates to ${bulkStatusValue}.`);
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `teams/${teamId}/candidates`);
      showToast('Error updating candidate statuses.');
    }
  };

  const handleBulkTagApply = async () => {
    if (!teamId || !bulkTagValue.trim()) return;
    const tag = bulkTagValue.trim();
    try {
      for (const id of selectedIds) {
        const cand = candidates.find(c => c.id === id);
        if (cand) {
          const currentTags = cand.tags || [];
          if (!currentTags.includes(tag)) {
            await setDoc(
              doc(db, 'teams', teamId, 'candidates', id),
              { id, tags: [...currentTags, tag] },
              { merge: true }
            );
          }
        }
      }
      setBulkTagModal(false);
      setBulkTagValue('');
      setSelectedIds([]);
      showToast(`Added tag "${tag}" to selected candidates.`);
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `teams/${teamId}/candidates`);
      showToast('Error adding tags to candidates.');
    }
  };

  const getCandidatesForExport = (): Candidate[] => {
    if (selectedIds.length > 0) {
      const selectedInFiltered = filtered.filter(c => selectedIds.includes(c.id));
      return selectedInFiltered.length > 0
        ? selectedInFiltered
        : candidates.filter(c => selectedIds.includes(c.id));
    }
    return filtered;
  };

  const formatDateAdded = (isoDate: string | null | undefined): string => {
    if (!isoDate) return '';
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return String(isoDate);
    return getLocalDateString(d);
  };

  const buildCandidateExportRows = (list: Candidate[]) =>
    list.map((c) => ({
      'Full Name': c.full_name || '',
      'Email': c.email || '',
      'Phone': c.phone || '',
      'City': c.city || '',
      'State': c.state || '',
      'Country': c.country || '',
      'Department': c.department || '',
      'Job Title': c.job_title || '',
      'Seniority': c.seniority || '',
      'Total Experience (Years)':
        c.total_experience_years !== null && c.total_experience_years !== undefined
          ? c.total_experience_years
          : '',
      'Current Employer': c.current_employer || '',
      'Notice Period': c.notice_period || '',
      'Expected Salary': c.expected_salary || '',
      'Availability': getEffectiveAvailability(c) || '',
      'Skills': (c.skills || []).join(', '),
      'Tools': (c.tools || []).join(', '),
      'Certifications': (c.certifications || []).join(', '),
      'Highest Education': c.highest_education || '',
      'Status': c.status || 'New',
      'Tags': (c.tags || []).join(', '),
      'Date Added': formatDateAdded(c.parsed_at)
    }));

  const escapeCsvField = (value: string | number | null | undefined): string => {
    const str = value === null || value === undefined ? '' : String(value);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const handleExportCsv = () => {
    if (userRole !== 'admin') return;
    setExportMenuOpen(false);
    const list = getCandidatesForExport();
    if (list.length === 0) {
      showToast('No candidates to export.');
      return;
    }

    const rows = buildCandidateExportRows(list);
    const headers = Object.keys(rows[0]) as Array<keyof typeof rows[0]>;
    const csvLines = [
      headers.map(escapeCsvField).join(','),
      ...rows.map((row) => headers.map((h) => escapeCsvField(row[h])).join(','))
    ];
    const csvContent = '\uFEFF' + csvLines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `candidates-${getLocalDateString()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${list.length} candidate${list.length === 1 ? '' : 's'} to CSV.`);
  };

  const handleExportExcel = () => {
    if (userRole !== 'admin') return;
    setExportMenuOpen(false);
    const list = getCandidatesForExport();
    if (list.length === 0) {
      showToast('No candidates to export.');
      return;
    }

    const rows = buildCandidateExportRows(list);
    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet['!cols'] = [
      { wch: 24 }, // Full Name
      { wch: 28 }, // Email
      { wch: 16 }, // Phone
      { wch: 16 }, // City
      { wch: 16 }, // State
      { wch: 14 }, // Country
      { wch: 20 }, // Department
      { wch: 24 }, // Job Title
      { wch: 12 }, // Seniority
      { wch: 12 }, // Total Experience (Years)
      { wch: 24 }, // Current Employer
      { wch: 16 }, // Notice Period
      { wch: 16 }, // Expected Salary
      { wch: 14 }, // Availability
      { wch: 36 }, // Skills
      { wch: 28 }, // Tools
      { wch: 24 }, // Certifications
      { wch: 24 }, // Highest Education
      { wch: 14 }, // Status
      { wch: 22 }, // Tags
      { wch: 14 }  // Date Added
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Candidates');
    XLSX.writeFile(workbook, `candidates-${getLocalDateString()}.xlsx`);
    showToast(`Exported ${list.length} candidate${list.length === 1 ? '' : 's'} to Excel.`);
  };

  const exportTargetCount = selectedIds.length > 0 ? getCandidatesForExport().length : filtered.length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h3 className="text-xl font-bold text-slate-950 dark:text-white">All Candidate Vault</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Browse, filter, and manage all parsed candidate resumes across your recruitment team.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {userRole === 'admin' && (
            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setExportMenuOpen((prev) => !prev)}
                disabled={exportTargetCount === 0}
                className="px-4 py-2.5 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 font-bold rounded-xl text-xs shadow-xs hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-all flex items-center space-x-2 disabled:opacity-50"
              >
                <Download className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                <span>Export CSV</span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${exportMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {exportMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg py-1.5 z-30">
                  <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {selectedIds.length > 0
                      ? `Exporting ${exportTargetCount} selected candidate${exportTargetCount === 1 ? '' : 's'}`
                      : `Exporting ${exportTargetCount} filtered candidate${exportTargetCount === 1 ? '' : 's'}`}
                  </div>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center space-x-2.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Export CSV (.csv)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportExcel}
                    className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center space-x-2.5 transition-colors"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Export Excel (.xlsx)</span>
                  </button>
                </div>
              )}
            </div>
          )}
          <button
            onClick={onNavigateAdd}
            className="px-4 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/20 hover:bg-blue-700 transition-all flex items-center space-x-2 shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add New Candidate</span>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        {/* Gemini Natural-Language Search Bar */}
        <form onSubmit={handleNaturalLanguageSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Sparkles className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-600 dark:text-blue-400" />
            <input
              type="text"
              value={nlQuery}
              onChange={(e) => setNlQuery(e.target.value)}
              placeholder='Natural-language AI search: e.g. "accounts executive in Mumbai with Tally and 3+ years"'
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-blue-200 dark:border-blue-900/70 bg-blue-50/40 dark:bg-blue-950/20 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="submit"
            disabled={nlLoading || !nlQuery.trim()}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-sm shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center space-x-1.5 shrink-0 transition-all"
          >
            {nlLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{nlLoading ? 'Filtering...' : 'AI Search'}</span>
          </button>
        </form>

        {nlExplanation && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs text-blue-800 dark:text-blue-200">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="font-medium">{nlExplanation}</span>
            </div>
            <button
              type="button"
              onClick={handleClearAllFilters}
              className="text-[11px] font-bold text-blue-700 dark:text-blue-300 hover:underline shrink-0"
            >
              Reset
            </button>
          </div>
        )}

        {/* Standard Search & Filter Controls */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setActiveSavedFilterId(null); }}
                placeholder="Quick keyword search (name, email, phone, skill, tool, company)..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={cityFilter}
                onChange={(e) => { setCityFilter(e.target.value); setActiveSavedFilterId(null); }}
                placeholder="City (e.g. Mumbai)"
                className="w-36 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />

              <input
                type="number"
                min="0"
                max="50"
                value={minExpFilter}
                onChange={(e) => { setMinExpFilter(e.target.value); setActiveSavedFilterId(null); }}
                placeholder="Min yrs"
                className="w-24 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                title="Minimum experience in years"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedDept}
              onChange={(e) => { setSelectedDept(e.target.value); setActiveSavedFilterId(null); }}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="all">All Departments</option>
              <option value="IT">IT</option>
              <option value="Sales">Sales</option>
              <option value="Marketing">Marketing</option>
              <option value="HR">HR</option>
              <option value="Accounts & Finance">Accounts & Finance</option>
              <option value="Operations">Operations</option>
              <option value="Admin">Admin</option>
              <option value="Legal">Legal</option>
              <option value="Engineering">Engineering</option>
              <option value="Customer Support">Customer Support</option>
              <option value="Other">Other</option>
            </select>

            <select
              value={selectedSeniority}
              onChange={(e) => { setSelectedSeniority(e.target.value); setActiveSavedFilterId(null); }}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="all">All Seniority</option>
              <option value="Fresher">Fresher</option>
              <option value="Junior">Junior</option>
              <option value="Mid">Mid</option>
              <option value="Senior">Senior</option>
              <option value="Manager">Manager</option>
              <option value="Director">Director</option>
            </select>

            <select
              value={selectedAvailability}
              onChange={(e) => { setSelectedAvailability(e.target.value); setActiveSavedFilterId(null); }}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="all">All Availability</option>
              <option value="Immediately">Immediately</option>
              <option value="15 days">15 days</option>
              <option value="30 days">30 days</option>
              <option value="60+ days">60+ days</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => { setSelectedStatus(e.target.value); setActiveSavedFilterId(null); }}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="New">New</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Interviewing">Interviewing</option>
              <option value="Offered">Offered</option>
              <option value="Hired">Hired</option>
              <option value="Rejected">Rejected</option>
            </select>

            <select
              value={selectedTag}
              onChange={(e) => { setSelectedTag(e.target.value); setActiveSavedFilterId(null); }}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="all">All Tags</option>
              <option value="Urgent">Urgent</option>
              <option value="Walk-in">Walk-in</option>
              <option value="Referral">Referral</option>
              {allTags.filter(t => !['Urgent', 'Walk-in', 'Referral'].includes(t)).map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center space-x-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

          {/* Active AI Keywords Chips */}
          {(aiKeywords.length > 0 || maxExpFilter !== '') && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active AI criteria:</span>
              {aiKeywords.map((kw, idx) => (
                <span
                  key={`${kw}-${idx}`}
                  className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 text-[11px] font-bold"
                >
                  <span>Keyword: {kw}</span>
                  <button
                    type="button"
                    onClick={() => setAiKeywords(aiKeywords.filter((_, i) => i !== idx))}
                    className="hover:text-red-500"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {maxExpFilter !== '' && (
                <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 text-[11px] font-bold">
                  <span>Max Exp: {maxExpFilter} yrs</span>
                  <button
                    type="button"
                    onClick={() => setMaxExpFilter('')}
                    className="hover:text-red-500"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Saved Filters Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center space-x-1 mr-1">
                <Bookmark className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Saved Filters:</span>
              </span>
              {savedFilters.length === 0 ? (
                <span className="text-[11px] text-slate-400 italic">None saved yet</span>
              ) : (
                savedFilters.map((sf) => {
                  const isActive = activeSavedFilterId === sf.id;
                  return (
                    <div
                      key={sf.id}
                      className={`inline-flex items-center rounded-lg border text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleApplySavedFilter(sf)}
                        className="px-2.5 py-1 text-left"
                      >
                        {sf.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (activeSavedFilterId === sf.id) setActiveSavedFilterId(null);
                          onDeleteSavedFilter(sf.id);
                        }}
                        className={`pr-2 pl-0.5 py-1 ${
                          isActive ? 'text-blue-100 hover:text-white' : 'text-slate-400 hover:text-red-500'
                        }`}
                        title="Delete saved filter"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div>
              {showSaveFilterForm ? (
                <form onSubmit={handleSubmitSaveFilter} className="flex items-center space-x-1.5">
                  <input
                    type="text"
                    value={saveFilterName}
                    onChange={(e) => setSaveFilterName(e.target.value)}
                    placeholder="Filter name (e.g. Mumbai Tally 3+)"
                    className="px-2.5 py-1.5 rounded-lg border border-blue-500 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none w-52"
                    autoFocus
                    required
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowSaveFilterForm(false); setSaveFilterName(''); }}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSaveFilterForm(true)}
                  disabled={!hasActiveFilters}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-500 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 flex items-center space-x-1.5 transition-all"
                  title={hasActiveFilters ? 'Save current filter combination' : 'Apply at least one filter to save'}
                >
                  <Plus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Save Current Filter</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50 dark:bg-blue-950/40 p-3 rounded-xl border border-blue-200 dark:border-blue-900 animate-fade-in">
            <span className="text-xs font-bold text-blue-800 dark:text-blue-300 px-2">{selectedIds.length} candidate{selectedIds.length === 1 ? '' : 's'} selected</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  const chosen = candidates.filter((c) => selectedIds.includes(c.id));
                  if (chosen.length > 0) onShareCandidates(chosen);
                }}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs shadow-sm flex items-center space-x-1.5 transition-all"
                title="Export selected candidates as a client-safe PDF or Excel file (hides phone & email)"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share with Client (PDF / Excel)</span>
              </button>
              <button
                onClick={() => setBulkStatusModal(true)}
                className="px-3 py-1.5 bg-blue-600 text-white font-bold rounded-lg text-xs shadow-sm hover:bg-blue-700"
              >
                Change Status
              </button>
              <button
                onClick={() => setBulkTagModal(true)}
                className="px-3 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold rounded-lg text-xs hover:bg-slate-300"
              >
                Add Tag
              </button>
              {userRole === 'admin' && (
                <button
                  onClick={handleBulkDelete}
                  className="px-3 py-1.5 bg-red-600 text-white font-bold rounded-lg text-xs shadow-sm hover:bg-red-700"
                >
                  Delete Selected
                </button>
              )}
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-3 w-10">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={handleSelectAll}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="py-3 px-3">Candidate</th>
                <th className="py-3 px-3">Department & Role</th>
                <th className="py-3 px-3">Experience & Notice</th>
                <th className="py-3 px-3">Skills</th>
                <th className="py-3 px-3">Status & Tags</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    No candidates found matching filters.
                  </td>
                </tr>
              ) : (
                filtered.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(c.id)}
                        onChange={() => handleToggleSelect(c.id)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="py-3.5 px-3 max-w-[200px]">
                      <div className="font-bold text-slate-950 dark:text-white truncate cursor-pointer hover:text-blue-600" onClick={() => onView(c)}>
                        {c.full_name || 'Unnamed'}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 truncate">{c.email || c.phone || 'No contact'}</div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{c.job_title || 'General'}</div>
                      <div className="text-slate-500 dark:text-slate-400">{c.department || 'IT'} • {c.seniority || 'Mid'}</div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-medium text-slate-800 dark:text-slate-200">{c.total_experience_years !== null ? `${c.total_experience_years} yrs` : 'N/A'}</div>
                      {(() => {
                        const avail = getEffectiveAvailability(c);
                        if (!avail) {
                          return <div className="text-slate-500 dark:text-slate-400">{c.notice_period || 'Not specified'}</div>;
                        }
                        const badgeClass =
                          avail === 'Immediately'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : avail === '15 days'
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                            : avail === '30 days'
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
                        return (
                          <span className={`inline-block mt-0.5 text-[10px] px-1.5 py-0.5 rounded font-bold ${badgeClass}`}>
                            {avail}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="py-3.5 px-3 max-w-[180px]">
                      <div className="flex flex-wrap gap-1">
                        {(c.skills || []).slice(0, 3).map((s, idx) => (
                          <span key={idx} className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded text-[10px] font-medium truncate max-w-[90px]">
                            {s}
                          </span>
                        ))}
                        {(c.skills || []).length > 3 && (
                          <span className="text-[10px] text-slate-400 font-bold self-center">+{(c.skills || []).length - 3}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="space-y-1">
                        <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          c.status === 'Hired' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' :
                          c.status === 'Interviewing' ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300' :
                          c.status === 'Shortlisted' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' :
                          c.status === 'Rejected' ? 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300' :
                          'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}>
                          {c.status || 'New'}
                        </span>
                        {c.tags && c.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {c.tags.map((t, idx) => (
                              <span key={idx} className="text-[9px] px-1.5 py-0.2 bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-300 rounded font-semibold border border-purple-200 dark:border-purple-900">
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          onClick={() => onView(c)}
                          className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 hover:bg-blue-100 transition-all"
                          title="View Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onShareCandidates([c])}
                          className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 transition-all"
                          title="Share with Client (1-Page PDF)"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                        {userRole === 'admin' && (
                          <button
                            onClick={() => {
                              if (window.confirm(`Are you sure you want to delete ${c.full_name}?`)) {
                                onDelete(c.id);
                              }
                            }}
                            className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-100 transition-all"
                            title="Delete Candidate"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {bulkStatusModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4 border border-slate-200 dark:border-slate-800">
            <h4 className="font-bold text-base text-slate-950 dark:text-white">Change Status for {selectedIds.length} Candidates</h4>
            <select
              value={bulkStatusValue}
              onChange={(e) => setBulkStatusValue(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="New">New</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Interviewing">Interviewing</option>
              <option value="Offered">Offered</option>
              <option value="Hired">Hired</option>
              <option value="Rejected">Rejected</option>
            </select>
            <div className="flex space-x-2 pt-2">
              <button onClick={() => setBulkStatusModal(false)} className="flex-1 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs">Cancel</button>
              <button onClick={handleBulkStatusApply} className="flex-1 py-2 bg-blue-600 text-white font-bold rounded-xl text-xs shadow-md">Apply Status</button>
            </div>
          </div>
        </div>
      )}

      {bulkTagModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4 border border-slate-200 dark:border-slate-800">
            <h4 className="font-bold text-base text-slate-950 dark:text-white">Add Tag to {selectedIds.length} Candidates</h4>
            <div className="space-y-2">
              <input
                type="text"
                value={bulkTagValue}
                onChange={(e) => setBulkTagValue(e.target.value)}
                placeholder="e.g. Urgent, Walk-in, Referral"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-200"
              />
              <div className="flex flex-wrap gap-1 pt-1">
                {['Urgent', 'Walk-in', 'Referral'].map(sugg => (
                  <button key={sugg} type="button" onClick={() => setBulkTagValue(sugg)} className="px-2 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded text-xs font-semibold text-slate-700 dark:text-slate-300">
                    +{sugg}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex space-x-2 pt-2">
              <button onClick={() => setBulkTagModal(false)} className="flex-1 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs">Cancel</button>
              <button onClick={handleBulkTagApply} className="flex-1 py-2 bg-blue-600 text-white font-bold rounded-xl text-xs shadow-md">Add Tag</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TeamManagementView({ teamMembers, invites, userRole, currentUserEmail, onAddMember, onRemoveMember, onRemoveInvite, onResendInvite, onCopyLink, onWhatsApp, onUpdateRole }: any) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'recruiter'>('recruiter');
  const [loading, setLoading] = useState(false);

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setLoading(true);
    try {
      await onAddMember(inviteEmail, inviteRole);
      setInviteEmail('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-slate-950 dark:text-white">Team & Staff Management</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              All staff in your team share the same candidate vault and recruitment pipelines in real-time.
            </p>
          </div>
          <span className={`text-xs px-3 py-1 rounded-full font-bold ${userRole === 'admin' ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'}`}>
            Role: {userRole === 'admin' ? 'Administrator' : 'Recruiter'}
          </span>
        </div>

        {userRole === 'admin' && (
          <form onSubmit={handleInviteSubmit} className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
            <h4 className="font-bold text-sm text-slate-950 dark:text-white flex items-center space-x-2">
              <UserPlus className="w-4 h-4 text-blue-600" />
              <span>Invite New Staff Member</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colleague@intakex.in"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  <option value="recruiter">Recruiter</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading || !inviteEmail.trim()}
              className="px-5 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/20 hover:bg-blue-700 transition-all flex items-center space-x-2 disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
              <span>Send Email Invite & WhatsApp Link</span>
            </button>
          </form>
        )}

        <div className="space-y-4">
          <h4 className="font-bold text-base text-slate-950 dark:text-white">Active Team Members ({teamMembers.length})</h4>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            {teamMembers.map((m: any) => (
              <div key={m.id || m.uid} className="p-4 flex items-center justify-between bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                    {m.displayName ? m.displayName.charAt(0).toUpperCase() : (m.email ? m.email.charAt(0).toUpperCase() : 'U')}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-slate-950 dark:text-white truncate">{m.displayName || m.email?.split('@')[0]}</span>
                      {m.email === currentUserEmail && (
                        <span className="text-[10px] px-1.5 py-0.2 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-300 rounded font-bold">You</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{m.email}</div>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${m.role === 'admin' ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'}`}>
                    {m.role === 'admin' ? 'Admin' : 'Recruiter'}
                  </span>
                  {userRole === 'admin' && m.email !== currentUserEmail && (
                    <div className="flex items-center space-x-2">
                      <select
                        value={m.role}
                        onChange={(e) => onUpdateRole(m.id || m.uid, e.target.value)}
                        className="text-xs px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold"
                      >
                        <option value="recruiter">Recruiter</option>
                        <option value="admin">Admin</option>
                      </select>
                      <button
                        onClick={() => onRemoveMember(m.id || m.uid)}
                        className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-100 transition-all"
                        title="Remove Staff"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {invites.filter((i: any) => i.status === 'pending').length > 0 && (
          <div className="space-y-4 pt-2">
            <h4 className="font-bold text-base text-slate-950 dark:text-white">Pending Invitations</h4>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              {invites.filter((i: any) => i.status === 'pending').map((inv: any) => (
                <div key={inv.id} className="p-4 flex items-center justify-between bg-white dark:bg-slate-950 gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-slate-950 dark:text-white truncate">{inv.email}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">Pending</span>
                    </div>
                    <div className="text-xs text-slate-500">Role: <span className="font-semibold">{inv.role}</span> • Invited by {inv.invitedBy}</div>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => onWhatsApp(inv)}
                      className="px-2.5 py-1.5 bg-emerald-600 text-white font-bold rounded-lg text-xs hover:bg-emerald-700 flex items-center space-x-1"
                      title="Share via WhatsApp"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">WhatsApp</span>
                    </button>
                    <button
                      onClick={() => onResendInvite(inv)}
                      className="px-2.5 py-1.5 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-bold rounded-lg text-xs hover:bg-blue-100"
                    >
                      Resend
                    </button>
                    <button
                      onClick={() => onCopyLink(inv)}
                      className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-lg text-xs hover:bg-slate-200"
                    >
                      Copy Link
                    </button>
                    {userRole === 'admin' && (
                      <button
                        onClick={() => onRemoveInvite(inv.id)}
                        className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-100"
                        title="Cancel Invite"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ClientsView({ clients, openings, candidates, pipelineEntries, onAddClient, onDeleteClient, userRole, showToast }: any) {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    company_name: '',
    contact_person: '',
    phone: '',
    email: '',
    city: '',
    industry: 'IT & Software'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company_name.trim()) return;
    onAddClient(form);
    setForm({ company_name: '', contact_person: '', phone: '', email: '', city: '', industry: 'IT & Software' });
    setShowModal(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h3 className="text-xl font-bold text-slate-950 dark:text-white">Client Portfolio & Companies</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage client companies you recruit for, tracking active job openings and successful candidate placements.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/20 hover:bg-blue-700 transition-all flex items-center space-x-2 shrink-0"
        >
          <Building2 className="w-4 h-4" />
          <span>Add New Client</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {clients.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-500 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            No clients added yet. Click "Add New Client" to get started.
          </div>
        ) : (
          clients.map((client: Client) => {
            const clientOpenings = openings.filter((o: JobOpening) => o.clientId === client.id);
            const openingsCount = clientOpenings.length;
            const clientOpeningIds = new Set(clientOpenings.map((o: JobOpening) => o.id));
            const pipelinePlaced = (pipelineEntries || []).filter(
              (p: PipelineEntry) => clientOpeningIds.has(p.openingId) && p.stage === 'Placed'
            ).length;
            const placementsCount = pipelinePlaced > 0
              ? pipelinePlaced
              : candidates.filter((c: Candidate) =>
                  (c.status === 'Hired' || c.status === 'Offered') &&
                  clientOpenings.some((o: JobOpening) => c.job_title?.toLowerCase().includes(o.title.toLowerCase()) || c.department === o.department)
                ).length;

            return (
              <div key={client.id} className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-base text-slate-950 dark:text-white">{client.company_name}</h4>
                      <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold">{client.industry} • {client.city || 'India'}</p>
                    </div>
                    {userRole === 'admin' && (
                      <button
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to delete client ${client.company_name}?`)) {
                            onDeleteClient(client.id);
                          }
                        }}
                        className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-100"
                        title="Delete Client"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-400">Contact:</span>
                      <span>{client.contact_person || 'Not specified'}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{client.phone || 'N/A'}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{client.email || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl text-center">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Openings</span>
                    <span className="text-xl font-extrabold text-blue-600">{openingsCount}</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl text-center">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Placements</span>
                    <span className="text-xl font-extrabold text-emerald-600">{placementsCount}</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 md:p-8 shadow-2xl space-y-5 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-lg text-slate-950 dark:text-white">Add New Client Company</h4>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Company Name *</label>
                <input
                  type="text"
                  required
                  value={form.company_name}
                  onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                  placeholder="Infosys / Tech Mahindra"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Contact Person</label>
                  <input
                    type="text"
                    value={form.contact_person}
                    onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
                    placeholder="Amit Kumar"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Industry</label>
                  <input
                    type="text"
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                    placeholder="IT & Software"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Phone</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+919876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Bengaluru"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="hr@company.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
              <div className="flex space-x-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 font-bold rounded-xl text-xs">Cancel</button>
                <button type="submit" className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-xl text-xs shadow-md">Save Client</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function JobOpeningsView({ openings, clients, candidates, pipelineEntries, onAddOpening, onDeleteOpening, onUpdateStatus, onAddToPipeline, onOpenBoard, onViewCandidate, showToast }: any) {
  const [showModal, setShowModal] = useState(false);
  const [matchModalOpening, setMatchModalOpening] = useState<JobOpening | null>(null);
  const [matchResults, setMatchResults] = useState<any[] | null>(null);
  const [matchingLoading, setMatchingLoading] = useState(false);

  const [form, setForm] = useState({
    clientId: clients[0]?.id || '',
    title: '',
    department: 'IT',
    city: 'Bengaluru',
    salary_range: '₹15L - ₹25L',
    experience_required: '3-6 years',
    vacancies: 2,
    status: 'Open' as 'Open' | 'On hold' | 'Closed'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.clientId) {
      showToast('Please select a client and enter a job title.');
      return;
    }
    onAddOpening(form);
    setForm({
      clientId: clients[0]?.id || '',
      title: '',
      department: 'IT',
      city: 'Bengaluru',
      salary_range: '₹15L - ₹25L',
      experience_required: '3-6 years',
      vacancies: 2,
      status: 'Open'
    });
    setShowModal(false);
  };

  const handleFindMatches = async (opening: JobOpening) => {
    setMatchModalOpening(opening);
    setMatchResults(null);
    setMatchingLoading(true);
    try {
      const jobDesc = `Job Title: ${opening.title}, Department: ${opening.department}, Location: ${opening.city}, Experience: ${opening.experience_required}, Salary: ${opening.salary_range}`;
      const slimCandidates = candidates.map((c: Candidate) => ({
        id: c.id,
        full_name: c.full_name,
        job_title: c.job_title,
        department: c.department,
        seniority: c.seniority,
        total_experience_years: c.total_experience_years,
        skills: c.skills,
        summary: c.summary
      }));
      const res = await fetch('/api/match-job', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobDescription: jobDesc, candidates: slimCandidates })
      });
      const data = await parseApiJsonResponse(res, 'Failed to match candidates.');
      setMatchResults(data);
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Error running AI match.');
    } finally {
      setMatchingLoading(false);
    }
  };

  const handleAddMatchToPipeline = async (cand: Candidate, opening: JobOpening, matchScore?: number, matchReason?: string) => {
    await onAddToPipeline(opening.id, cand.id, 'Shortlisted', matchScore, matchReason);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h3 className="text-xl font-bold text-slate-950 dark:text-white">Job Openings & Placement Pipeline</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Create and manage job openings linked to client companies, find AI matches, and move candidates into pipeline.
          </p>
        </div>
        <button
          onClick={() => {
            if (clients.length === 0) {
              showToast('Please add a client first before creating job openings.');
              return;
            }
            setShowModal(true);
          }}
          className="px-4 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/20 hover:bg-blue-700 transition-all flex items-center space-x-2 shrink-0"
        >
          <Briefcase className="w-4 h-4" />
          <span>Create Opening</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {openings.length === 0 ? (
          <div className="py-16 text-center text-slate-500 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            No job openings created yet.
          </div>
        ) : (
          openings.map((opening: JobOpening) => {
            const client = clients.find((cl: Client) => cl.id === opening.clientId);
            return (
              <div key={opening.id} className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex items-center space-x-3">
                    <h4 className="font-bold text-base text-slate-950 dark:text-white truncate">{opening.title}</h4>
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                      opening.status === 'Open' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' :
                      opening.status === 'On hold' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300' :
                      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}>
                      {opening.status}
                    </span>
                  </div>
                  <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold">
                    Client: {client ? client.company_name : 'Unknown Client'} • {opening.department} • {opening.city}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
                    <span>Salary: <strong className="text-slate-800 dark:text-slate-200">{opening.salary_range}</strong></span>
                    <span>Experience: <strong className="text-slate-800 dark:text-slate-200">{opening.experience_required}</strong></span>
                    <span>Vacancies: <strong className="text-slate-800 dark:text-slate-200">{opening.vacancies}</strong></span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={opening.status}
                    onChange={(e) => onUpdateStatus(opening.id, e.target.value)}
                    className="text-xs px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    <option value="Open">Open</option>
                    <option value="On hold">On hold</option>
                    <option value="Closed">Closed</option>
                  </select>

                  <button
                    onClick={() => onOpenBoard(opening.id)}
                    className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold rounded-xl text-xs hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center space-x-1.5"
                  >
                    <Columns3 className="w-3.5 h-3.5" />
                    <span>Pipeline ({(pipelineEntries || []).filter((p: PipelineEntry) => p.openingId === opening.id).length})</span>
                  </button>

                  <button
                    onClick={() => handleFindMatches(opening)}
                    className="px-3.5 py-2 bg-blue-600 text-white font-bold rounded-xl text-xs shadow-sm hover:bg-blue-700 flex items-center space-x-1.5"
                  >
                    <Target className="w-3.5 h-3.5" />
                    <span>Find Matches</span>
                  </button>

                  <button
                    onClick={() => {
                      if (window.confirm('Delete this job opening?')) {
                        onDeleteOpening(opening.id);
                      }
                    }}
                    className="p-2 bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100"
                    title="Delete Opening"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 md:p-8 shadow-2xl space-y-5 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-lg text-slate-950 dark:text-white">Create Job Opening</h4>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Client Company *</label>
                <select
                  value={form.clientId}
                  onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold"
                >
                  {clients.map((cl: Client) => (
                    <option key={cl.id} value={cl.id}>{cl.company_name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Job Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Senior Full Stack Engineer"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Department</label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold"
                  >
                    <option value="IT">IT</option>
                    <option value="Sales">Sales</option>
                    <option value="Marketing">Marketing</option>
                    <option value="HR">HR</option>
                    <option value="Accounts & Finance">Accounts & Finance</option>
                    <option value="Operations">Operations</option>
                    <option value="Admin">Admin</option>
                    <option value="Legal">Legal</option>
                    <option value="Engineering">Engineering</option>
                    <option value="Customer Support">Customer Support</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Bengaluru"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Salary Range</label>
                  <input
                    type="text"
                    value={form.salary_range}
                    onChange={(e) => setForm({ ...form, salary_range: e.target.value })}
                    placeholder="₹15L - ₹25L"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Experience Req.</label>
                  <input
                    type="text"
                    value={form.experience_required}
                    onChange={(e) => setForm({ ...form, experience_required: e.target.value })}
                    placeholder="3-6 years"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Vacancies</label>
                  <input
                    type="number"
                    min="1"
                    value={form.vacancies}
                    onChange={(e) => setForm({ ...form, vacancies: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold"
                  >
                    <option value="Open">Open</option>
                    <option value="On hold">On hold</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="flex space-x-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 font-bold rounded-xl text-xs">Cancel</button>
                <button type="submit" className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-xl text-xs shadow-md">Create Opening</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {matchModalOpening && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl p-6 md:p-8 space-y-6 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h4 className="font-extrabold text-lg text-slate-950 dark:text-white">AI Candidate Matches for "{matchModalOpening.title}"</h4>
                <p className="text-xs text-slate-500 mt-0.5">Ranked by Gemini AI based on vault candidates.</p>
              </div>
              <button onClick={() => setMatchModalOpening(null)} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl"><X className="w-5 h-5" /></button>
            </div>

            {matchingLoading ? (
              <div className="py-16 flex flex-col items-center justify-center space-y-3">
                <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
                <p className="text-sm font-semibold text-slate-500">Evaluating candidates with Gemini AI...</p>
              </div>
            ) : matchResults ? (
              <div className="space-y-3">
                {matchResults
                  .sort((a: any, b: any) => b.score - a.score)
                  .map((m: any) => {
                    const cand = candidates.find((c: Candidate) => c.id === m.candidate_id);
                    if (!cand) return null;
                    const existingPipelineEntry = (pipelineEntries || []).find(
                      (p: PipelineEntry) => p.openingId === matchModalOpening.id && p.candidateId === cand.id
                    );
                    return (
                      <div key={cand.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center space-x-3">
                            <span onClick={() => onViewCandidate(cand)} className="font-bold text-sm text-slate-950 dark:text-white hover:text-blue-600 cursor-pointer truncate">
                              {cand.full_name}
                            </span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              m.score >= 80 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' :
                              m.score >= 60 ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' :
                              'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                            }`}>
                              Score: {m.score}%
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{m.reason}</p>
                          <p className="text-[11px] text-slate-400">{cand.job_title || 'General'} • {cand.total_experience_years !== null ? `${cand.total_experience_years} yrs exp` : ''}</p>
                        </div>
                        {existingPipelineEntry ? (
                          <button
                            onClick={() => {
                              setMatchModalOpening(null);
                              onOpenBoard(matchModalOpening.id);
                            }}
                            className="px-3.5 py-2 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold rounded-xl text-xs border border-blue-200 dark:border-blue-800 shrink-0"
                          >
                            In Pipeline ({existingPipelineEntry.stage})
                          </button>
                        ) : (
                          <button
                            onClick={() => handleAddMatchToPipeline(cand, matchModalOpening, m.score, m.reason)}
                            className="px-3.5 py-2 bg-emerald-600 text-white font-bold rounded-xl text-xs shadow-sm hover:bg-emerald-700 shrink-0"
                          >
                            Add to Pipeline
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}