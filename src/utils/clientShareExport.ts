import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import type { Candidate } from '../App';
import { getEffectiveAvailability } from '../App';

export interface CompanyBranding {
  company_name: string;
  tagline?: string | null;
  logo_data_url?: string | null;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ClientExportOptions {
  branding: CompanyBranding;
  preparedFor?: string;
  recruiterNote?: string;
  includeCoverSummary?: boolean;
}

const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_REGEX = /(?:\+?\d[\d\s\-().]{7,}\d)/g;

/**
 * Strips any accidental email addresses or phone numbers from free-text fields
 * before exporting to a client-facing PDF or Excel file.
 */
export function redactContactInfo(text?: string | null): string {
  if (!text) return '';
  return text
    .replace(EMAIL_REGEX, '[email withheld]')
    .replace(PHONE_REGEX, '[phone withheld]')
    .trim();
}

function sanitizeFilename(raw: string): string {
  return (
    raw
      .replace(/[^a-zA-Z0-9_\-\s]/g, '')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 60) || 'export'
  );
}

function formatLocation(c: Candidate): string {
  const parts = [c.city, c.state, c.country].filter((v) => v && v.trim());
  if (parts.length === 0) return 'Not specified';
  return parts.join(', ');
}

function formatShortLocation(c: Candidate): string {
  const parts = [c.city, c.state].filter((v) => v && v.trim());
  if (parts.length > 0) return parts.join(', ');
  return c.country || 'Not specified';
}

function formatExperience(c: Candidate): string {
  if (c.total_experience_years === null || c.total_experience_years === undefined) {
    return 'Not specified';
  }
  const n = Number(c.total_experience_years);
  if (Number.isNaN(n)) return 'Not specified';
  if (n === 0) return 'Fresher (0 yrs)';
  return `${n} ${n === 1 ? 'Year' : 'Years'}`;
}

function formatAvailability(c: Candidate): string {
  const effective = getEffectiveAvailability(c);
  if (effective && c.notice_period && c.notice_period.toLowerCase() !== effective.toLowerCase()) {
    return `${effective} (${c.notice_period})`;
  }
  return effective || c.notice_period || 'On Request';
}

function formatShortAvailability(c: Candidate): string {
  return getEffectiveAvailability(c) || c.notice_period || 'On Request';
}

function getCompanyInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'IX';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

/**
 * Loads an image file (PNG, JPG, WebP, SVG) and scales it onto an offscreen
 * canvas so it fits neatly in Firestore and renders crisply in jsPDF.
 */
export function resizeLogoFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read logo file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const maxW = 320;
        const maxH = 110;
        let targetW = img.naturalWidth || maxW;
        let targetH = img.naturalHeight || maxH;
        const ratio = Math.min(maxW / targetW, maxH / targetH, 1);
        targetW = Math.max(1, Math.round(targetW * ratio));
        targetH = Math.max(1, Math.round(targetH * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        let dataUrl = canvas.toDataURL('image/png');
        if (dataUrl.length > 220000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

interface LoadedLogo {
  dataUrl: string;
  format: 'PNG' | 'JPEG';
  width: number;
  height: number;
}

function loadLogoDimensions(dataUrl?: string | null): Promise<LoadedLogo | null> {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const format: 'PNG' | 'JPEG' = dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')
        ? 'JPEG'
        : 'PNG';
      resolve({
        dataUrl,
        format,
        width: img.naturalWidth || 200,
        height: img.naturalHeight || 80
      });
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function drawAgencyHeader(
  doc: jsPDF,
  branding: CompanyBranding,
  logo: LoadedLogo | null,
  badgeText: string,
  preparedFor?: string
) {
  const pageWidth = 210;
  const margin = 15;
  const companyName = (branding.company_name || 'InTakeX Staffing').trim();
  const tagline = (branding.tagline || 'Confidential Candidate Presentation').trim();
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  // Top navy accent strip
  doc.setFillColor(30, 58, 138); // #1E3A8A
  doc.rect(0, 0, pageWidth, 3.2, 'F');

  let textStartX = margin;

  if (logo) {
    const maxLogoW = 34;
    const maxLogoH = 13;
    const scale = Math.min(maxLogoW / logo.width, maxLogoH / logo.height);
    const drawW = logo.width * scale;
    const drawH = logo.height * scale;
    const logoY = 10 + (maxLogoH - drawH) / 2;
    try {
      doc.addImage(logo.dataUrl, logo.format, margin, logoY, drawW, drawH);
      textStartX = margin + drawW + 4;
    } catch {
      // Fallback to monogram if addImage fails
      drawMonogram(doc, margin, 10.5, companyName);
      textStartX = margin + 15;
    }
  } else {
    drawMonogram(doc, margin, 10.5, companyName);
    textStartX = margin + 15;
  }

  // Company name & tagline
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(15, 23, 42); // #0F172A
  const maxNameWidth = 92;
  const truncatedName = doc.splitTextToSize(companyName, maxNameWidth)[0] || companyName;
  doc.text(truncatedName, textStartX, 15.8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139); // #64748B
  const truncatedTagline = doc.splitTextToSize(tagline, maxNameWidth)[0] || tagline;
  doc.text(truncatedTagline, textStartX, 20.8);

  // Right-side document metadata
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(37, 99, 235); // #2563EB
  doc.text(badgeText.toUpperCase(), pageWidth - margin, 13.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105); // #475569
  doc.text(`Date: ${todayLabel}`, pageWidth - margin, 18.2, { align: 'right' });

  if (preparedFor && preparedFor.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    const prepText = doc.splitTextToSize(`Prepared for: ${preparedFor.trim()}`, 72)[0];
    doc.text(prepText, pageWidth - margin, 22.8, { align: 'right' });
  }

  // Subtle horizontal rule
  doc.setDrawColor(226, 232, 240); // #E2E8F0
  doc.setLineWidth(0.35);
  doc.line(margin, 27, pageWidth - margin, 27);
}

function drawMonogram(doc: jsPDF, x: number, y: number, companyName: string) {
  doc.setFillColor(37, 99, 235);
  doc.roundedRect(x, y, 11.5, 11.5, 2.5, 2.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(getCompanyInitials(companyName), x + 5.75, y + 7.2, { align: 'center' });
}

function drawFooter(
  doc: jsPDF,
  companyName: string,
  pageNumber: number,
  totalPages: number
) {
  const pageWidth = 210;
  const margin = 15;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(margin, 281, pageWidth - margin, 281);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Confidential • Prepared by ${companyName} • Candidate phone & email hidden for privacy`,
    margin,
    286.5
  );
  doc.setFont('helvetica', 'bold');
  doc.text(`Page ${pageNumber} of ${totalPages}`, pageWidth - margin, 286.5, { align: 'right' });
}

function drawSectionHeading(doc: jsPDF, label: string, x: number, y: number) {
  doc.setFillColor(37, 99, 235);
  doc.rect(x, y - 3.2, 1.4, 3.6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 58, 138);
  doc.text(label.toUpperCase(), x + 3.4, y);
}

function drawChipRow(
  doc: jsPDF,
  items: string[],
  startX: number,
  startY: number,
  maxWidth: number,
  maxRows: number,
  variant: 'blue' | 'slate'
): number {
  const chipHeight = 5.8;
  const gapX = 2.2;
  const gapY = 2.2;
  let cursorX = startX;
  let cursorY = startY;
  let rowCount = 1;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);

  const cleanItems = items.map((s) => s.trim()).filter(Boolean);
  for (let i = 0; i < cleanItems.length; i++) {
    const rawLabel = cleanItems[i].length > 28 ? `${cleanItems[i].slice(0, 26)}…` : cleanItems[i];
    const textW = doc.getTextWidth(rawLabel);
    const chipW = textW + 5.6;

    if (cursorX + chipW > startX + maxWidth) {
      if (rowCount >= maxRows) {
        const remaining = cleanItems.length - i;
        if (remaining > 0) {
          const moreLabel = `+${remaining} more`;
          const moreW = doc.getTextWidth(moreLabel) + 5;
          if (cursorX + moreW <= startX + maxWidth) {
            doc.setFillColor(241, 245, 249);
            doc.roundedRect(cursorX, cursorY, moreW, chipHeight, 1.4, 1.4, 'F');
            doc.setTextColor(100, 116, 139);
            doc.text(moreLabel, cursorX + 2.5, cursorY + 4);
          }
        }
        break;
      }
      rowCount += 1;
      cursorX = startX;
      cursorY += chipHeight + gapY;
    }

    if (variant === 'blue') {
      doc.setFillColor(239, 246, 255); // #EFF6FF
      doc.setDrawColor(191, 219, 254); // #BFDBFE
      doc.setTextColor(30, 64, 175); // #1E40AF
    } else {
      doc.setFillColor(248, 250, 252); // #F8FAFC
      doc.setDrawColor(203, 213, 225); // #CBD5E1
      doc.setTextColor(51, 65, 85); // #334155
    }

    doc.setLineWidth(0.25);
    doc.roundedRect(cursorX, cursorY, chipW, chipHeight, 1.4, 1.4, 'FD');
    doc.text(rawLabel, cursorX + 2.8, cursorY + 4);
    cursorX += chipW + gapX;
  }

  return cursorY + chipHeight;
}

function drawCandidateProfilePage(
  doc: jsPDF,
  candidate: Candidate,
  options: ClientExportOptions,
  logo: LoadedLogo | null,
  pageNumber: number,
  totalPages: number
) {
  const margin = 15;
  const contentW = 180;
  const companyName = (options.branding.company_name || 'InTakeX Staffing').trim();

  drawAgencyHeader(doc, options.branding, logo, 'Candidate Profile', options.preparedFor);

  // 1. Candidate Hero Card (y: 31..58)
  const heroY = 31.5;
  const heroH = 26.5;
  doc.setFillColor(248, 250, 252); // #F8FAFC
  doc.setDrawColor(226, 232, 240); // #E2E8F0
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, heroY, contentW, heroH, 3, 3, 'FD');

  // Blue left accent stripe inside hero card
  doc.setFillColor(37, 99, 235);
  doc.roundedRect(margin, heroY, 2.2, heroH, 1, 1, 'F');

  const candidateName = (candidate.full_name || 'Confidential Candidate').trim();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  const nameLine = doc.splitTextToSize(candidateName, contentW - 14)[0] || candidateName;
  doc.text(nameLine, margin + 7, heroY + 9.5);

  const roleLineParts = [
    candidate.job_title || 'Candidate',
    candidate.department ? candidate.department : null,
    candidate.seniority ? `${candidate.seniority} Level` : null
  ].filter(Boolean);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(29, 78, 216); // #1D4ED8
  const roleText = doc.splitTextToSize(roleLineParts.join('  •  '), contentW - 14)[0];
  doc.text(roleText, margin + 7, heroY + 16.2);

  // Privacy pill notice
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Direct phone & email withheld for confidentiality — coordinate interviews through ${companyName}`,
    margin + 7,
    heroY + 22.3
  );

  // 2. Key Snapshot 4-Card Strip (y: 63..81)
  const stripY = 62.5;
  const cardGap = 3.6;
  const cardW = (contentW - cardGap * 3) / 4;
  const cardH = 18.5;

  const metrics = [
    { label: 'TOTAL EXPERIENCE', value: formatExperience(candidate) },
    { label: 'CURRENT LOCATION', value: formatShortLocation(candidate) },
    { label: 'AVAILABILITY', value: formatShortAvailability(candidate) },
    {
      label: 'EXPECTED SALARY',
      value: candidate.expected_salary ? String(candidate.expected_salary) : 'On Request'
    }
  ];

  metrics.forEach((m, idx) => {
    const cx = margin + idx * (cardW + cardGap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(cx, stripY, cardW, cardH, 2.2, 2.2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(100, 116, 139);
    doc.text(m.label, cx + 3.5, stripY + 6.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    const valLines = doc.splitTextToSize(m.value, cardW - 7).slice(0, 2);
    doc.text(valLines, cx + 3.5, stripY + 12.2);
  });

  // 3. Executive Summary (y: 89..)
  let cursorY = 89;
  drawSectionHeading(doc, 'Executive Summary', margin, cursorY);
  cursorY += 4.5;

  const rawSummary = redactContactInfo(candidate.summary);
  const summaryText =
    rawSummary ||
    `${candidate.seniority || 'Experienced'} ${candidate.job_title || 'professional'} in ${
      candidate.department || 'the industry'
    } with ${formatExperience(candidate).toLowerCase()} of relevant experience, currently based in ${formatShortLocation(
      candidate
    )}.`;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(51, 65, 85);
  const summaryLines = doc.splitTextToSize(summaryText, contentW).slice(0, 5);
  doc.text(summaryLines, margin, cursorY, { lineHeightFactor: 1.42 });
  cursorY += summaryLines.length * 4.7 + 5.5;

  // 4. Two-Column Details: Employment & Background
  const colGap = 5;
  const colW = (contentW - colGap) / 2;
  const boxTopY = cursorY;
  const boxH = 44;

  // Left card: Professional Profile
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, boxTopY, colW, boxH, 2.5, 2.5, 'FD');
  drawSectionHeading(doc, 'Current Role & Experience', margin + 4, boxTopY + 7);

  const leftRows: Array<[string, string]> = [
    ['Current Employer', candidate.current_employer || 'Not disclosed'],
    ['Job Title', candidate.job_title || 'Not specified'],
    ['Department', `${candidate.department || 'General'} (${candidate.seniority || 'Mid'})`],
    ['Notice / Joining', formatAvailability(candidate)]
  ];
  let rowY = boxTopY + 14;
  leftRows.forEach(([k, v]) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(100, 116, 139);
    doc.text(k, margin + 4.5, rowY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.4);
    doc.setTextColor(15, 23, 42);
    const val = doc.splitTextToSize(v, colW - 36)[0] || v;
    doc.text(val, margin + 33, rowY);
    rowY += 7.2;
  });

  // Right card: Education & Demographics
  const rightX = margin + colW + colGap;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(rightX, boxTopY, colW, boxH, 2.5, 2.5, 'FD');
  drawSectionHeading(doc, 'Education & Background', rightX + 4, boxTopY + 7);

  const rightRows: Array<[string, string]> = [
    ['Highest Degree', candidate.highest_education || 'Not specified'],
    ['University / Inst.', candidate.university || 'Not specified'],
    ['Location', formatLocation(candidate)],
    [
      'Languages',
      candidate.languages && candidate.languages.length > 0
        ? candidate.languages.slice(0, 5).join(', ')
        : 'Not specified'
    ]
  ];
  rowY = boxTopY + 14;
  rightRows.forEach(([k, v]) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(100, 116, 139);
    doc.text(k, rightX + 4.5, rowY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.4);
    doc.setTextColor(15, 23, 42);
    const val = doc.splitTextToSize(v, colW - 36)[0] || v;
    doc.text(val, rightX + 33, rowY);
    rowY += 7.2;
  });

  cursorY = boxTopY + boxH + 8;

  // 5. Core Skills
  const skills = (candidate.skills || []).filter(Boolean);
  drawSectionHeading(doc, 'Core Skills & Competencies', margin, cursorY);
  cursorY += 3.5;
  if (skills.length > 0) {
    cursorY = drawChipRow(doc, skills, margin, cursorY, contentW, 3, 'blue') + 7;
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text('No specific skills listed on resume.', margin, cursorY + 4);
    cursorY += 10;
  }

  // 6. Tools & Software
  const tools = (candidate.tools || []).filter(Boolean);
  if (tools.length > 0 && cursorY < 238) {
    drawSectionHeading(doc, 'Tools, Systems & Software', margin, cursorY);
    cursorY += 3.5;
    cursorY = drawChipRow(doc, tools, margin, cursorY, contentW, 3, 'slate') + 7;
  }

  // 7. Certifications
  const certs = (candidate.certifications || []).filter(Boolean);
  if (certs.length > 0 && cursorY < 252) {
    drawSectionHeading(doc, 'Certifications & Credentials', margin, cursorY);
    cursorY += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    const maxCerts = Math.min(certs.length, 4);
    for (let i = 0; i < maxCerts; i++) {
      if (cursorY > 266) break;
      const line = doc.splitTextToSize(`•  ${certs[i]}`, contentW - 4)[0];
      doc.text(line, margin + 2, cursorY);
      cursorY += 4.8;
    }
    cursorY += 3;
  }

  // 8. Optional Recruiter Note for Client (strictly client-facing, entered by recruiter in modal)
  const cleanClientNote = redactContactInfo(options.recruiterNote);
  if (cleanClientNote && cursorY < 262) {
    const noteLines = doc.splitTextToSize(cleanClientNote, contentW - 10).slice(0, 3);
    const noteBoxH = 10 + noteLines.length * 4.4;
    if (cursorY + noteBoxH <= 277) {
      doc.setFillColor(239, 246, 255);
      doc.setDrawColor(191, 219, 254);
      doc.roundedRect(margin, cursorY, contentW, noteBoxH, 2.2, 2.2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.6);
      doc.setTextColor(30, 64, 175);
      doc.text('RECRUITER NOTE', margin + 4.5, cursorY + 5.8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.4);
      doc.setTextColor(30, 41, 59);
      doc.text(noteLines, margin + 4.5, cursorY + 10.6, { lineHeightFactor: 1.38 });
    }
  }

  drawFooter(doc, companyName, pageNumber, totalPages);
}

function drawShortlistCoverPages(
  doc: jsPDF,
  candidates: Candidate[],
  options: ClientExportOptions,
  logo: LoadedLogo | null,
  totalPages: number
): number {
  const margin = 15;
  const contentW = 180;
  const companyName = (options.branding.company_name || 'InTakeX Staffing').trim();
  const rowsPerPage = 16;
  const coverPageCount = Math.ceil(candidates.length / rowsPerPage);

  for (let p = 0; p < coverPageCount; p++) {
    if (p > 0) doc.addPage();
    drawAgencyHeader(doc, options.branding, logo, 'Candidate Shortlist', options.preparedFor);

    // Banner
    let y = 34;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(15, 23, 42);
    doc.text(
      p === 0 ? 'Shortlisted Candidates Overview' : 'Shortlisted Candidates Overview (Cont.)',
      margin,
      y
    );

    y += 5.8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${candidates.length} vetted candidate${candidates.length === 1 ? '' : 's'} presented below. Individual one-page profiles follow on subsequent pages. Phone & email hidden.`,
      margin,
      y
    );

    y += 7;

    // Table Header
    const cols = [
      { label: '#', x: margin, w: 8 },
      { label: 'CANDIDATE', x: margin + 8, w: 38 },
      { label: 'ROLE & DEPT', x: margin + 46, w: 42 },
      { label: 'EXP', x: margin + 88, w: 16 },
      { label: 'LOCATION', x: margin + 104, w: 28 },
      { label: 'AVAILABILITY', x: margin + 132, w: 24 },
      { label: 'EXPECTED CTC', x: margin + 156, w: 24 }
    ];

    doc.setFillColor(30, 58, 138);
    doc.roundedRect(margin, y, contentW, 8.5, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(255, 255, 255);
    cols.forEach((col) => {
      doc.text(col.label, col.x + 2, y + 5.5);
    });

    y += 9.5;
    const slice = candidates.slice(p * rowsPerPage, (p + 1) * rowsPerPage);

    slice.forEach((c, idx) => {
      const globalIdx = p * rowsPerPage + idx + 1;
      const rowH = 12.2;
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y, contentW, rowH, 'F');
      }
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(margin, y + rowH, margin + contentW, y + rowH);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(String(globalIdx), cols[0].x + 2, y + 6.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.4);
      doc.setTextColor(15, 23, 42);
      const nameStr = doc.splitTextToSize(c.full_name || 'Candidate', cols[1].w - 3)[0];
      doc.text(nameStr, cols[1].x + 2, y + 5.2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.1);
      doc.setTextColor(100, 116, 139);
      const empStr = doc.splitTextToSize(c.current_employer || '—', cols[1].w - 3)[0];
      doc.text(empStr, cols[1].x + 2, y + 9.4);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.9);
      doc.setTextColor(30, 41, 59);
      const roleStr = doc.splitTextToSize(c.job_title || 'General', cols[2].w - 3)[0];
      doc.text(roleStr, cols[2].x + 2, y + 5.2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      const deptStr = doc.splitTextToSize(
        `${c.department || 'General'} • ${c.seniority || 'Mid'}`,
        cols[2].w - 3
      )[0];
      doc.text(deptStr, cols[2].x + 2, y + 9.4);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      const expShort =
        c.total_experience_years !== null && c.total_experience_years !== undefined
          ? `${c.total_experience_years} yrs`
          : 'N/A';
      doc.text(expShort, cols[3].x + 2, y + 6.8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(51, 65, 85);
      const locStr = doc.splitTextToSize(formatShortLocation(c), cols[4].w - 3)[0];
      doc.text(locStr, cols[4].x + 2, y + 6.8);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.6);
      doc.setTextColor(29, 78, 216);
      const availStr = doc.splitTextToSize(formatShortAvailability(c), cols[5].w - 3)[0];
      doc.text(availStr, cols[5].x + 2, y + 6.8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      doc.setTextColor(51, 65, 85);
      const ctcStr = doc.splitTextToSize(
        c.expected_salary ? String(c.expected_salary) : 'On Request',
        cols[6].w - 3
      )[0];
      doc.text(ctcStr, cols[6].x + 2, y + 6.8);

      y += rowH;
    });

    drawFooter(doc, companyName, p + 1, totalPages);
  }

  return coverPageCount;
}

/**
 * Generates and downloads a client-safe PDF (one clean A4 page per candidate,
 * plus optional Shortlist Summary cover page for multi-candidate exports).
 * Candidate phone numbers and emails are strictly omitted.
 */
export async function exportCandidatesClientPDF(
  candidates: Candidate[],
  options: ClientExportOptions
): Promise<void> {
  if (!candidates.length) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const logo = await loadLogoDimensions(options.branding.logo_data_url);
  const includeCover = Boolean(options.includeCoverSummary && candidates.length > 1);
  const coverPageCount = includeCover ? Math.ceil(candidates.length / 16) : 0;
  const totalPages = coverPageCount + candidates.length;

  let pageCursor = 1;
  if (includeCover) {
    drawShortlistCoverPages(doc, candidates, options, logo, totalPages);
    pageCursor = coverPageCount + 1;
  }

  candidates.forEach((candidate, idx) => {
    if (includeCover || idx > 0) {
      doc.addPage();
    }
    drawCandidateProfilePage(doc, candidate, options, logo, pageCursor, totalPages);
    pageCursor += 1;
  });

  const companySlug = sanitizeFilename(options.branding.company_name || 'InTakeX');
  const filename =
    candidates.length === 1
      ? `${companySlug}_${sanitizeFilename(candidates[0].full_name || 'Candidate')}_Profile.pdf`
      : `${companySlug}_Client_Shortlist_${candidates.length}_Candidates.pdf`;

  doc.save(filename);
}

/**
 * Generates and downloads a client-safe Excel workbook (.xlsx) of selected candidates.
 * Candidate phone numbers and emails are strictly omitted.
 */
export function exportCandidatesClientExcel(
  candidates: Candidate[],
  options: ClientExportOptions
): void {
  if (!candidates.length) return;

  const companyName = (options.branding.company_name || 'InTakeX Staffing').trim();
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  const headerRows: (string | number)[][] = [
    [`${companyName} — Candidate Shortlist Presentation`],
    [
      options.preparedFor?.trim()
        ? `Prepared for: ${options.preparedFor.trim()}   |   Date: ${todayLabel}   |   Candidates: ${candidates.length}`
        : `Date: ${todayLabel}   |   Candidates: ${candidates.length}`
    ],
    ['Confidential: Candidate phone numbers and email addresses are withheld for privacy.'],
    [],
    [
      '#',
      'Candidate Name',
      'Job Title',
      'Department',
      'Seniority',
      'Experience (Years)',
      'Current Employer',
      'City',
      'State',
      'Country',
      'Availability / Notice',
      'Expected Salary',
      'Key Skills',
      'Tools & Software',
      'Highest Education',
      'University',
      'Certifications',
      'Languages',
      'Executive Summary'
    ]
  ];

  const dataRows = candidates.map((c, index) => [
    index + 1,
    c.full_name || 'Confidential Candidate',
    c.job_title || '',
    c.department || '',
    c.seniority || '',
    c.total_experience_years !== null && c.total_experience_years !== undefined
      ? Number(c.total_experience_years)
      : '',
    c.current_employer || '',
    c.city || '',
    c.state || '',
    c.country || '',
    formatAvailability(c),
    c.expected_salary || 'On Request',
    (c.skills || []).join(', '),
    (c.tools || []).join(', '),
    c.highest_education || '',
    c.university || '',
    (c.certifications || []).join(', '),
    (c.languages || []).join(', '),
    redactContactInfo(c.summary)
  ]);

  const ws = XLSX.utils.aoa_to_sheet([...headerRows, ...dataRows]);
  ws['!cols'] = [
    { wch: 5 },
    { wch: 24 },
    { wch: 24 },
    { wch: 18 },
    { wch: 12 },
    { wch: 16 },
    { wch: 24 },
    { wch: 15 },
    { wch: 16 },
    { wch: 12 },
    { wch: 20 },
    { wch: 16 },
    { wch: 36 },
    { wch: 28 },
    { wch: 24 },
    { wch: 26 },
    { wch: 26 },
    { wch: 20 },
    { wch: 52 }
  ];

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 8 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 8 } }
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Candidate Shortlist');

  const companySlug = sanitizeFilename(companyName);
  const filename =
    candidates.length === 1
      ? `${companySlug}_${sanitizeFilename(candidates[0].full_name || 'Candidate')}_Profile.xlsx`
      : `${companySlug}_Client_Shortlist_${candidates.length}_Candidates.xlsx`;

  XLSX.writeFile(wb, filename);
}
