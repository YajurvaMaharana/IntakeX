import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  FileText,
  FileSpreadsheet,
  ShieldCheck,
  Building2,
  Upload,
  Trash2,
  Check,
  Loader2,
  Edit3,
  EyeOff
} from 'lucide-react';
import type { Candidate, Client, JobOpening } from '../App';
import { getEffectiveAvailability } from '../App';
import {
  CompanyBranding,
  exportCandidatesClientPDF,
  exportCandidatesClientExcel,
  resizeLogoFileToDataUrl
} from '../utils/clientShareExport';

interface ShareWithClientModalProps {
  candidates: Candidate[];
  branding: CompanyBranding;
  hasCustomBranding: boolean;
  clients: Client[];
  openings: JobOpening[];
  onSaveBranding: (next: CompanyBranding) => Promise<void>;
  onClose: () => void;
  showToast: (msg: string) => void;
}

export default function ShareWithClientModal({
  candidates: initialCandidates,
  branding,
  hasCustomBranding,
  clients,
  openings,
  onSaveBranding,
  onClose,
  showToast
}: ShareWithClientModalProps) {
  const [selectedList, setSelectedList] = useState<Candidate[]>(initialCandidates);
  const [companyName, setCompanyName] = useState<string>(branding.company_name || 'InTakeX Staffing');
  const [tagline, setTagline] = useState<string>(branding.tagline || 'Confidential Candidate Presentation');
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(branding.logo_data_url || null);
  const [editingBranding, setEditingBranding] = useState<boolean>(!hasCustomBranding);
  const [savingBranding, setSavingBranding] = useState<boolean>(false);
  const [brandingSavedNotice, setBrandingSavedNotice] = useState<boolean>(false);

  const [preparedForPreset, setPreparedForPreset] = useState<string>('');
  const [customPreparedFor, setCustomPreparedFor] = useState<string>('');
  const [recruiterNote, setRecruiterNote] = useState<string>('');
  const [includeCoverSummary, setIncludeCoverSummary] = useState<boolean>(initialCandidates.length > 1);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);
  const [exportingExcel, setExportingExcel] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSelectedList(initialCandidates);
    setIncludeCoverSummary(initialCandidates.length > 1);
  }, [initialCandidates]);

  useEffect(() => {
    setCompanyName(branding.company_name || 'InTakeX Staffing');
    setTagline(branding.tagline || 'Confidential Candidate Presentation');
    setLogoDataUrl(branding.logo_data_url || null);
  }, [branding.company_name, branding.tagline, branding.logo_data_url]);

  const effectivePreparedFor =
    preparedForPreset === '__custom__' ? customPreparedFor.trim() : preparedForPreset;

  const currentBranding: CompanyBranding = {
    company_name: companyName.trim() || 'InTakeX Staffing',
    tagline: tagline.trim() || 'Confidential Candidate Presentation',
    logo_data_url: logoDataUrl
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a PNG, JPG, SVG, or WebP logo image.');
      return;
    }
    try {
      const resized = await resizeLogoFileToDataUrl(file);
      setLogoDataUrl(resized);
      setBrandingSavedNotice(false);
    } catch (err: any) {
      showToast(err?.message || 'Could not process logo image.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveBrandingClick = async () => {
    if (!companyName.trim()) {
      showToast('Please enter your company name.');
      return;
    }
    setSavingBranding(true);
    try {
      await onSaveBranding(currentBranding);
      setBrandingSavedNotice(true);
      setEditingBranding(false);
      setTimeout(() => setBrandingSavedNotice(false), 3000);
    } finally {
      setSavingBranding(false);
    }
  };

  const persistBrandingIfDirty = async () => {
    const isDirty =
      currentBranding.company_name !== (branding.company_name || '') ||
      (currentBranding.tagline || '') !== (branding.tagline || '') ||
      (currentBranding.logo_data_url || null) !== (branding.logo_data_url || null);
    if (isDirty && companyName.trim()) {
      try {
        await onSaveBranding(currentBranding);
      } catch {
        // Non-blocking: still let export succeed with current in-memory branding
      }
    }
  };

  const handleExportPdf = async () => {
    if (selectedList.length === 0) return;
    setExportingPdf(true);
    try {
      await persistBrandingIfDirty();
      await exportCandidatesClientPDF(selectedList, {
        branding: currentBranding,
        preparedFor: effectivePreparedFor,
        recruiterNote: recruiterNote.trim(),
        includeCoverSummary: selectedList.length > 1 && includeCoverSummary
      });
      showToast(
        selectedList.length === 1
          ? `Downloaded client-safe 1-page PDF for ${selectedList[0].full_name || 'candidate'}.`
          : `Downloaded combined PDF with ${selectedList.length} candidate profiles.`
      );
    } catch (err: any) {
      console.error('PDF export failed:', err);
      showToast('Failed to generate PDF. Please try again.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportExcel = async () => {
    if (selectedList.length === 0) return;
    setExportingExcel(true);
    try {
      await persistBrandingIfDirty();
      exportCandidatesClientExcel(selectedList, {
        branding: currentBranding,
        preparedFor: effectivePreparedFor,
        recruiterNote: recruiterNote.trim()
      });
      showToast(
        `Downloaded client-safe Excel file for ${selectedList.length} candidate${
          selectedList.length === 1 ? '' : 's'
        }.`
      );
    } catch (err: any) {
      console.error('Excel export failed:', err);
      showToast('Failed to generate Excel file. Please try again.');
    } finally {
      setExportingExcel(false);
    }
  };

  const isSingle = selectedList.length === 1;
  const singleCand = selectedList[0];

  // Build dropdown options from Openings (with Client name) + Clients
  const clientMap = new Map(clients.map((cl) => [cl.id, cl.company_name]));
  const presetOptions: string[] = [];
  openings.forEach((op) => {
    const clName = clientMap.get(op.clientId);
    presetOptions.push(clName ? `${clName} — ${op.title}` : op.title);
  });
  clients.forEach((cl) => {
    if (!presetOptions.some((p) => p === cl.company_name)) {
      presetOptions.push(cl.company_name);
    }
  });

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1.5 min-w-0">
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white truncate">
              {isSingle
                ? `Share with Client — ${singleCand.full_name || 'Candidate'}`
                : `Share Shortlist with Client (${selectedList.length} Candidates)`}
            </h3>
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
              <EyeOff className="w-3.5 h-3.5 shrink-0" />
              <span>Phone numbers & email addresses are automatically hidden</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Agency Branding Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center space-x-3 min-w-0">
                {logoDataUrl ? (
                  <div className="h-11 max-w-[110px] px-2 bg-white rounded-xl border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                    <img
                      src={logoDataUrl}
                      alt="Company logo"
                      className="max-h-9 max-w-[96px] object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-blue-600 text-white font-extrabold flex items-center justify-center text-sm shrink-0 shadow-sm">
                    <Building2 className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      Agency Header Branding
                    </span>
                    {brandingSavedNotice && (
                      <span className="inline-flex items-center text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        <Check className="w-3 h-3 mr-0.5" /> Saved
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-sm text-slate-950 dark:text-white truncate">
                    {companyName || 'InTakeX Staffing'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {tagline || 'Confidential Candidate Presentation'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingBranding(!editingBranding)}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 flex items-center space-x-1.5 shrink-0 transition-all"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{editingBranding ? 'Hide' : 'Edit Branding'}</span>
              </button>
            </div>

            {editingBranding && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Your Company Name *
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      maxLength={200}
                      placeholder="e.g. Apex Staffing Solutions"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Tagline / Subtitle
                    </label>
                    <input
                      type="text"
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      maxLength={200}
                      placeholder="e.g. Executive Recruitment Partner"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center space-x-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center space-x-1.5 transition-all"
                    >
                      <Upload className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>{logoDataUrl ? 'Change Logo' : 'Upload Company Logo'}</span>
                    </button>
                    {logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setLogoDataUrl(null)}
                        className="px-2.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 text-xs font-bold flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveBrandingClick}
                    disabled={savingBranding || !companyName.trim()}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm"
                  >
                    {savingBranding ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>Save Branding</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Saved once for your whole team — appears on every client PDF and Excel export.
                </p>
              </div>
            )}
          </div>

          {/* Client / Role Presentation Details */}
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                Prepared For (Optional Client / Role)
              </label>
              <select
                value={preparedForPreset}
                onChange={(e) => setPreparedForPreset(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              >
                <option value="">None (Generic Client Presentation)</option>
                {presetOptions.map((opt, idx) => (
                  <option key={idx} value={opt}>
                    {opt}
                  </option>
                ))}
                <option value="__custom__">Type custom client / role name...</option>
              </select>
              {preparedForPreset === '__custom__' && (
                <input
                  type="text"
                  value={customPreparedFor}
                  onChange={(e) => setCustomPreparedFor(e.target.value)}
                  placeholder="e.g. Reliance Retail — Senior Accounts Executive"
                  className="mt-2 w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                Recruiter Highlight Note for Client (Optional)
              </label>
              <textarea
                rows={2}
                value={recruiterNote}
                onChange={(e) => setRecruiterNote(e.target.value)}
                maxLength={350}
                placeholder="Optional note shown on the PDF (e.g. Screened for GST & Tally Prime proficiency; available for interviews this week)."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>

            {selectedList.length > 1 && (
              <label className="flex items-center space-x-2.5 p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeCoverSummary}
                  onChange={(e) => setIncludeCoverSummary(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Include a Shortlist Comparison Cover Page before the {selectedList.length} individual one-page profiles
                </span>
              </label>
            )}
          </div>

          {/* Included Candidates List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Included in Export ({selectedList.length})
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center space-x-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>1 clean A4 page per candidate</span>
              </span>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {selectedList.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-800 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 dark:text-white truncate">
                      {c.full_name || 'Unnamed Candidate'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {c.job_title || 'General'} •{' '}
                      {c.total_experience_years !== null && c.total_experience_years !== undefined
                        ? `${c.total_experience_years} yrs`
                        : 'Exp N/A'}{' '}
                      • {c.city || 'India'} • {getEffectiveAvailability(c) || c.notice_period || 'Notice N/A'}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold">
                      Contact hidden
                    </span>
                    {selectedList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setSelectedList((prev) => prev.filter((item) => item.id !== c.id))}
                        className="p-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                        title="Remove from this export"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-5 sm:p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-300 dark:hover:bg-slate-700 transition-all"
          >
            Cancel
          </button>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exportingExcel || exportingPdf || selectedList.length === 0}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow-sm shadow-emerald-600/20 flex items-center justify-center space-x-2 transition-all"
            >
              {exportingExcel ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-4 h-4" />
              )}
              <span>Export Excel (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exportingPdf || exportingExcel || selectedList.length === 0}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-blue-600/25 flex items-center justify-center space-x-2 transition-all"
            >
              {exportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              <span>
                {isSingle
                  ? 'Download 1-Page Profile PDF'
                  : `Download Combined PDF (${selectedList.length})`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
