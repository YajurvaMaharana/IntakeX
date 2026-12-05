import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Download,
  Edit3,
  Save,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Building2,
  GraduationCap,
  Clock,
  DollarSign,
  PhoneCall,
  CalendarClock,
  Bell,
  CheckCircle2,
  MessageCircle,
  Send,
  Copy,
  StickyNote,
  History,
  ArrowRight,
  AlertTriangle,
  Plus,
  Trash2,
  Sparkles,
  UserCheck,
  FileText,
  Share2
} from 'lucide-react';
import type {
  Candidate,
  CandidateAvailability,
  JobOpening,
  Client,
  PipelineEntry,
  ActivityLogItem,
  ActivityType,
  FollowUpReminder
} from '../App';
import { getEffectiveAvailability } from '../App';

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToLocalDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return getLocalDateString(d);
}

interface MessageTemplate {
  id: 'interview_invite' | 'document_request' | 'shortlisted_update';
  label: string;
  subject: string;
  body: string;
}

const MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    id: 'interview_invite',
    label: 'Interview Invite',
    subject: 'Interview Invitation – {job_title} at {company}',
    body:
      'Hi {name},\n\n' +
      'We are pleased to invite you for an interview for the {job_title} position with {company} ({city}).\n\n' +
      'Please reply with your preferred date and time slot over the next 2 days so we can confirm your schedule and share the interview link/details.\n\n' +
      'Best regards,\n{recruiter}\nInTakeX Recruitment Team'
  },
  {
    id: 'document_request',
    label: 'Document Request',
    subject: 'Documents Required – {job_title} Application',
    body:
      'Hi {name},\n\n' +
      'To proceed with your application for the {job_title} role ({company}), could you please share the following documents at your earliest convenience?\n\n' +
      '1. Updated Resume\n' +
      '2. Last 3 months payslips / current CTC breakup\n' +
      '3. Notice period confirmation & preferred joining date\n\n' +
      'Thank you,\n{recruiter}\nInTakeX Recruitment Team'
  },
  {
    id: 'shortlisted_update',
    label: 'Shortlisted Update',
    subject: 'Congratulations! Shortlisted for {job_title}',
    body:
      'Hi {name},\n\n' +
      'Great news! Your profile has been shortlisted for the {job_title} role with {company}.\n\n' +
      'Our team will reach out shortly with the next steps in the interview process. Feel free to message us if you have any questions.\n\n' +
      'Warm regards,\n{recruiter}\nInTakeX Recruitment Team'
  }
];

const SUGGESTED_TAGS = ['Urgent', 'Walk-in', 'Referral'];

interface CandidateProfileModalProps {
  candidate: Candidate;
  currentUserName: string;
  openings: JobOpening[];
  clients: Client[];
  pipelineEntries: PipelineEntry[];
  onUpdate: (updated: Candidate, silentToast?: boolean) => Promise<void> | void;
  onMarkContacted: (candidate: Candidate, callNote?: string) => Promise<void> | void;
  onShareWithClient: (candidate: Candidate) => void;
  onClose: () => void;
  showToast: (msg: string) => void;
}

function recalculateMissingFields(c: Candidate): string[] {
  const missing: string[] = [];
  if (!c.full_name) missing.push('full_name');
  if (!c.email) missing.push('email');
  if (!c.phone) missing.push('phone');
  if (!c.city) missing.push('city');
  if (!c.department) missing.push('department');
  if (!c.job_title) missing.push('job_title');
  if (c.total_experience_years === null || c.total_experience_years === undefined) missing.push('total_experience_years');
  if (!c.notice_period) missing.push('notice_period');
  if (!c.expected_salary) missing.push('expected_salary');
  return missing;
}

export default function CandidateProfileModal({
  candidate,
  currentUserName,
  openings,
  clients,
  pipelineEntries,
  onUpdate,
  onMarkContacted,
  onShareWithClient,
  onClose,
  showToast
}: CandidateProfileModalProps) {
  const [activeSection, setActiveSection] = useState<'overview' | 'timeline' | 'templates'>('overview');
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<string, any>>({ ...candidate });
  const [newTagInput, setNewTagInput] = useState('');

  // Follow-up state
  const [followUpDate, setFollowUpDate] = useState<string>(candidate.follow_up?.date || addDaysToLocalDate(1));
  const [followUpNote, setFollowUpNote] = useState<string>(candidate.follow_up?.note || '');

  // Timeline composer state
  const [composerType, setComposerType] = useState<'note' | 'call'>('note');
  const [composerText, setComposerText] = useState('');
  const [timelineFilter, setTimelineFilter] = useState<'all' | ActivityType>('all');

  // Message template state
  const candidatePipelineOpenings = useMemo(() => {
    const linkedIds = new Set(
      pipelineEntries.filter((p) => p.candidateId === candidate.id).map((p) => p.openingId)
    );
    return openings.filter((o) => linkedIds.has(o.id));
  }, [pipelineEntries, openings, candidate.id]);

  const [selectedTemplateId, setSelectedTemplateId] = useState<MessageTemplate['id']>('interview_invite');
  const [selectedOpeningId, setSelectedOpeningId] = useState<string>(
    candidatePipelineOpenings[0]?.id || openings[0]?.id || ''
  );
  const [customSubject, setCustomSubject] = useState('');
  const [customBody, setCustomBody] = useState('');

  useEffect(() => {
    setEditValues({ ...candidate });
    if (candidate.follow_up) {
      setFollowUpDate(candidate.follow_up.date);
      setFollowUpNote(candidate.follow_up.note || '');
    }
  }, [candidate]);

  // Fill template whenever template, opening, or candidate changes
  const activeOpening = useMemo(
    () => openings.find((o) => o.id === selectedOpeningId) || null,
    [openings, selectedOpeningId]
  );
  const activeClient = useMemo(
    () => (activeOpening ? clients.find((cl) => cl.id === activeOpening.clientId) || null : null),
    [clients, activeOpening]
  );

  const fillPlaceholders = (text: string) => {
    const replacements: Record<string, string> = {
      '{name}': candidate.full_name || 'Candidate',
      '{job_title}': activeOpening?.title || candidate.job_title || 'Open Position',
      '{company}': activeClient?.company_name || 'our hiring client',
      '{city}': activeOpening?.city || candidate.city || 'India',
      '{department}': activeOpening?.department || candidate.department || 'General',
      '{recruiter}': currentUserName || 'Recruitment Team'
    };
    let output = text;
    Object.entries(replacements).forEach(([token, val]) => {
      output = output.split(token).join(val);
    });
    return output;
  };

  useEffect(() => {
    const tpl = MESSAGE_TEMPLATES.find((t) => t.id === selectedTemplateId) || MESSAGE_TEMPLATES[0];
    setCustomSubject(fillPlaceholders(tpl.subject));
    setCustomBody(fillPlaceholders(tpl.body));
  }, [selectedTemplateId, selectedOpeningId, candidate.id, candidate.full_name, candidate.job_title, candidate.city, candidate.department, currentUserName]);

  const createActivity = (type: ActivityType, title: string, details?: string): ActivityLogItem => ({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    title,
    details: details?.trim() || '',
    date: new Date().toISOString(),
    user: currentUserName
  });

  const appendActivityAndSave = async (
    item: ActivityLogItem,
    extraPatch: Partial<Candidate> = {},
    toastMsg?: string
  ) => {
    const nextLog = [item, ...(candidate.activity_log || [])].slice(0, 500);
    const updated: Candidate = {
      ...candidate,
      ...extraPatch,
      activity_log: nextLog
    };
    await onUpdate(updated, Boolean(toastMsg));
    if (toastMsg) showToast(toastMsg);
  };

  const handleSaveField = async (field: string) => {
    let val = editValues[field];
    if (field === 'total_experience_years') {
      val = val === '' || val === null || val === undefined ? null : Number(val);
    } else if (typeof val === 'string') {
      val = val.trim() || null;
    }

    const updatedBase: Candidate = {
      ...candidate,
      [field]: val
    };
    const updated: Candidate = {
      ...updatedBase,
      missing_fields: recalculateMissingFields(updatedBase)
    };
    await onUpdate(updated);
    setEditingField(null);
  };

  const handleStatusChange = async (newStatus: string) => {
    const prevStatus = candidate.status || 'New';
    if (prevStatus === newStatus) return;
    const activity = createActivity(
      'status',
      `Status changed from ${prevStatus} to ${newStatus}`
    );
    await appendActivityAndSave(
      activity,
      { status: newStatus },
      `Status updated to ${newStatus}`
    );
  };

  const handleAvailabilityChange = async (value: string) => {
    const nextVal = (value || null) as CandidateAvailability | null;
    await onUpdate({ ...candidate, availability: nextVal }, true);
    showToast(nextVal ? `Availability set to ${nextVal}` : 'Availability cleared');
  };

  const handleAddTag = async (tagValue?: string) => {
    const raw = (tagValue ?? newTagInput).trim();
    if (!raw) return;
    const currentTags = candidate.tags || [];
    if (!currentTags.includes(raw)) {
      await onUpdate({ ...candidate, tags: [...currentTags, raw] });
    }
    if (!tagValue) setNewTagInput('');
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    const currentTags = candidate.tags || [];
    await onUpdate({ ...candidate, tags: currentTags.filter((t) => t !== tagToRemove) });
  };

  const handleAddTimelineEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composerText.trim()) return;
    if (composerType === 'call') {
      await onMarkContacted(candidate, composerText.trim());
    } else {
      const activity = createActivity('note', 'Recruiter Note', composerText.trim());
      await appendActivityAndSave(activity, {}, 'Note added to timeline.');
    }
    setComposerText('');
  };

  const handleSaveFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpDate) {
      showToast('Please pick a follow-up date.');
      return;
    }
    const reminder: FollowUpReminder = {
      date: followUpDate,
      note: followUpNote.trim() || 'Follow up with candidate',
      setBy: currentUserName,
      setAt: new Date().toISOString()
    };
    const activity = createActivity(
      'followup',
      `Follow-up scheduled for ${followUpDate}`,
      reminder.note
    );
    await appendActivityAndSave(
      activity,
      { follow_up: reminder },
      `Follow-up reminder set for ${followUpDate}`
    );
  };

  const handleCompleteFollowUp = async () => {
    if (!candidate.follow_up) return;
    const prev = candidate.follow_up;
    const activity = createActivity(
      'followup',
      `Follow-up completed (${prev.date})`,
      prev.note
    );
    await appendActivityAndSave(
      activity,
      { follow_up: null },
      'Follow-up marked as done!'
    );
    setFollowUpNote('');
  };

  const handleClearFollowUp = async () => {
    await onUpdate({ ...candidate, follow_up: null }, true);
    setFollowUpNote('');
    showToast('Follow-up reminder cleared.');
  };

  const cleanPhoneDigits = (candidate.phone || '').replace(/[^0-9]/g, '');
  const whatsappPhone =
    cleanPhoneDigits.length === 10 ? `91${cleanPhoneDigits}` : cleanPhoneDigits;
  const whatsappHref = whatsappPhone
    ? `https://api.whatsapp.com/send?phone=${whatsappPhone}&text=${encodeURIComponent(customBody)}`
    : `https://api.whatsapp.com/send?text=${encodeURIComponent(customBody)}`;

  const emailHref = `mailto:${encodeURIComponent(candidate.email || '')}?subject=${encodeURIComponent(
    customSubject
  )}&body=${encodeURIComponent(customBody)}`;

  const activeTemplateLabel =
    MESSAGE_TEMPLATES.find((t) => t.id === selectedTemplateId)?.label || 'Message';

  const handleLogWhatsAppSent = async () => {
    const activity = createActivity(
      'whatsapp',
      `WhatsApp sent: ${activeTemplateLabel}`,
      customBody.slice(0, 280)
    );
    await appendActivityAndSave(
      activity,
      { last_contacted_at: new Date().toISOString() },
      `Logged WhatsApp (${activeTemplateLabel}) in timeline.`
    );
  };

  const handleLogEmailSent = async () => {
    const activity = createActivity(
      'email',
      `Email opened: ${activeTemplateLabel}`,
      `Subject: ${customSubject}\n${customBody.slice(0, 220)}`
    );
    await appendActivityAndSave(
      activity,
      { last_contacted_at: new Date().toISOString() },
      `Logged Email (${activeTemplateLabel}) in timeline.`
    );
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(customBody);
      showToast('Message copied to clipboard!');
    } catch {
      showToast('Unable to copy automatically.');
    }
  };

  const handleDownloadResume = () => {
    if (candidate.resume_url) {
      const a = document.createElement('a');
      a.href = candidate.resume_url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.download = candidate.original_filename || `${(candidate.full_name || 'candidate').replace(/\s+/g, '_')}_resume`;
      a.click();
      return;
    }
    const content = `CANDIDATE PROFILE: ${candidate.full_name || 'N/A'}
Email: ${candidate.email || 'N/A'}
Phone: ${candidate.phone || 'N/A'}
Department: ${candidate.department || 'N/A'}
Job Title: ${candidate.job_title || 'N/A'}
Seniority: ${candidate.seniority || 'N/A'}
Experience: ${candidate.total_experience_years !== null ? `${candidate.total_experience_years} years` : 'N/A'}
Current Employer: ${candidate.current_employer || 'N/A'}
City: ${candidate.city || 'N/A'}, State: ${candidate.state || 'N/A'}
Expected Salary: ${candidate.expected_salary || 'N/A'}
Notice Period: ${candidate.notice_period || 'N/A'}
Skills: ${(candidate.skills || []).join(', ')}
Tools: ${(candidate.tools || []).join(', ')}
Summary: ${candidate.summary || 'N/A'}
`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(candidate.full_name || 'candidate').replace(/\s+/g, '_')}_resume.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Build unified activity timeline (activity_log + any legacy stage_history not duplicated)
  const unifiedTimeline = useMemo(() => {
    const items: ActivityLogItem[] = [...(candidate.activity_log || [])];
    const existingDates = new Set(items.map((i) => i.date));

    (candidate.stage_history || []).forEach((sh, idx) => {
      if (!existingDates.has(sh.date)) {
        items.push({
          id: `stage-${sh.openingId}-${sh.date}-${idx}`,
          type: 'status',
          title: sh.fromStage
            ? `Pipeline: ${sh.fromStage} → ${sh.toStage}`
            : `Added to Pipeline: ${sh.toStage}`,
          details: `${sh.openingTitle}${sh.clientName ? ` • ${sh.clientName}` : ''}`,
          date: sh.date,
          user: sh.changedBy
        });
      }
    });

    return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [candidate.activity_log, candidate.stage_history]);

  const filteredTimeline = useMemo(() => {
    if (timelineFilter === 'all') return unifiedTimeline;
    if (timelineFilter === 'whatsapp') {
      return unifiedTimeline.filter((i) => i.type === 'whatsapp' || i.type === 'email');
    }
    return unifiedTimeline.filter((i) => i.type === timelineFilter);
  }, [unifiedTimeline, timelineFilter]);

  const todayStr = getLocalDateString();
  const followUpStatus: 'none' | 'overdue' | 'today' | 'upcoming' = !candidate.follow_up?.date
    ? 'none'
    : candidate.follow_up.date < todayStr
    ? 'overdue'
    : candidate.follow_up.date === todayStr
    ? 'today'
    : 'upcoming';

  const renderEditableField = (
    field: keyof Candidate,
    label: string,
    icon: React.ReactNode,
    inputType: 'text' | 'number' = 'text',
    placeholder = 'Not provided'
  ) => {
    const rawVal = candidate[field];
    const displayVal =
      rawVal !== null && rawVal !== undefined && rawVal !== ''
        ? field === 'total_experience_years'
          ? `${rawVal} years`
          : String(rawVal)
        : placeholder;
    const isEditing = editingField === field;

    return (
      <div className="flex items-start space-x-3 p-3 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
        <div className="mt-0.5 text-slate-400 shrink-0">{icon}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {label}
            </span>
            {!isEditing && (
              <button
                onClick={() => {
                  setEditValues({ ...candidate });
                  setEditingField(field);
                }}
                className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                title={`Edit ${label}`}
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {isEditing ? (
            <div className="flex items-center space-x-1.5 mt-1">
              <input
                type={inputType}
                value={editValues[field] ?? ''}
                onChange={(e) => setEditValues({ ...editValues, [field]: e.target.value })}
                className="w-full px-2 py-1 rounded-lg border border-blue-500 text-xs font-semibold bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                autoFocus
              />
              <button
                onClick={() => handleSaveField(field)}
                className="p-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shrink-0"
                title="Save"
              >
                <Save className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setEditingField(null)}
                className="p-1.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg shrink-0"
                title="Cancel"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <span
              className={`text-xs font-semibold block truncate mt-0.5 ${
                rawVal !== null && rawVal !== undefined && rawVal !== ''
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-400 italic'
              }`}
            >
              {displayVal}
            </span>
          )}
        </div>
      </div>
    );
  };

  const getActivityVisual = (type: ActivityType) => {
    switch (type) {
      case 'call':
        return {
          icon: <PhoneCall className="w-3.5 h-3.5" />,
          badge: 'Call',
          ring: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
        };
      case 'whatsapp':
        return {
          icon: <MessageCircle className="w-3.5 h-3.5" />,
          badge: 'WhatsApp',
          ring: 'bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-300'
        };
      case 'email':
        return {
          icon: <Mail className="w-3.5 h-3.5" />,
          badge: 'Email',
          ring: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
        };
      case 'status':
        return {
          icon: <ArrowRight className="w-3.5 h-3.5" />,
          badge: 'Status',
          ring: 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
        };
      case 'followup':
        return {
          icon: <Bell className="w-3.5 h-3.5" />,
          badge: 'Follow-up',
          ring: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
        };
      default:
        return {
          icon: <StickyNote className="w-3.5 h-3.5" />,
          badge: 'Note',
          ring: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
        };
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 space-y-4 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3.5 min-w-0">
              <div className="w-13 h-13 rounded-2xl bg-blue-600 text-white font-extrabold flex items-center justify-center text-xl shadow-lg shadow-blue-500/20 shrink-0">
                {candidate.full_name ? candidate.full_name.charAt(0).toUpperCase() : 'C'}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {editingField === 'full_name' ? (
                    <div className="flex items-center space-x-1.5">
                      <input
                        type="text"
                        value={editValues.full_name || ''}
                        onChange={(e) => setEditValues({ ...editValues, full_name: e.target.value })}
                        className="px-2.5 py-1 rounded-lg border border-blue-500 text-base font-bold bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        autoFocus
                      />
                      <button
                        onClick={() => handleSaveField('full_name')}
                        className="p-1.5 bg-blue-600 text-white rounded-lg"
                      >
                        <Save className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <h3 className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white truncate">
                        {candidate.full_name || 'Unnamed Candidate'}
                      </h3>
                      <button
                        onClick={() => {
                          setEditValues({ ...candidate });
                          setEditingField('full_name');
                        }}
                        className="text-slate-400 hover:text-blue-600"
                        title="Edit Name"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  <span
                    className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${
                      candidate.status === 'Hired'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : candidate.status === 'Interviewing'
                        ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300'
                        : candidate.status === 'Rejected'
                        ? 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                    }`}
                  >
                    {candidate.status || 'New'}
                  </span>
                  {candidate.missing_fields && candidate.missing_fields.length > 0 && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                      Review Needed ({candidate.missing_fields.length})
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                  {candidate.job_title || 'General'} • {candidate.current_employer || 'Independent'} • AI Confidence:{' '}
                  <span className="font-bold text-blue-600 dark:text-blue-400">{candidate.confidence}%</span>
                  {candidate.last_contacted_at && (
                    <>
                      {' '}• Last contacted:{' '}
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {new Date(candidate.last_contacted_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short'
                        })}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => onShareWithClient(candidate)}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-sm shadow-indigo-500/20 flex items-center space-x-1.5 transition-all"
                title="Generate a client-safe 1-page PDF (hides phone & email)"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share with Client</span>
              </button>
              <button
                onClick={() => onMarkContacted(candidate)}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm shadow-emerald-500/20 flex items-center space-x-1.5 transition-all"
                title="Log a phone call right now"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Mark as Contacted</span>
              </button>
              <button
                onClick={handleDownloadResume}
                className="px-3 py-2 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-bold rounded-xl text-xs hover:bg-blue-100 dark:hover:bg-blue-900/60 flex items-center space-x-1.5 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Download Resume</span>
              </button>
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Section Tabs */}
          <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
            <button
              onClick={() => setActiveSection('overview')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                activeSection === 'overview'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Profile & Follow-up</span>
              {followUpStatus === 'overdue' && (
                <span className="w-2 h-2 rounded-full bg-red-500" title="Overdue follow-up" />
              )}
              {followUpStatus === 'today' && (
                <span className="w-2 h-2 rounded-full bg-amber-500" title="Follow-up due today" />
              )}
            </button>
            <button
              onClick={() => setActiveSection('timeline')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                activeSection === 'timeline'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Notes & Activity</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-600 text-slate-700 dark:text-slate-200">
                {unifiedTimeline.length}
              </span>
            </button>
            <button
              onClick={() => setActiveSection('templates')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                activeSection === 'templates'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>WhatsApp & Email Templates</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {/* OVERVIEW TAB */}
          {activeSection === 'overview' && (
            <>
              {/* Follow-Up Reminder Card */}
              <div
                className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${
                  followUpStatus === 'overdue'
                    ? 'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-900/70'
                    : followUpStatus === 'today'
                    ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/70'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <CalendarClock
                      className={`w-4 h-4 ${
                        followUpStatus === 'overdue'
                          ? 'text-red-600 dark:text-red-400'
                          : followUpStatus === 'today'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-blue-600 dark:text-blue-400'
                      }`}
                    />
                    <h4 className="font-bold text-sm text-slate-950 dark:text-white">
                      Follow-up Reminder
                    </h4>
                    {followUpStatus === 'overdue' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300">
                        Overdue ({candidate.follow_up?.date})
                      </span>
                    )}
                    {followUpStatus === 'today' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                        Due Today
                      </span>
                    )}
                    {followUpStatus === 'upcoming' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                        Scheduled: {candidate.follow_up?.date}
                      </span>
                    )}
                  </div>

                  {candidate.follow_up && (
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={handleCompleteFollowUp}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg flex items-center space-x-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Done</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleClearFollowUp}
                        className="p-1 text-slate-400 hover:text-red-500"
                        title="Clear reminder"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <form onSubmit={handleSaveFollowUp} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-4 space-y-1">
                    <input
                      type="date"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      required
                    />
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setFollowUpDate(addDaysToLocalDate(0))}
                        className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-500 font-semibold"
                      >
                        Today
                      </button>
                      <button
                        type="button"
                        onClick={() => setFollowUpDate(addDaysToLocalDate(1))}
                        className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-500 font-semibold"
                      >
                        Tomorrow
                      </button>
                      <button
                        type="button"
                        onClick={() => setFollowUpDate(addDaysToLocalDate(3))}
                        className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-500 font-semibold"
                      >
                        +3d
                      </button>
                    </div>
                  </div>
                  <div className="sm:col-span-6">
                    <input
                      type="text"
                      value={followUpNote}
                      onChange={(e) => setFollowUpNote(e.target.value)}
                      placeholder="Reminder note (e.g. Confirm interview availability, collect payslips)"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs"
                    >
                      Save
                    </button>
                  </div>
                </form>
              </div>

              {/* Status, Availability & Quick Outreach Row */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      Status:
                    </span>
                    <select
                      value={candidate.status || 'New'}
                      onChange={(e) => handleStatusChange(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="New">New</option>
                      <option value="Shortlisted">Shortlisted</option>
                      <option value="Interviewing">Interviewing</option>
                      <option value="Offered">Offered</option>
                      <option value="Hired">Hired</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      Availability:
                    </span>
                    <select
                      value={candidate.availability || getEffectiveAvailability(candidate) || ''}
                      onChange={(e) => handleAvailabilityChange(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="">Not specified</option>
                      <option value="Immediately">Immediately</option>
                      <option value="15 days">15 days</option>
                      <option value="30 days">30 days</option>
                      <option value="60+ days">60+ days</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setActiveSection('templates')}
                    className="px-3 py-1.5 rounded-xl bg-green-50 dark:bg-green-950/50 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-900 text-xs font-bold hover:bg-green-100 flex items-center space-x-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Message Templates</span>
                  </button>
                  <button
                    onClick={() => setActiveSection('timeline')}
                    className="px-3 py-1.5 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center space-x-1.5"
                  >
                    <StickyNote className="w-3.5 h-3.5" />
                    <span>Add Note</span>
                  </button>
                </div>
              </div>

              {/* Editable Fields Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-slate-50/70 dark:bg-slate-800/30 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                {renderEditableField('email', 'Email Address', <Mail className="w-4 h-4" />)}
                {renderEditableField('phone', 'Phone Number', <Phone className="w-4 h-4" />)}
                {renderEditableField('job_title', 'Job Title', <Briefcase className="w-4 h-4" />)}
                {renderEditableField('department', 'Department', <Building2 className="w-4 h-4" />)}
                {renderEditableField('seniority', 'Seniority', <UserCheck className="w-4 h-4" />)}
                {renderEditableField(
                  'total_experience_years',
                  'Total Experience (Yrs)',
                  <Clock className="w-4 h-4" />,
                  'number'
                )}
                {renderEditableField('current_employer', 'Current Employer', <Building2 className="w-4 h-4" />)}
                {renderEditableField('city', 'City', <MapPin className="w-4 h-4" />)}
                {renderEditableField('state', 'State', <MapPin className="w-4 h-4" />)}
                {renderEditableField('expected_salary', 'Expected Salary', <DollarSign className="w-4 h-4" />)}
                {renderEditableField('notice_period', 'Notice Period', <Clock className="w-4 h-4" />)}
                {renderEditableField('highest_education', 'Highest Education', <GraduationCap className="w-4 h-4" />)}
              </div>

              {/* Summary */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-950 dark:text-white">Professional Summary</h4>
                  {editingField !== 'summary' && (
                    <button
                      onClick={() => {
                        setEditValues({ ...candidate });
                        setEditingField('summary');
                      }}
                      className="text-xs text-slate-400 hover:text-blue-600 flex items-center space-x-1 font-semibold"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}
                </div>
                {editingField === 'summary' ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={editValues.summary || ''}
                      onChange={(e) => setEditValues({ ...editValues, summary: e.target.value })}
                      className="w-full p-3 rounded-xl border border-blue-500 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                    />
                    <div className="flex justify-end space-x-2">
                      <button
                        onClick={() => setEditingField(null)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSaveField('summary')}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold"
                      >
                        Save Summary
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {candidate.summary || 'No summary available.'}
                  </div>
                )}
              </div>

              {/* Skills & Tags */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2.5">
                  <h4 className="font-bold text-sm text-slate-950 dark:text-white">Skills & Tools</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {(candidate.skills || []).map((s, idx) => (
                      <span
                        key={`skill-${idx}`}
                        className="px-2.5 py-1 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 rounded-lg text-xs font-semibold border border-blue-200 dark:border-blue-900"
                      >
                        {s}
                      </span>
                    ))}
                    {(candidate.tools || []).map((t, idx) => (
                      <span
                        key={`tool-${idx}`}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700"
                      >
                        {t}
                      </span>
                    ))}
                    {(!candidate.skills || candidate.skills.length === 0) &&
                      (!candidate.tools || candidate.tools.length === 0) && (
                        <span className="text-xs text-slate-400">No skills parsed yet.</span>
                      )}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h4 className="font-bold text-sm text-slate-950 dark:text-white">Custom Tags</h4>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(candidate.tags || []).map((t, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 rounded-lg text-xs font-semibold border border-purple-200 dark:border-purple-900"
                      >
                        <span>{t}</span>
                        <button onClick={() => handleRemoveTag(t)} className="hover:text-red-500">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      placeholder="Add custom tag..."
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddTag()}
                      className="px-3 py-1.5 bg-blue-600 text-white font-bold rounded-lg text-xs hover:bg-blue-700"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Quick:</span>
                    {SUGGESTED_TAGS.filter((t) => !(candidate.tags || []).includes(t)).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleAddTag(tag)}
                        className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-purple-50 hover:text-purple-700 dark:hover:bg-purple-950/50 dark:hover:text-purple-300 font-semibold transition-colors"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* NOTES & ACTIVITY TIMELINE TAB */}
          {activeSection === 'timeline' && (
            <div className="space-y-5">
              {/* Composer */}
              <form
                onSubmit={handleAddTimelineEntry}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => setComposerType('note')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all ${
                        composerType === 'note'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <StickyNote className="w-3.5 h-3.5" />
                      <span>Add Note</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposerType('call')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all ${
                        composerType === 'call'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>Log Call</span>
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Logging as <strong className="text-slate-700 dark:text-slate-200">{currentUserName}</strong>
                  </span>
                </div>

                <textarea
                  rows={2}
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  placeholder={
                    composerType === 'call'
                      ? 'Call summary (e.g. Spoke with candidate, 30 days negotiable notice, interested in Bengaluru role)...'
                      : 'Add an internal note about this candidate...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!composerText.trim()}
                    className={`px-4 py-2 text-white font-bold rounded-xl text-xs shadow-xs disabled:opacity-40 flex items-center space-x-1.5 ${
                      composerType === 'call'
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{composerType === 'call' ? 'Log Call Activity' : 'Save Note'}</span>
                  </button>
                </div>
              </form>

              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'all', label: 'All Activity' },
                  { key: 'note', label: 'Notes' },
                  { key: 'call', label: 'Calls' },
                  { key: 'whatsapp', label: 'Messages' },
                  { key: 'status', label: 'Status Changes' },
                  { key: 'followup', label: 'Follow-ups' }
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setTimelineFilter(tab.key as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      timelineFilter === tab.key
                        ? 'bg-slate-900 text-white dark:bg-blue-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Timeline List */}
              {filteredTimeline.length === 0 ? (
                <div className="py-12 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/30 border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  No activity recorded yet for this filter. Add a note, log a call, or send a template message to begin tracking.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredTimeline.map((item) => {
                    const visual = getActivityVisual(item.type);
                    const dateObj = new Date(item.date);
                    return (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-start gap-3"
                      >
                        <div className={`p-2 rounded-xl shrink-0 mt-0.5 ${visual.ring}`}>
                          {visual.icon}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center space-x-2">
                              <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase ${visual.ring}`}>
                                {visual.badge}
                              </span>
                              <span className="text-xs font-bold text-slate-950 dark:text-white">
                                {item.title}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                              {dateObj.toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric'
                              })}{' '}
                              •{' '}
                              {dateObj.toLocaleTimeString('en-IN', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                          {item.details && (
                            <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                              {item.details}
                            </p>
                          )}
                          <div className="text-[11px] text-slate-400">
                            Recorded by <span className="font-semibold text-slate-600 dark:text-slate-300">{item.user}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* MESSAGE TEMPLATES TAB */}
          {activeSection === 'templates' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {MESSAGE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setSelectedTemplateId(tpl.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        selectedTemplateId === tpl.id
                          ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>

                {openings.length > 0 && (
                  <div className="flex items-center space-x-2">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      Job Opening:
                    </span>
                    <select
                      value={selectedOpeningId}
                      onChange={(e) => setSelectedOpeningId(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white max-w-[220px]"
                    >
                      <option value="">Use Candidate Job Title</option>
                      {openings.map((op) => {
                        const cl = clients.find((c) => c.id === op.clientId);
                        return (
                          <option key={op.id} value={op.id}>
                            {op.title} {cl ? `(${cl.company_name})` : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <div className="flex items-center space-x-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                    <span>
                      Auto-filled placeholders:{' '}
                      <code className="px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 font-mono text-[10px]">
                        {'{name}'}
                      </code>{' '}
                      <code className="px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 font-mono text-[10px]">
                        {'{job_title}'}
                      </code>{' '}
                      <code className="px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 font-mono text-[10px]">
                        {'{company}'}
                      </code>
                    </span>
                  </div>
                  <span>
                    To: <strong className="text-slate-700 dark:text-slate-200">{candidate.phone || 'No phone'}</strong> •{' '}
                    <strong className="text-slate-700 dark:text-slate-200">{candidate.email || 'No email'}</strong>
                  </span>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Email Subject
                  </label>
                  <input
                    type="text"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Message Body (Editable before sending)
                  </label>
                  <textarea
                    rows={8}
                    value={customBody}
                    onChange={(e) => setCustomBody(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white leading-relaxed"
                  />
                </div>

                {(!candidate.phone || !candidate.email) && (
                  <div className="flex items-center space-x-2 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-900">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {!candidate.phone && !candidate.email
                        ? 'Phone and email are missing on this profile — WhatsApp and Email will open with the message ready to pick a recipient.'
                        : !candidate.phone
                        ? 'Phone number is missing — WhatsApp will open so you can select the contact manually.'
                        : 'Email address is missing — your mail client will open with the subject and body prefilled.'}
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleLogWhatsAppSent}
                    className="px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl text-xs shadow-sm flex items-center space-x-2 transition-all"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Open in WhatsApp</span>
                  </a>

                  <a
                    href={emailHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleLogEmailSent}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-sm flex items-center space-x-2 transition-all"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Open in Email App</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="px-3.5 py-2.5 bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Text</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
