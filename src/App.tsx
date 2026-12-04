import React, { useState, useEffect } from 'react';
import mammoth from 'mammoth';
import { auth, googleProvider, db, storage, ref, uploadBytes, getDownloadURL, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut, onAuthStateChanged, updateProfile, sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink, User } from './firebase';
import { collection, doc, setDoc, deleteDoc, onSnapshot, getDoc, getDocs } from 'firebase/firestore';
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
  Target,
  Sun,
  Moon,
  Menu,
  X,
  Lock,
  LogOut,
  UserCheck,
  Play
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
  // Firebase Auth state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authInitializing, setAuthInitializing] = useState(true);

  // Auth screen state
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

  // Dark mode state
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('intakex_dark') === 'true' || localStorage.getItem('talentvault_dark') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('intakex_dark', String(darkMode));
  }, [darkMode]);

  const [activeTab, setActiveTab] = useState<'dashboard' | 'add' | 'bulk' | 'all' | 'match' | 'team'>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // User roles and team sync under /teams/default-team
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [userRole, setUserRole] = useState<'admin' | 'recruiter'>('admin');
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [invites, setInvites] = useState<any[]>([]);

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
    if (!firebaseUser) {
      setCandidates([]);
      setUserRole('admin');
      setTeamMembers([]);
      setInvites([]);
      return;
    }

    const userId = firebaseUser.uid;
    const userDocRef = doc(db, 'users', userId);
    const memberDocRef = doc(db, 'teams', 'default-team', 'members', userId);
    const membersColRef = collection(db, 'teams', 'default-team', 'members');
    const invitesColRef = collection(db, 'teams', 'default-team', 'invites');

    (async () => {
      try {
        const userSnap = await getDoc(userDocRef);
        let role: 'admin' | 'recruiter' = 'admin';

        const userEmail = (firebaseUser.email || '').toLowerCase();
        const invitesSnap = await getDocs(invitesColRef);
        let matchedInviteId: string | null = null;
        let invitedRole: 'admin' | 'recruiter' | null = null;

        invitesSnap.forEach(invDoc => {
          const invData = invDoc.data();
          if (invData.email && invData.email.toLowerCase() === userEmail && invData.status === 'pending') {
            invitedRole = invData.role || 'recruiter';
            matchedInviteId = invDoc.id;
          }
        });

        if (userSnap.exists()) {
          role = userSnap.data().role || 'admin';
        } else {
          if (invitedRole) {
            role = invitedRole;
          } else {
            const membersSnap = await getDocs(membersColRef);
            if (membersSnap.size > 0) {
              role = 'recruiter';
            } else {
              role = 'admin'; // First account created becomes Admin
            }
          }

          const userData = {
            uid: userId,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Staff Member',
            role,
            teamId: 'default-team',
            createdAt: new Date().toISOString()
          };

          await setDoc(userDocRef, userData);
          await setDoc(memberDocRef, userData);

          if (matchedInviteId) {
            await setDoc(doc(db, 'teams', 'default-team', 'invites', matchedInviteId), { status: 'accepted' }, { merge: true });
          }
        }

        setUserRole(role);
      } catch (err) {
        console.error('Error initializing user role:', err);
      }
    })();

    const unsubscribeMembers = onSnapshot(membersColRef, (snapshot) => {
      const members: any[] = [];
      snapshot.forEach(docSnap => {
        members.push({ id: docSnap.id, ...docSnap.data() });
      });
      setTeamMembers(members);
    });

    const unsubscribeInvites = onSnapshot(invitesColRef, (snapshot) => {
      const invs: any[] = [];
      snapshot.forEach(docSnap => {
        invs.push({ id: docSnap.id, ...docSnap.data() });
      });
      setInvites(invs);
    });

    const candidatesColRef = collection(db, 'teams', 'default-team', 'candidates');

    // One-time migration from localStorage / old paths
    const migrationKey = `intakex_team_migrated_${userId}`;
    if (!localStorage.getItem(migrationKey)) {
      const localDataStr = localStorage.getItem('intakex_candidates') || localStorage.getItem('talentvault_candidates') || localStorage.getItem('candidates');
      if (localDataStr) {
        try {
          const localCands: Candidate[] = JSON.parse(localDataStr);
          if (Array.isArray(localCands) && localCands.length > 0) {
            (async () => {
              for (const c of localCands) {
                const toSave = { ...c, userId: c.userId || userId };
                await setDoc(doc(db, 'teams', 'default-team', 'candidates', c.id || `cand-${Date.now()}`), toSave);
              }
              localStorage.setItem(migrationKey, 'true');
              showToast(`Migrated ${localCands.length} candidates to Team database!`);
            })();
          } else {
            localStorage.setItem(migrationKey, 'true');
          }
        } catch (e) {
          console.error('Migration error:', e);
          localStorage.setItem(migrationKey, 'true');
        }
      } else {
        localStorage.setItem(migrationKey, 'true');
      }
    }

    const unsubscribeCandidates = onSnapshot(candidatesColRef, (snapshot) => {
      const loaded: Candidate[] = [];
      snapshot.forEach((docSnap) => {
        loaded.push({ id: docSnap.id, ...docSnap.data() } as Candidate);
      });
      loaded.sort((a, b) => new Date(b.parsed_at).getTime() - new Date(a.parsed_at).getTime());
      setCandidates(loaded);
    }, (err) => {
      console.error('Firestore candidates error:', err);
    });

    return () => {
      unsubscribeMembers();
      unsubscribeCandidates();
    };
  }, [firebaseUser]);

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
    if (!userId) return;

    const duplicate = candidates.find(c => {
      const emailMatch = newCandidate.email && c.email && c.email.toLowerCase() === newCandidate.email.toLowerCase();
      const phoneMatch = newCandidate.phone && c.phone && c.phone.replace(/[^0-9]/g, '') === newCandidate.phone.replace(/[^0-9]/g, '');
      return emailMatch || phoneMatch;
    });

    if (duplicate) {
      setPendingCandidate(newCandidate);
      setDuplicateMatch(duplicate);
    } else {
      const candidateToSave = { ...newCandidate, status: newCandidate.status || 'New', notes: newCandidate.notes || '', userId };
      try {
        await setDoc(doc(db, 'teams', 'default-team', 'candidates', candidateToSave.id), candidateToSave);
        showToast(`Successfully saved ${candidateToSave.full_name || 'Candidate'} to vault!`);
        setActiveTab('all');
      } catch (err: any) {
        console.error(err);
        showToast('Error saving candidate to database.');
      }
    }
  };

  const handleMergeDuplicate = async () => {
    const userId = firebaseUser?.uid;
    if (!userId || !pendingCandidate || !duplicateMatch) return;
    const merged = {
      ...duplicateMatch,
      ...pendingCandidate,
      id: duplicateMatch.id,
      notes: duplicateMatch.notes || pendingCandidate.notes,
      userId
    };
    try {
      await setDoc(doc(db, 'teams', 'default-team', 'candidates', merged.id), merged);
      showToast(`Merged duplicate profile for ${pendingCandidate.full_name}!`);
      setPendingCandidate(null);
      setDuplicateMatch(null);
      setActiveTab('all');
    } catch (err: any) {
      console.error(err);
      showToast('Error merging duplicate candidate.');
    }
  };

  const handleSkipDuplicate = () => {
    showToast(`Skipped duplicate candidate.`);
    setPendingCandidate(null);
    setDuplicateMatch(null);
  };

  const handleDeleteCandidate = async (id: string) => {
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can delete candidates.');
      return;
    }
    const userId = firebaseUser?.uid;
    if (!userId) return;
    try {
      await deleteDoc(doc(db, 'teams', 'default-team', 'candidates', id));
      showToast('Candidate deleted from vault.');
    } catch (err: any) {
      console.error(err);
      showToast('Error deleting candidate.');
    }
  };

  const handleUpdateCandidate = async (updated: Candidate) => {
    const userId = firebaseUser?.uid;
    if (!userId) return;
    try {
      await setDoc(doc(db, 'teams', 'default-team', 'candidates', updated.id), { ...updated, userId }, { merge: true });
      setSelectedCandidate(updated);
      showToast(`Updated profile for ${updated.full_name || 'Candidate'}`);
    } catch (err: any) {
      console.error(err);
      showToast('Error updating candidate.');
    }
  };

  const handleAddStaffMember = async (email: string, role: 'admin' | 'recruiter') => {
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can invite staff.');
      return;
    }
    try {
      const cleanEmail = email.trim().toLowerCase();
      const inviteId = `invite-${Date.now()}`;
      const inviteData = {
        id: inviteId,
        email: cleanEmail,
        role,
        invitedBy: firebaseUser?.email || 'Admin',
        createdAt: new Date().toISOString(),
        status: 'pending'
      };
      await setDoc(doc(db, 'teams', 'default-team', 'invites', inviteId), inviteData);

      const actionCodeSettings = {
        url: window.location.origin,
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
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can resend invites.');
      return;
    }
    try {
      const actionCodeSettings = {
        url: window.location.origin,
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
    const inviteLink = `${window.location.origin}?email=${encodeURIComponent(inv.email)}`;
    navigator.clipboard.writeText(inviteLink);
    showToast(`Invite link copied to clipboard for ${inv.email}!`);
  };

  const handleShareWhatsApp = (inv: any) => {
    const inviteLink = `${window.location.origin}?email=${encodeURIComponent(inv.email)}`;
    const roleName = inv.role === 'admin' ? 'Admin' : 'Recruiter';
    const message = `Hi, you have been invited to join InTakeX as ${roleName}. Open ${inviteLink} and sign in with ${inv.email}.`;
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleRemoveInvite = async (inviteId: string) => {
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can remove invites.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'teams', 'default-team', 'invites', inviteId));
      showToast('Invite removed successfully.');
    } catch (e: any) {
      console.error(e);
      showToast('Error removing invite.');
    }
  };

  const handleRemoveStaffMember = async (uid: string) => {
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can remove staff.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'teams', 'default-team', 'members', uid));
      showToast('Staff member removed from team.');
    } catch (e: any) {
      console.error(e);
      showToast('Error removing staff member.');
    }
  };

  const handleUpdateStaffRole = async (uid: string, newRole: 'admin' | 'recruiter') => {
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can change staff roles.');
      return;
    }
    try {
      await setDoc(doc(db, 'teams', 'default-team', 'members', uid), { role: newRole }, { merge: true });
      showToast(`Updated staff role to ${newRole === 'admin' ? 'Admin' : 'Recruiter'}.`);
    } catch (e: any) {
      console.error(e);
      showToast('Error updating staff role.');
    }
  };

  const handleNavigateWithFilter = (filter: { dept?: string; city?: string; seniority?: string; status?: string; newThisWeek?: boolean }) => {
    setInitialFilters(filter);
    setActiveTab('all');
  };

  if (authInitializing) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center font-sans">
        <div className="flex flex-col items-center space-y-4">
          <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
          <p className="text-sm font-medium text-slate-400">Loading InTakeX...</p>
        </div>
      </div>
    );
  }

  // If not authenticated, show Firebase login screen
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
              {authError.includes('already in use') && (
                <button
                  type="button"
                  onClick={() => { setAuthMode('login'); setAuthError(null); }}
                  className="font-bold underline ml-2 hover:text-red-900 dark:hover:text-red-200 shrink-0"
                >
                  Sign In
                </button>
              )}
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
              {authLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <UserCheck className="w-4 h-4" />
              )}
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

          <p className="text-[11px] text-center text-slate-400">
            Protected area. Authorized Indian recruitment staffing personnel only.
          </p>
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

      {/* Mobile Top Nav */}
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

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-4 space-y-2 z-40 shadow-xl animate-fade-in">
          <SidebarButton active={activeTab === 'dashboard'} onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }} icon={<LayoutDashboard className="w-5 h-5" />} label="Dashboard" />
          <SidebarButton active={activeTab === 'add'} onClick={() => { setActiveTab('add'); setMobileMenuOpen(false); }} icon={<UserPlus className="w-5 h-5" />} label="Add Candidate" />
          <SidebarButton active={activeTab === 'bulk'} onClick={() => { setActiveTab('bulk'); setMobileMenuOpen(false); }} icon={<UploadCloud className="w-5 h-5" />} label="Bulk Upload" />
          <SidebarButton active={activeTab === 'match'} onClick={() => { setActiveTab('match'); setMobileMenuOpen(false); }} icon={<Target className="w-5 h-5" />} label="Match Job" />
          <SidebarButton active={activeTab === 'all'} onClick={() => { setActiveTab('all'); setMobileMenuOpen(false); }} icon={<Users className="w-5 h-5" />} label="All Candidates" badge={candidates.length} />
          <SidebarButton active={activeTab === 'team'} onClick={() => { setActiveTab('team'); setMobileMenuOpen(false); }} icon={<ShieldCheck className="w-5 h-5" />} label="Team & Staff" badge={teamMembers.length} />
          
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center space-x-3 px-2 py-2">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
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
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {firebaseUser?.email || ''}
              </div>
            </div>
          </div>

          <button
            onClick={() => signOut(auth)}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all"
          >
            <LogOut className="w-5 h-5" />
            <span>Sign Out</span>
          </button>
        </div>
      )}

      {/* Desktop Sidebar */}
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
            <SidebarButton
              active={activeTab === 'team'}
              onClick={() => setActiveTab('team')}
              icon={<ShieldCheck className="w-5 h-5" />}
              label="Team & Staff"
              badge={teamMembers.length}
            />
          </nav>
        </div>

        <div className="p-4 space-y-3">
          <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/50 text-xs text-blue-900 dark:text-blue-200 space-y-2">
            <div className="flex items-center space-x-2 font-semibold">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>AI Parser Active</span>
            </div>
            <p className="text-blue-700 dark:text-blue-300 leading-relaxed">
              Powered by Gemini for automated resume extraction & Indian staffing categorization.
            </p>
          </div>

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
            onClick={() => signOut(auth)}
            className="w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl font-semibold text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="hidden md:flex h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 md:px-8 items-center justify-between shrink-0 sticky top-0 z-20">
          <div className="flex items-center space-x-3">
            <h2 className="text-xl font-bold text-slate-950 dark:text-white">
              {activeTab === 'dashboard' && 'Recruitment Dashboard'}
              {activeTab === 'add' && 'Add & Parse New Candidate'}
              {activeTab === 'bulk' && 'Bulk Resume Upload & Parsing'}
              {activeTab === 'match' && 'AI Job Description Matching'}
              {activeTab === 'all' && 'All Candidate Vault'}
              {activeTab === 'team' && 'Team & Staff Management'}
            </h2>
          </div>
          <div className="flex items-center space-x-4">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
              <span className="w-2 h-2 rounded-full bg-blue-600 mr-2 animate-pulse"></span>
              India Staffing Hub
            </span>
          </div>
        </header>

        <div className="p-4 sm:p-6 md:p-8 flex-1">
          {activeTab === 'dashboard' && (
            <DashboardView 
              candidates={candidates} 
              onNavigateFilter={handleNavigateWithFilter}
              onViewCandidate={(c) => setSelectedCandidate(c)} 
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}
          {activeTab === 'add' && (
            <AddCandidateView 
              onCandidateAdded={handleAttemptAddCandidate} 
            />
          )}
          {activeTab === 'bulk' && (
            <BulkUploadView 
              onCandidatesAdded={async (newCands) => {
                const userId = firebaseUser?.uid;
                if (!userId) return;
                try {
                  for (const c of newCands) {
                    const toSave = { ...c, status: 'New', notes: '', userId };
                    await setDoc(doc(db, 'teams', 'default-team', 'candidates', toSave.id), toSave);
                  }
                  showToast(`Successfully bulk imported ${newCands.length} candidates!`);
                  setActiveTab('all');
                } catch (e: any) {
                  console.error(e);
                  showToast('Error saving bulk imported candidates.');
                }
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
              onDelete={handleDeleteCandidate}
              onView={(c) => setSelectedCandidate(c)}
              onNavigateAdd={() => setActiveTab('add')}
              userRole={userRole}
              showToast={showToast}
            />
          )}
          {activeTab === 'team' && (
            <TeamManagementView 
              teamMembers={teamMembers} 
              invites={invites}
              userRole={userRole} 
              currentUserEmail={firebaseUser?.email || ''} 
              onAddMember={handleAddStaffMember} 
              onRemoveMember={handleRemoveStaffMember} 
              onRemoveInvite={handleRemoveInvite}
              onResendInvite={handleResendInvite}
              onCopyLink={handleCopyInviteLink}
              onWhatsApp={handleShareWhatsApp}
              onUpdateRole={handleUpdateStaffRole} 
            />
          )}
        </div>
      </main>

      {pendingCandidate && duplicateMatch && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-scale-up border border-slate-200 dark:border-slate-800">
            <div className="flex items-center space-x-3 text-amber-600">
              <AlertTriangle className="w-7 h-7" />
              <h3 className="text-lg font-bold text-slate-950 dark:text-white">Duplicate Candidate Detected</h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              A candidate with the same email (<span className="font-semibold text-slate-800 dark:text-slate-100">{pendingCandidate.email}</span>) or phone already exists in InTakeX as <span className="font-bold text-slate-900 dark:text-white">{duplicateMatch.full_name}</span>.
            </p>
            <div className="flex space-x-3 pt-2">
              <button
                onClick={handleSkipDuplicate}
                className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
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
          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
      }`}
    >
      <div className="flex items-center space-x-3">
        {icon}
        <span>{label}</span>
      </div>
      {badge !== undefined && (
        <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
          active ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
        }`}>
          {badge}
        </span>
      )}
    </button>
  );
}

// ----------------------------------------------------------------------
// MATCH JOB VIEW WITH EMPTY STATE & ERROR MESSAGE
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
      setError('No candidates in vault to match against. Please add candidates first.');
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
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-slate-950 dark:text-white">AI Job Description Matcher</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Paste a job description below. Gemini AI will score every candidate in your vault from 0 to 100.
            </p>
          </div>
          <button
            onClick={() => setJobDescription(sampleJD)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
          >
            Load Sample JD
          </button>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl flex items-center space-x-3 text-sm">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <textarea
          rows={6}
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste job description requirements, technical stack, experience, and responsibilities..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-sm bg-white dark:bg-slate-800 text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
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

      {/* Empty State if no results yet */}
      {!matchedResults && !loading && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-12 border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <Target className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
          <h4 className="font-bold text-slate-800 dark:text-slate-200">No Job Match Calculated Yet</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Paste a job description above and click score to evaluate your candidate database against the requirements.
          </p>
        </div>
      )}

      {matchedResults && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h4 className="text-lg font-bold text-slate-950 dark:text-white">Top Matched Candidates ({matchedResults.length})</h4>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Ranked by Gemini AI</span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {matchedResults.map((match, idx) => {
                const candidate = candidates.find(c => c.id === match.candidate_id);
                if (!candidate) return null;

                return (
                  <div key={candidate.id} className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-850 transition-all">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-extrabold flex items-center justify-center text-base shrink-0 shadow-xs">
                        #{idx + 1}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center space-x-3">
                          <h5 className="font-bold text-slate-950 dark:text-white text-base">{candidate.full_name}</h5>
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300">
                            {candidate.job_title || 'General'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 italic">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">Match Reason:</span> "{match.reason}"
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-6 w-full md:w-auto justify-between md:justify-end">
                      <div className="text-right">
                        <div className="text-xl font-extrabold text-blue-600 dark:text-blue-400">{match.score}%</div>
                        <div className="text-[10px] text-slate-400 font-semibold uppercase">Match Score</div>
                      </div>
                      <button
                        onClick={() => onViewCandidate(candidate)}
                        className="px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white font-semibold rounded-xl text-xs shadow-sm hover:bg-slate-800 dark:hover:bg-slate-700 transition-all flex items-center space-x-1"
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
  onViewCandidate,
  onNavigateTab
}: { 
  candidates: Candidate[]; 
  onNavigateFilter: (filter: { dept?: string; city?: string; seniority?: string; status?: string; newThisWeek?: boolean }) => void;
  onViewCandidate: (c: Candidate) => void;
  onNavigateTab: (tab: 'dashboard' | 'add' | 'bulk' | 'all' | 'match') => void;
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
          <h2 className="text-3xl font-extrabold tracking-tight">InTakeX Executive Dashboard</h2>
          <p className="text-blue-100 text-base leading-relaxed">
            Click any metric card or chart breakdown below to instantly filter and review candidates across your pipeline.
          </p>
        </div>
      </div>

      {totalCount === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-12 border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <Users className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">No Candidates in Vault Yet</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Get started by adding your first candidate profile or uploading a batch of resumes.
          </p>
          <div className="pt-2 flex justify-center space-x-3">
            <button
              onClick={() => onNavigateTab('add')}
              className="px-5 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-sm shadow-md hover:bg-blue-700 transition-all"
            >
              Add Candidate
            </button>
          </div>
        </div>
      ) : (
        <>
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
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-lg text-slate-950 dark:text-white flex items-center">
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
                      className="space-y-1.5 cursor-pointer group p-2 rounded-xl hover:bg-blue-50/50 dark:hover:bg-slate-800 transition-all"
                    >
                      <div className="flex justify-between text-sm">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 group-hover:text-blue-600 transition-colors">{dept}</span>
                        <span className="font-bold text-slate-950 dark:text-white">{count} ({percentage}%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-600 rounded-full group-hover:bg-blue-700 transition-colors" style={{ width: `${percentage}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-lg text-slate-950 dark:text-white flex items-center">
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
                      className="space-y-1.5 cursor-pointer group p-2 rounded-xl hover:bg-indigo-50/50 dark:hover:bg-slate-800 transition-all"
                    >
                      <div className="flex justify-between text-sm">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 transition-colors">{city}</span>
                        <span className="font-bold text-slate-950 dark:text-white">{count} ({percentage}%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-600 rounded-full group-hover:bg-indigo-700 transition-colors" style={{ width: `${percentage}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-lg text-slate-950 dark:text-white flex items-center">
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
                      className="space-y-1.5 cursor-pointer group p-2 rounded-xl hover:bg-sky-50/50 dark:hover:bg-slate-800 transition-all"
                    >
                      <div className="flex justify-between text-sm">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 group-hover:text-sky-600 transition-colors">{seniority}</span>
                        <span className="font-bold text-slate-950 dark:text-white">{count} ({percentage}%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-sky-500 rounded-full group-hover:bg-sky-600 transition-colors" style={{ width: `${percentage}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-lg text-slate-950 dark:text-white flex items-center">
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
                      className="space-y-1.5 cursor-pointer group p-2 rounded-xl hover:bg-emerald-50/50 dark:hover:bg-slate-800 transition-all"
                    >
                      <div className="flex justify-between text-sm">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 transition-colors">{status}</span>
                        <span className="font-bold text-slate-950 dark:text-white">{count} ({percentage}%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full group-hover:bg-emerald-600 transition-colors" style={{ width: `${percentage}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function MetricCard({ title, value, icon, change }: { title: string; value: string | number; icon: React.ReactNode; change: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-400 hover:shadow-md transition-all">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">{title}</span>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">{icon}</div>
      </div>
      <div>
        <div className="text-3xl font-extrabold text-slate-950 dark:text-white">{value}</div>
        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-1 flex items-center">
          <TrendingUp className="w-3.5 h-3.5 mr-1" /> {change}
        </p>
      </div>
    </div>
  );
}

const SAMPLE_RESUMES = [
  {
    title: "Senior DevOps Engineer",
    text: "Vikram Malhotra\nvikram.malhotra@example.com | +91 9822334455 | Bengaluru, Karnataka\n\nSummary:\nSenior DevOps Engineer with 6 years experience in AWS, Docker, Kubernetes, Terraform, and CI/CD pipelines.\n\nExperience:\nDevOps Lead | CloudScale India (2021 - Present)\n- Managed EKS clusters and automated deployments using Terraform and GitHub Actions.\n\nSkills: AWS, Kubernetes, Docker, Terraform, Python, CI/CD, Linux."
  }
];

async function parseResumeFile(file: File) {
  const ext = file.name.split('.').pop()?.toLowerCase();

  if (file.type === 'application/pdf' || ext === 'pdf') {
    return new Promise<{ fileBase64: string; mimeType: string }>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const base64 = dataUrl.split(',')[1] || dataUrl;
        resolve({ fileBase64: base64, mimeType: 'application/pdf' });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  if (file.type.includes('wordprocessingml') || ext === 'docx' || ext === 'doc') {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      return { resumeText: result.value || `Resume for ${file.name}` };
    } catch (e) {
      console.error('Mammoth extraction error', e);
      const text = await file.text();
      return { resumeText: text || `Resume for ${file.name}` };
    }
  }

  if (file.type.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp'].includes(ext || '')) {
    return new Promise<{ fileBase64: string; mimeType: string }>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const base64 = dataUrl.split(',')[1] || dataUrl;
        resolve({ fileBase64: base64, mimeType: file.type || 'image/jpeg' });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  const text = await file.text();
  return { resumeText: text || `Resume for ${file.name}` };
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
    }
  };

  const handleParseAndReview = async () => {
    setLoading(true);
    setError(null);

    try {
      let requestBody: any = {};
      if (resumeFile) {
        requestBody = await parseResumeFile(resumeFile);
      } else if (resumeText.trim()) {
        requestBody = { resumeText };
      } else {
        requestBody = {
          resumeText: `Candidate Manual Details:\nFull Name: ${fullName || 'Not provided'}\nEmail: ${email || 'Not provided'}\nPhone: ${phone || 'Not provided'}\nLocation: ${city || 'Not provided'}, ${stateVal || 'Not provided'}`
        };
      }

      const res = await fetch('/api/parse-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to parse resume from server.');
      }

      const data = await res.json();

      if (!data.full_name || data.full_name.startsWith('%PDF') || !/[a-zA-Z]/.test(data.full_name)) {
        throw new Error('Failed to extract valid candidate name from resume (unreadable file format or garbage output).');
      }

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

  const handleSaveFinal = async () => {
    if (!previewData) return;
    const user = auth.currentUser;
    let resumeUrl = previewData.resume_url || '';
    if (resumeFile && user && !resumeUrl) {
      try {
        const storageRef = ref(storage, `users/${user.uid}/resumes/${Date.now()}_${resumeFile.name}`);
        await uploadBytes(storageRef, resumeFile);
        resumeUrl = await getDownloadURL(storageRef);
      } catch (e) {
        console.error('Storage upload error:', e);
      }
    }
    onCandidateAdded({ ...previewData, resume_url: resumeUrl });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      {!previewData ? (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-950 dark:text-white">Add Candidate Form</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                Enter initial candidate details and upload a resume (PDF or DOCX). Gemini AI will extract all details for your review.
              </p>
            </div>
            <button
              onClick={loadSample}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
            >
              Load Sample Data
            </button>
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl flex items-center space-x-3 text-sm">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-sm font-bold text-slate-950 dark:text-white">Full Name *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-slate-950 dark:text-white">Email Address *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. priya@example.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-slate-950 dark:text-white">Phone Number *</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +919876543210"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-slate-950 dark:text-white">City *</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Bengaluru"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-slate-950 dark:text-white">State *</label>
                  <input
                    type="text"
                    value={stateVal}
                    onChange={(e) => setStateVal(e.target.value)}
                    placeholder="e.g. Karnataka"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <label className="block text-sm font-bold text-slate-950 dark:text-white">Upload Resume (PDF, DOCX, or TXT)</label>
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-6 hover:border-blue-400 transition-all bg-slate-50/50 dark:bg-slate-800/50 flex flex-col items-center justify-center text-center">
                <UploadCloud className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-2" />
                <input
                  type="file"
                  accept=".pdf,.docx,.doc,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                  id="resume-file-input"
                />
                <label htmlFor="resume-file-input" className="cursor-pointer">
                  <span className="text-sm font-semibold text-blue-600 hover:underline">Choose file</span>
                  <span className="text-sm text-slate-600 dark:text-slate-400"> or drag and drop</span>
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {resumeFile ? `Selected: ${resumeFile.name}` : 'PDF, DOCX up to 10MB'}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-bold text-slate-950 dark:text-white">Or Paste Resume Text / Notes</label>
              <textarea
                rows={5}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste candidate work history, education, skills, and summary..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-sm bg-white dark:bg-slate-800 text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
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
        <div className="space-y-6 bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setPreviewData(null)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-all"
                title="Back to Form"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h3 className="text-xl font-bold text-slate-950 dark:text-white">Review & Edit Extracted Details</h3>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5 flex items-center">
                  <Sparkles className="w-3.5 h-3.5 mr-1" /> Gemini AI Confidence Score: {previewData.confidence}%
                </p>
              </div>
            </div>
            <button
              onClick={handleSaveFinal}
              className="px-6 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-md hover:bg-blue-700 transition-all flex items-center space-x-2"
            >
              <Save className="w-4 h-4" />
              <span>Save to InTakeX</span>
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
            <label className="block text-sm font-bold text-slate-950 dark:text-white">Professional Summary</label>
            <textarea
              rows={3}
              value={previewData.summary || ''}
              onChange={(e) => setPreviewData({...previewData, summary: e.target.value})}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-bold text-slate-950 dark:text-white">Skills (comma separated)</label>
            <input
              type="text"
              value={previewData.skills?.join(', ') || ''}
              onChange={(e) => setPreviewData({...previewData, skills: e.target.value.split(',').map(s => s.trim()).filter(Boolean)})}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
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
      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
      />
    </div>
  );
}

function EditSelect({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-white bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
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
        const filePayload = await parseResumeFile(file);

        const res = await fetch('/api/parse-resume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(filePayload)
        });

        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          throw new Error(errJson.error || 'Server parsing failed');
        }

        const data = await res.json();

        if (!data.full_name || data.full_name.startsWith('%PDF') || !/[a-zA-Z]/.test(data.full_name)) {
          throw new Error('Failed to extract valid candidate name (unreadable file format or garbage)');
        }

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
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div className="w-16 h-16 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
          <UploadCloud className="w-8 h-8" />
        </div>
        <div className="max-w-md mx-auto text-center space-y-2">
          <h3 className="text-xl font-bold text-slate-950 dark:text-white">Bulk Resume Batch Import</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Drag and drop multiple PDF, DOCX, or text resumes at once. Gemini AI processes each file sequentially with live status tracking.
          </p>
        </div>

        <div 
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-8 hover:border-blue-400 transition-all bg-slate-50/50 dark:bg-slate-800/50 text-center cursor-pointer"
        >
          <input
            type="file"
            multiple
            accept=".pdf,.docx,.doc,.txt"
            onChange={(e) => e.target.files && handleFilesSelected(e.target.files)}
            className="hidden"
            id="bulk-file-input"
          />
          <label htmlFor="bulk-file-input" className="cursor-pointer space-y-2 block">
            <span className="text-sm font-semibold text-blue-600 hover:underline">Choose multiple files</span>
            <span className="text-sm text-slate-600 dark:text-slate-400"> or drag and drop here</span>
          </label>
        </div>

        {items.length > 0 && (
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-slate-900 dark:text-white">Batch Queue ({items.length} files)</span>
              <div className="flex items-center space-x-3 text-xs font-semibold">
                <span className="text-emerald-600">Success: {successCount}</span>
                <span className="text-red-600">Failed: {failedCount}</span>
              </div>
            </div>

            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden">
              <div className="bg-blue-600 h-full transition-all duration-300" style={{ width: `${progressPercent}%` }}></div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={startBatchProcessing}
                disabled={processing || items.every(i => i.status === 'success')}
                className="px-6 py-3 bg-blue-600 text-white font-bold rounded-xl text-sm shadow-md hover:bg-blue-700 transition-all flex items-center space-x-2 disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Processing Batch ({currentIndex + 1}/{items.length})...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Start Batch Processing</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {items.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-6">File Name</th>
                  <th className="py-3.5 px-6">Extracted Candidate</th>
                  <th className="py-3.5 px-6">Department</th>
                  <th className="py-3.5 px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850 transition-all">
                    <td className="py-3.5 px-6 font-semibold text-slate-900 dark:text-white flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                      <span className="truncate max-w-xs">{item.file.name}</span>
                    </td>
                    <td className="py-3.5 px-6 font-medium text-slate-800 dark:text-slate-200">
                      {item.candidate?.full_name || '—'}
                    </td>
                    <td className="py-3.5 px-6">
                      {item.candidate?.department ? (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                          {item.candidate.department}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="py-3.5 px-6">
                      {item.status === 'pending' && (
                        <span className="inline-flex items-center text-xs font-semibold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
                          Pending
                        </span>
                      )}
                      {item.status === 'processing' && (
                        <span className="inline-flex items-center text-xs font-semibold text-blue-700 bg-blue-50 dark:bg-blue-950 px-2.5 py-1 rounded-full animate-pulse">
                          <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> Processing
                        </span>
                      )}
                      {item.status === 'success' && (
                        <span className="inline-flex items-center text-xs font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-900">
                          <CheckCircle className="w-3.5 h-3.5 mr-1" /> Success ({item.candidate?.confidence}% Conf.)
                        </span>
                      )}
                      {item.status === 'failed' && (
                        <span className="inline-flex items-center text-xs font-semibold text-red-700 bg-red-50 dark:bg-red-950 px-2.5 py-1 rounded-full border border-red-200 dark:border-red-900">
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
// ALL CANDIDATES VIEW WITH EMPTY STATE & EXPORT CSV
// ----------------------------------------------------------------------
function AllCandidatesView({ 
  candidates, 
  initialFilters,
  onDelete, 
  onView,
  onNavigateAdd,
  userRole,
  showToast
}: { 
  candidates: Candidate[]; 
  initialFilters: { dept?: string; city?: string; seniority?: string; status?: string; newThisWeek?: boolean };
  onDelete: (id: string) => void; 
  onView: (c: Candidate) => void; 
  onNavigateAdd: () => void;
  userRole: 'admin' | 'recruiter';
  showToast: (msg: string) => void;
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
    if (userRole !== 'admin') {
      showToast('Access denied: Only Administrators can export data.');
      return;
    }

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
    link.setAttribute('download', `intakex_candidates_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      {(initialFilters.dept || initialFilters.city || initialFilters.seniority || initialFilters.status || initialFilters.newThisWeek) && (
        <div className="bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 px-5 py-3 rounded-xl flex items-center justify-between text-xs font-semibold text-blue-900 dark:text-blue-200">
          <span>Showing filtered results from Dashboard selection.</span>
          <button 
            onClick={() => {
              setLocationFilter('ALL');
              setDeptFilter('ALL');
              setSeniorityFilter('ALL');
              setStatusFilter('ALL');
            }}
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            Clear Filters
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, skills, job title..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex flex-wrap gap-3 w-full md:w-auto items-center">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Departments</option>
              {allDepts.map(d => <option key={d} value={d}>{d}</option>)}
            </select>

            <select
              value={seniorityFilter}
              onChange={(e) => setSeniorityFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Seniority</option>
              {allSeniorities.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Cities</option>
              {allLocations.map(l => <option key={l} value={l}>{l}</option>)}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Statuses</option>
              {allStatuses.map(st => <option key={st} value={st}>{st}</option>)}
            </select>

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

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col md:flex-row gap-6 items-center justify-between text-sm">
          <div className="flex items-center space-x-4 w-full md:w-auto">
            <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center">
              <SlidersHorizontal className="w-4 h-4 mr-1.5 text-blue-600 dark:text-blue-400" /> Experience Range: {minExp} - {maxExp} yrs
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
            <span className="font-semibold text-slate-700 dark:text-slate-300">Filter Skill:</span>
            <select
              value={selectedSkill}
              onChange={(e) => setSelectedSkill(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-800 font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Skills</option>
              {allSkills.map(sk => <option key={sk} value={sk}>{sk}</option>)}
            </select>
          </div>
        </div>
      </div>

      {candidates.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-12 border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <Users className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Your InTakeX Vault is Empty</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            No candidates have been added to InTakeX yet.
          </p>
          <button
            onClick={onNavigateAdd}
            className="px-5 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-sm shadow-md hover:bg-blue-700 transition-all"
          >
            Add Your First Candidate
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-6 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-all" onClick={() => handleSort('full_name')}>
                    <div className="flex items-center space-x-1.5">
                      <span>Candidate</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </th>
                  <th className="py-4 px-6 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-all" onClick={() => handleSort('department')}>
                    <div className="flex items-center space-x-1.5">
                      <span>Department</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </th>
                  <th className="py-4 px-6 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-all" onClick={() => handleSort('job_title')}>
                    <div className="flex items-center space-x-1.5">
                      <span>Job Title</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </th>
                  <th className="py-4 px-6 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-all" onClick={() => handleSort('city')}>
                    <div className="flex items-center space-x-1.5">
                      <span>City</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </th>
                  <th className="py-4 px-6 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-all" onClick={() => handleSort('total_experience_years')}>
                    <div className="flex items-center space-x-1.5">
                      <span>Experience</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </th>
                  <th className="py-4 px-6 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-all" onClick={() => handleSort('status')}>
                    <div className="flex items-center space-x-1.5">
                      <span>Status</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {sorted.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500 dark:text-slate-400">
                      No candidates found matching your current filter criteria.
                    </td>
                  </tr>
                ) : (
                  sorted.map(c => {
                    const hasIssues = (c.missing_fields && c.missing_fields.length > 0) || c.confidence < 85;
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-850 transition-all cursor-pointer" onClick={() => onView(c)}>
                        <td className="py-4 px-6">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold flex items-center justify-center shrink-0 relative">
                              {c.full_name ? c.full_name.charAt(0).toUpperCase() : 'U'}
                              {hasIssues && (
                                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-white dark:border-slate-900" title="Low confidence or missing fields"></span>
                              )}
                            </div>
                            <div>
                              <div className="font-bold text-slate-950 dark:text-white hover:text-blue-600 transition-colors flex items-center space-x-2">
                                <span>{c.full_name || 'Unnamed'}</span>
                                {hasIssues && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900">
                                    Review Needed
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-600 dark:text-slate-400">{c.email || 'No email'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                            {c.department || 'Other'}
                          </span>
                        </td>
                        <td className="py-4 px-6 font-semibold text-slate-900 dark:text-slate-100">
                          {c.job_title || 'N/A'}
                        </td>
                        <td className="py-4 px-6 text-slate-700 dark:text-slate-300">
                          <div className="flex items-center space-x-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>{c.city || 'India'}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-slate-800 dark:text-slate-200 font-medium">
                          {c.total_experience_years !== null ? `${c.total_experience_years} yrs` : 'N/A'}
                        </td>
                        <td className="py-4 px-6" onClick={(e) => e.stopPropagation()}>
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                            (c.status || 'New') === 'Shortlisted' ? 'bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-900' :
                            (c.status || 'New') === 'Placed' ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900' :
                            (c.status || 'New') === 'Contacted' ? 'bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-900' :
                            (c.status || 'New') === 'Rejected' ? 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900' :
                            'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900'
                          }`}>
                            {c.status || 'New'}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              onClick={() => onView(c)}
                              className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-all"
                              title="View Profile"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => onDelete(c.id)}
                              className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-slate-800 transition-all"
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
      )}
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
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-2xl animate-scale-up border border-slate-200 dark:border-slate-800">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between bg-slate-50/70 dark:bg-slate-850 gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white font-bold flex items-center justify-center text-2xl shadow-md">
              {candidate.full_name ? candidate.full_name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h3 className="text-2xl font-extrabold text-slate-950 dark:text-white">{candidate.full_name || 'Unnamed Candidate'}</h3>
                {hasIssues && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900 flex items-center">
                    <AlertTriangle className="w-3.5 h-3.5 mr-1 text-red-500" /> Review Needed
                  </span>
                )}
              </div>
              <p className="text-sm text-blue-600 dark:text-blue-400 font-semibold">{candidate.job_title || 'Role not specified'} • {candidate.current_employer || 'Independent'}</p>
            </div>
          </div>

          <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-slate-500 uppercase">Status:</span>
              <select
                value={status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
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
              className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold flex items-center justify-center hover:bg-slate-300 dark:hover:bg-slate-700 transition-all"
            >
              ✕
            </button>
          </div>
        </div>

        {hasIssues && (
          <div className="bg-red-50 dark:bg-red-950/50 border-b border-red-200 dark:border-red-900 px-6 py-2.5 text-xs text-red-700 dark:text-red-300 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <span>
              <strong>Attention:</strong> This profile has low AI confidence ({candidate.confidence}%) {candidate.missing_fields?.length > 0 ? `and missing fields (${candidate.missing_fields.join(', ')})` : ''}. Please verify details.
            </span>
          </div>
        )}

        <div className="px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex space-x-6">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-3.5 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'profile' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Candidate Profile & Extracted Data
          </button>
          <button
            onClick={() => setActiveTab('resume')}
            className={`py-3.5 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'resume' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Original Resume Viewer
          </button>
          <button
            onClick={() => setActiveTab('json')}
            className={`py-3.5 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'json' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            JSON Schema View
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50 dark:bg-slate-950">
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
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
                    className="px-4 py-2.5 bg-slate-900 dark:bg-slate-800 text-white font-semibold rounded-xl text-xs shadow-md hover:bg-slate-800 transition-all flex items-center space-x-2"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Send Email</span>
                  </a>
                </div>

                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center">
                  <Sparkles className="w-4 h-4 text-emerald-600 mr-1.5" /> AI Confidence: {candidate.confidence}%
                </div>
              </div>

              {candidate.summary && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-100 dark:border-blue-900 rounded-2xl p-5 space-y-2 shadow-xs">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300 flex items-center">
                    <Sparkles className="w-4 h-4 mr-1.5" /> AI Professional Summary
                  </h4>
                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium">{candidate.summary}</p>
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

              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Skills ({candidate.skills?.length || 0})</h4>
                <div className="flex flex-wrap gap-2">
                  {candidate.skills?.map((skill, i) => (
                    <span key={i} className="px-3 py-1 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-semibold rounded-lg border border-blue-100 dark:border-blue-900">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center">
                  <MessageSquare className="w-4 h-4 mr-1.5 text-blue-600" /> Recruiter Notes & Comments
                </h4>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => handleNotesChange(e.target.value)}
                  placeholder="Add private interview notes, compensation discussions, or feedback here..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          )}

          {activeTab === 'resume' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <span className="font-bold text-slate-900 dark:text-white">{candidate.original_filename || 'candidate_resume.pdf'}</span>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">Parsed: {new Date(candidate.parsed_at).toLocaleDateString()}</span>
              </div>
              <div className="bg-slate-900 text-slate-100 p-5 rounded-xl font-mono text-xs overflow-x-auto leading-relaxed whitespace-pre-wrap">
                {candidate.summary ? `Resume Summary & Extracted Profile Data:\n\n${candidate.summary}\n\nExperience: ${candidate.total_experience_years} years\nCurrent Employer: ${candidate.current_employer}\nSkills: ${candidate.skills?.join(', ')}\nTools: ${candidate.tools?.join(', ')}\nEducation: ${candidate.highest_education} (${candidate.university})` : 'Original resume text document.'}
              </div>
            </div>
          )}

          {activeTab === 'json' && (
            <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl font-mono text-xs overflow-x-auto shadow-inner">
              <pre>{JSON.stringify(candidate, null, 2)}</pre>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-between items-center">
          <span className="text-xs text-slate-500 dark:text-slate-400">Candidate ID: {candidate.id}</span>
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-slate-950 dark:bg-slate-800 text-white font-semibold rounded-xl text-sm hover:bg-slate-850 dark:hover:bg-slate-700 transition-all shadow-md"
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
    <div className="flex items-start space-x-3 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
      <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 shadow-xs shrink-0">{icon}</div>
      <div>
        <div className="text-xs font-semibold text-slate-400">{label}</div>
        <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{value || 'Not provided'}</div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// TEAM MANAGEMENT VIEW
// ----------------------------------------------------------------------
function TeamManagementView({ 
  teamMembers, 
  invites,
  userRole, 
  currentUserEmail, 
  onAddMember, 
  onRemoveMember, 
  onRemoveInvite,
  onResendInvite,
  onCopyLink,
  onWhatsApp,
  onUpdateRole 
}: { 
  teamMembers: any[]; 
  invites: any[];
  userRole: 'admin' | 'recruiter'; 
  currentUserEmail?: string; 
  onAddMember: (email: string, role: 'admin' | 'recruiter') => void; 
  onRemoveMember: (uid: string) => void; 
  onRemoveInvite: (inviteId: string) => void;
  onResendInvite: (inv: any) => void;
  onCopyLink: (inv: any) => void;
  onWhatsApp: (inv: any) => void;
  onUpdateRole: (uid: string, newRole: 'admin' | 'recruiter') => void; 
}) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'recruiter'>('recruiter');

  const pendingInvites = invites.filter(i => i.status === 'pending');

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-slate-950 dark:text-white flex items-center space-x-2">
              <Users className="w-6 h-6 text-blue-600" />
              <span>InTakeX Staff & Team Management</span>
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              All staff members in this team share the same candidate database. Administrators can manage team members, delete records, and export data.
            </p>
          </div>
          <div className="px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 text-xs font-bold text-blue-700 dark:text-blue-300">
            Role: {userRole === 'admin' ? 'Administrator' : 'Recruiter'}
          </div>
        </div>

        {userRole === 'admin' && (
          <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-4">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <UserPlus className="w-4 h-4 text-blue-600" />
              <span>Invite Staff Member</span>
            </h4>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="colleague@intakex.in"
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as 'admin' | 'recruiter')}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-white"
              >
                <option value="recruiter">Recruiter</option>
                <option value="admin">Admin</option>
              </select>
              <button
                onClick={() => {
                  if (!inviteEmail.trim()) return;
                  onAddMember(inviteEmail.trim(), inviteRole);
                  setInviteEmail('');
                }}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-md transition-all shrink-0"
              >
                Add Staff
              </button>
            </div>
          </div>
        )}

        {pendingInvites.length > 0 && (
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Pending Invites ({pendingInvites.length})
            </h4>
            <div className="border border-amber-200 dark:border-amber-900/50 bg-amber-50/30 dark:bg-amber-950/20 rounded-xl overflow-hidden divide-y divide-amber-200 dark:divide-amber-900/40">
              {pendingInvites.map((inv) => (
                <div key={inv.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-amber-500 text-white font-bold flex items-center justify-center text-sm shrink-0">
                      {inv.email.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-950 dark:text-white truncate">{inv.email}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">Invited by {inv.invitedBy || 'Admin'}</div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3 shrink-0">
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">
                      Pending
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {inv.role === 'admin' ? 'Admin' : 'Recruiter'}
                    </span>
                    {userRole === 'admin' && (
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => onWhatsApp(inv)}
                          className="px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-all"
                        >
                          Share via WhatsApp
                        </button>
                        <button
                          onClick={() => onRemoveInvite(inv.id)}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-all"
                          title="Cancel Invite"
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
        )}

        <div className="space-y-4">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
            Team Members ({teamMembers.length})
          </h4>
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
            {teamMembers.map((member) => (
              <div key={member.id || member.uid} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-sm shrink-0">
                    {member.displayName ? member.displayName.charAt(0).toUpperCase() : (member.email?.charAt(0).toUpperCase() || 'U')}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-950 dark:text-white truncate flex items-center space-x-2">
                      <span>{member.displayName || member.email?.split('@')[0]}</span>
                      {member.email === currentUserEmail && (
                        <span className="text-[10px] px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 rounded-full font-semibold">You</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{member.email}</div>
                  </div>
                </div>

                <div className="flex items-center space-x-3 shrink-0">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${member.role === 'admin' ? 'bg-purple-100 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300' : 'bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'}`}>
                    {member.role === 'admin' ? 'Admin' : 'Recruiter'}
                  </span>

                  {userRole === 'admin' && member.email !== currentUserEmail && (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => onUpdateRole(member.uid || member.id, member.role === 'admin' ? 'recruiter' : 'admin')}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                      >
                        Make {member.role === 'admin' ? 'Recruiter' : 'Admin'}
                      </button>
                      <button
                        onClick={() => onRemoveMember(member.uid || member.id)}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-all"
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
      </div>
    </div>
  );
}
