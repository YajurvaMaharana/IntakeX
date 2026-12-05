import React, { useState, useMemo } from 'react';
import {
  Briefcase,
  Building2,
  MapPin,
  Search,
  UserPlus,
  GripVertical,
  Eye,
  Trash2,
  Clock,
  Sparkles,
  X,
  CheckCircle2,
  History,
  Users
} from 'lucide-react';
import type { Candidate, Client, JobOpening, PipelineEntry, PipelineStage } from '../App';

export const PIPELINE_STAGES: PipelineStage[] = [
  'Sourced',
  'Shortlisted',
  'Submitted to Client',
  'Interview',
  'Offered',
  'Placed',
  'Rejected'
];

const STAGE_STYLES: Record<PipelineStage, { headerBg: string; dot: string; countBg: string }> = {
  'Sourced': {
    headerBg: 'border-t-slate-400',
    dot: 'bg-slate-400',
    countBg: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
  },
  'Shortlisted': {
    headerBg: 'border-t-blue-500',
    dot: 'bg-blue-500',
    countBg: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
  },
  'Submitted to Client': {
    headerBg: 'border-t-indigo-500',
    dot: 'bg-indigo-500',
    countBg: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
  },
  'Interview': {
    headerBg: 'border-t-purple-500',
    dot: 'bg-purple-500',
    countBg: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
  },
  'Offered': {
    headerBg: 'border-t-amber-500',
    dot: 'bg-amber-500',
    countBg: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
  },
  'Placed': {
    headerBg: 'border-t-emerald-500',
    dot: 'bg-emerald-500',
    countBg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
  },
  'Rejected': {
    headerBg: 'border-t-red-500',
    dot: 'bg-red-500',
    countBg: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
  }
};

interface PipelineViewProps {
  openings: JobOpening[];
  clients: Client[];
  candidates: Candidate[];
  pipelineEntries: PipelineEntry[];
  selectedOpeningId: string | null;
  onSelectOpening: (openingId: string) => void;
  onMoveStage: (entry: PipelineEntry, newStage: PipelineStage) => Promise<void>;
  onAddToPipeline: (openingId: string, candidateId: string, stage: PipelineStage) => Promise<void>;
  onRemoveFromPipeline: (entryId: string) => Promise<void>;
  onViewCandidate: (candidate: Candidate) => void;
  onNavigateOpenings: () => void;
}

function formatShortDate(iso?: string) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) +
      ', ' +
      d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function PipelineView({
  openings,
  clients,
  candidates,
  pipelineEntries,
  selectedOpeningId,
  onSelectOpening,
  onMoveStage,
  onAddToPipeline,
  onRemoveFromPipeline,
  onViewCandidate,
  onNavigateOpenings
}: PipelineViewProps) {
  const activeOpeningId = useMemo(() => {
    if (selectedOpeningId && openings.some(o => o.id === selectedOpeningId)) {
      return selectedOpeningId;
    }
    return openings[0]?.id || null;
  }, [selectedOpeningId, openings]);

  const activeOpening = openings.find(o => o.id === activeOpeningId) || null;
  const activeClient = activeOpening ? clients.find(c => c.id === activeOpening.clientId) : null;

  const [searchQuery, setSearchQuery] = useState('');
  const [draggingEntryId, setDraggingEntryId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<PipelineStage | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [candidateSearch, setCandidateSearch] = useState('');
  const [selectedStageForAdd, setSelectedStageForAdd] = useState<PipelineStage>('Sourced');

  const openingEntries = useMemo(() => {
    if (!activeOpeningId) return [];
    return pipelineEntries.filter(e => e.openingId === activeOpeningId);
  }, [pipelineEntries, activeOpeningId]);

  const candidateMap = useMemo(() => {
    const map = new Map<string, Candidate>();
    candidates.forEach(c => map.set(c.id, c));
    return map;
  }, [candidates]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return openingEntries;
    return openingEntries.filter(entry => {
      const cand = candidateMap.get(entry.candidateId);
      if (!cand) return false;
      return [
        cand.full_name,
        cand.job_title,
        cand.email,
        cand.city,
        ...(cand.skills || [])
      ].some(val => val && val.toLowerCase().includes(q));
    });
  }, [openingEntries, candidateMap, searchQuery]);

  const availableCandidatesToAdd = useMemo(() => {
    const existingIds = new Set(openingEntries.map(e => e.candidateId));
    const q = candidateSearch.trim().toLowerCase();
    return candidates.filter(c => {
      if (existingIds.has(c.id)) return false;
      if (!q) return true;
      return [c.full_name, c.job_title, c.email, c.city, ...(c.skills || [])].some(
        v => v && v.toLowerCase().includes(q)
      );
    });
  }, [candidates, openingEntries, candidateSearch]);

  const placedCount = openingEntries.filter(e => e.stage === 'Placed').length;
  const activeCount = openingEntries.filter(e => e.stage !== 'Rejected' && e.stage !== 'Placed').length;

  const handleDragStart = (e: React.DragEvent, entryId: string) => {
    setDraggingEntryId(entryId);
    e.dataTransfer.setData('text/plain', entryId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggingEntryId(null);
    setDragOverStage(null);
  };

  const handleDragOver = (e: React.DragEvent, stage: PipelineStage) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStage !== stage) {
      setDragOverStage(stage);
    }
  };

  const handleDrop = async (e: React.DragEvent, targetStage: PipelineStage) => {
    e.preventDefault();
    const entryId = e.dataTransfer.getData('text/plain') || draggingEntryId;
    setDraggingEntryId(null);
    setDragOverStage(null);

    if (!entryId) return;
    const entry = openingEntries.find(item => item.id === entryId);
    if (!entry || entry.stage === targetStage) return;

    await onMoveStage(entry, targetStage);
  };

  if (openings.length === 0) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
          <Briefcase className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-bold text-slate-950 dark:text-white">No Job Openings Yet</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Create a job opening first to organize candidates across Sourced, Shortlisted, Submitted to Client, Interview, Offered, Placed, and Rejected stages.
        </p>
        <button
          onClick={onNavigateOpenings}
          className="px-5 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-xs shadow-md hover:bg-blue-700 transition-all"
        >
          Go to Job Openings
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Opening Selector Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 shrink-0">
              Job Opening:
            </label>
            <select
              value={activeOpeningId || ''}
              onChange={(e) => onSelectOpening(e.target.value)}
              className="flex-1 max-w-md px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {openings.map(op => {
                const cl = clients.find(c => c.id === op.clientId);
                const count = pipelineEntries.filter(p => p.openingId === op.id).length;
                return (
                  <option key={op.id} value={op.id}>
                    {op.title} — {cl?.company_name || 'Unknown Client'} ({op.status}) [{count}]
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter board candidates..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-blue-600 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/20 hover:bg-blue-700 transition-all flex items-center space-x-1.5 shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Candidate</span>
            </button>
          </div>
        </div>

        {/* Active Opening Metadata Strip */}
        {activeOpening && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center space-x-1.5 font-semibold text-slate-900 dark:text-white">
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                <span>{activeClient?.company_name || 'Client'}</span>
              </span>
              <span className="inline-flex items-center space-x-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{activeOpening.city}</span>
              </span>
              <span>{activeOpening.department}</span>
              <span>{activeOpening.salary_range}</span>
              <span>{activeOpening.experience_required}</span>
            </div>

            <div className="flex items-center space-x-4 font-semibold">
              <span className="text-slate-500 dark:text-slate-400">
                In Pipeline: <strong className="text-slate-950 dark:text-white">{openingEntries.length}</strong>
              </span>
              <span className="text-blue-600 dark:text-blue-400">
                Active: <strong>{activeCount}</strong>
              </span>
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center space-x-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Placed: <strong>{placedCount} / {activeOpening.vacancies}</strong></span>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Drag Hint */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
        <span>Drag candidate cards between columns to update their stage. Every transition is recorded with timestamp in candidate history.</span>
      </div>

      {/* 7-Column Kanban Board */}
      <div className="overflow-x-auto pb-4">
        <div className="grid grid-cols-7 gap-3.5 min-w-[1480px]">
          {PIPELINE_STAGES.map(stage => {
            const colEntries = filteredEntries
              .filter(e => e.stage === stage)
              .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
            const style = STAGE_STYLES[stage];
            const isDropTarget = dragOverStage === stage;

            return (
              <div
                key={stage}
                onDragOver={(e) => handleDragOver(e, stage)}
                onDragLeave={() => {
                  if (dragOverStage === stage) setDragOverStage(null);
                }}
                onDrop={(e) => handleDrop(e, stage)}
                className={`flex flex-col rounded-2xl border-t-4 ${style.headerBg} border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/70 min-h-[520px] transition-all ${
                  isDropTarget
                    ? 'ring-2 ring-blue-500 bg-blue-50/70 dark:bg-blue-950/30 border-blue-400'
                    : ''
                }`}
              >
                {/* Column Header */}
                <div className="p-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center space-x-2 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${style.dot}`} />
                    <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate" title={stage}>
                      {stage}
                    </h4>
                  </div>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${style.countBg}`}>
                    {colEntries.length}
                  </span>
                </div>

                {/* Column Cards */}
                <div className="p-2.5 space-y-2.5 flex-1">
                  {colEntries.length === 0 ? (
                    <div className={`h-24 rounded-xl border border-dashed flex items-center justify-center text-[11px] font-medium transition-colors ${
                      isDropTarget
                        ? 'border-blue-400 text-blue-600 dark:text-blue-300 bg-blue-50/50 dark:bg-blue-950/20'
                        : 'border-slate-300/80 dark:border-slate-800 text-slate-400 dark:text-slate-500'
                    }`}>
                      {isDropTarget ? `Drop to move to ${stage}` : 'Drop candidate here'}
                    </div>
                  ) : (
                    colEntries.map(entry => {
                      const cand = candidateMap.get(entry.candidateId);
                      if (!cand) return null;
                      const isDragging = draggingEntryId === entry.id;
                      const openingHistoryCount = (cand.stage_history || []).filter(
                        h => h.openingId === activeOpeningId
                      ).length;

                      return (
                        <div
                          key={entry.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, entry.id)}
                          onDragEnd={handleDragEnd}
                          className={`group bg-white dark:bg-slate-900 rounded-xl p-3 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-blue-400 dark:hover:border-blue-600 cursor-grab active:cursor-grabbing transition-all space-y-2.5 ${
                            isDragging ? 'opacity-40 scale-95 ring-2 ring-blue-500' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start space-x-1.5 min-w-0">
                              <GripVertical className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 mt-0.5 shrink-0 group-hover:text-slate-500" />
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onViewCandidate(cand)}
                                  className="font-bold text-xs text-slate-950 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 text-left leading-snug line-clamp-2"
                                >
                                  {cand.full_name || 'Unnamed Candidate'}
                                </button>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                  {cand.job_title || 'General'}
                                </p>
                              </div>
                            </div>

                            {typeof entry.matchScore === 'number' && (
                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                                entry.matchScore >= 80
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                              }`}>
                                {entry.matchScore}%
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400">
                            {cand.total_experience_years !== null && (
                              <span>{cand.total_experience_years} yrs</span>
                            )}
                            {cand.city && (
                              <span className="truncate max-w-[90px]">• {cand.city}</span>
                            )}
                            {cand.notice_period && (
                              <span className="truncate max-w-[80px]">• {cand.notice_period}</span>
                            )}
                          </div>

                          <div className="flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800">
                            <span className="inline-flex items-center space-x-1 truncate" title={`Updated ${formatShortDate(entry.updatedAt)}`}>
                              <Clock className="w-3 h-3 shrink-0" />
                              <span className="truncate">{formatShortDate(entry.updatedAt)}</span>
                            </span>
                            {openingHistoryCount > 0 && (
                              <span
                                className="inline-flex items-center space-x-0.5 text-blue-600 dark:text-blue-400 font-semibold shrink-0"
                                title={`${openingHistoryCount} stage updates recorded`}
                              >
                                <History className="w-3 h-3" />
                                <span>{openingHistoryCount}</span>
                              </span>
                            )}
                          </div>

                          {/* Card Quick Actions */}
                          <div className="flex items-center justify-between gap-1.5 pt-1">
                            <select
                              value={entry.stage}
                              onChange={(e) => onMoveStage(entry, e.target.value as PipelineStage)}
                              aria-label="Move candidate stage"
                              className="flex-1 min-w-0 text-[10px] font-semibold px-1.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            >
                              {PIPELINE_STAGES.map(s => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => onViewCandidate(cand)}
                              className="p-1 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors"
                              title="View profile & stage history"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Remove ${cand.full_name} from this opening's pipeline?`)) {
                                  onRemoveFromPipeline(entry.id);
                                }
                              }}
                              className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                              title="Remove from pipeline"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Candidate to Opening Pipeline Modal */}
      {showAddModal && activeOpening && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-base text-slate-950 dark:text-white">
                  Add Candidate to "{activeOpening.title}"
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Select a candidate from your vault and choose their initial stage.
                </p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 border-b border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={candidateSearch}
                    onChange={(e) => setCandidateSearch(e.target.value)}
                    placeholder="Search vault candidates..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <select
                  value={selectedStageForAdd}
                  onChange={(e) => setSelectedStageForAdd(e.target.value as PipelineStage)}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  {PIPELINE_STAGES.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-2">
              {availableCandidatesToAdd.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 flex flex-col items-center space-y-2">
                  <Users className="w-7 h-7 text-slate-300 dark:text-slate-700" />
                  <span>No matching vault candidates available to add.</span>
                </div>
              ) : (
                availableCandidatesToAdd.map(cand => (
                  <div
                    key={cand.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-slate-950 dark:text-white truncate">
                        {cand.full_name || 'Unnamed Candidate'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {cand.job_title || 'General'} • {cand.department || 'Other'}
                        {cand.total_experience_years !== null ? ` • ${cand.total_experience_years} yrs` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await onAddToPipeline(activeOpening.id, cand.id, selectedStageForAdd);
                      }}
                      className="px-3 py-1.5 bg-blue-600 text-white font-bold rounded-lg text-xs hover:bg-blue-700 transition-colors shrink-0 flex items-center space-x-1"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Add</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
