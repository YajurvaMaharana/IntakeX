import { Type } from '@google/genai';
import {
  GEMINI_MODELS,
  MAX_RESUME_FILE_BYTES,
  extractGeminiErrorDetails,
  extractRetryAfterSeconds,
  formatGeminiError,
  generateWithRetryAndFallback,
  getGeminiClient,
  isRateLimitError,
  isServiceUnavailableError,
  isUnreadableDocumentError,
  parseJsonBody,
  parseModelJsonResponse,
  sendJson
} from './_gemini.js';

export const config = {
  maxDuration: 60
};

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }
  if (req.method !== 'POST') {
    return sendJson(res, 405, {
      error: 'Method not allowed. Use POST.',
      errorCode: 'method_not_allowed'
    });
  }

  try {
    const parsedReq = parseJsonBody(req);
    if (parsedReq.error) {
      return sendJson(res, 400, {
        error: parsedReq.error,
        errorCode: 'invalid_json'
      });
    }

    const { resumeText, fileBase64, mimeType } = parsedReq.body || {};
    if (!resumeText && (!fileBase64 || !mimeType)) {
      return sendJson(res, 400, {
        error: 'Unreadable file — missing resume content.',
        errorCode: 'unreadable_file'
      });
    }

    if (typeof fileBase64 === 'string') {
      const padding = fileBase64.endsWith('==') ? 2 : fileBase64.endsWith('=') ? 1 : 0;
      const approxBytes = Math.floor((fileBase64.length * 3) / 4) - padding;
      if (approxBytes > MAX_RESUME_FILE_BYTES) {
        return sendJson(res, 413, {
          error: `File too large (${(approxBytes / (1024 * 1024)).toFixed(1)} MB — max 3 MB).`,
          errorCode: 'file_too_large'
        });
      }
    }

    if (typeof resumeText === 'string' && Buffer.byteLength(resumeText, 'utf8') > MAX_RESUME_FILE_BYTES) {
      return sendJson(res, 413, {
        error: 'File too large (max 3 MB).',
        errorCode: 'file_too_large'
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return sendJson(res, 500, {
        error: 'GEMINI_API_KEY is not configured on the server.',
        errorCode: 'missing_api_key'
      });
    }

    const prompt = `You are a Resume Parsing and Candidate Categorization Assistant for a recruitment/staffing business in India.
Read the attached resume and return structured data strictly as a valid JSON object matching the requested schema.

RULES:
1. Return valid JSON only, no markdown code blocks if possible, or standard JSON.
2. Never invent information. If a field is missing, return null.
3. Phone numbers: digits only with country code (+91 default if Indian). e.g. "+919876543210".
4. Location: extract city, state, country separately. Use current location, not past.
5. Department must be exactly one of: HR, Accounts & Finance, IT, Sales, Marketing, Operations, Admin, Legal, Engineering, Customer Support, Other.
6. Seniority must be one of: Fresher, Junior, Mid, Senior, Manager, Director.
7. Calculate total experience in years from work history dates.
8. Normalize job titles (e.g., "A/c Exec" -> "Accounts Executive").
9. List top 8 skills and all tools/software mentioned.
10. Write a 2-line professional summary.
11. Add a "confidence" score (0-100) and a "missing_fields" list.
12. Be consistent.

OUTPUT JSON SCHEMA:
{
 "full_name": string or null,
 "email": string or null,
 "phone": string or null,
 "linkedin": string or null,
 "city": string or null,
 "state": string or null,
 "country": string or null,
 "department": "HR" | "Accounts & Finance" | "IT" | "Sales" | "Marketing" | "Operations" | "Admin" | "Legal" | "Engineering" | "Customer Support" | "Other" | null,
 "job_title": string or null,
 "seniority": "Fresher" | "Junior" | "Mid" | "Senior" | "Manager" | "Director" | null,
 "total_experience_years": number or null,
 "current_employer": string or null,
 "skills": string[],
 "tools": string[],
 "certifications": string[],
 "highest_education": string or null,
 "university": string or null,
 "languages": string[],
 "notice_period": string or null,
 "expected_salary": string or null,
 "summary": string or null,
 "confidence": number,
 "missing_fields": string[]
}`;

    let contents: any[] = [];
    if (fileBase64 && mimeType) {
      contents = [
        { text: prompt },
        {
          inlineData: {
            mimeType,
            data: fileBase64
          }
        }
      ];
    } else {
      contents = [{ text: `${prompt}\n\nRESUME TEXT:\n${resumeText}` }];
    }

    const response = await generateWithRetryAndFallback(
      ai,
      contents,
      {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            full_name: { type: Type.STRING, nullable: true },
            email: { type: Type.STRING, nullable: true },
            phone: { type: Type.STRING, nullable: true },
            linkedin: { type: Type.STRING, nullable: true },
            city: { type: Type.STRING, nullable: true },
            state: { type: Type.STRING, nullable: true },
            country: { type: Type.STRING, nullable: true },
            department: {
              type: Type.STRING,
              enum: [
                'HR',
                'Accounts & Finance',
                'IT',
                'Sales',
                'Marketing',
                'Operations',
                'Admin',
                'Legal',
                'Engineering',
                'Customer Support',
                'Other'
              ],
              nullable: true
            },
            job_title: { type: Type.STRING, nullable: true },
            seniority: {
              type: Type.STRING,
              enum: ['Fresher', 'Junior', 'Mid', 'Senior', 'Manager', 'Director'],
              nullable: true
            },
            total_experience_years: { type: Type.NUMBER, nullable: true },
            current_employer: { type: Type.STRING, nullable: true },
            skills: { type: Type.ARRAY, items: { type: Type.STRING } },
            tools: { type: Type.ARRAY, items: { type: Type.STRING } },
            certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
            highest_education: { type: Type.STRING, nullable: true },
            university: { type: Type.STRING, nullable: true },
            languages: { type: Type.ARRAY, items: { type: Type.STRING } },
            notice_period: { type: Type.STRING, nullable: true },
            availability: {
              type: Type.STRING,
              enum: ['Immediately', '15 days', '30 days', '60+ days'],
              nullable: true
            },
            expected_salary: { type: Type.STRING, nullable: true },
            summary: { type: Type.STRING, nullable: true },
            confidence: { type: Type.NUMBER },
            missing_fields: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ['confidence', 'skills', 'tools', 'certifications', 'languages', 'missing_fields']
        },
        temperature: 0.1
      },
      {
        primaryModel: GEMINI_MODELS.primary,
        fallbackModel: GEMINI_MODELS.fallback,
        primaryRetries: 2,
        retryDelaysMs: [2000, 4000]
      }
    );

    const parsed = parseModelJsonResponse(response.text);
    if (parsed.error || !parsed.data || typeof parsed.data !== 'object' || Array.isArray(parsed.data)) {
      return sendJson(res, 422, {
        error: parsed.error || 'Invalid JSON structure returned by parser.',
        errorCode: 'invalid_json'
      });
    }

    const parsedData = parsed.data;

    // Sanitize full_name if it looks like raw PDF/binary garbage or has no readable letters
    const rawName = typeof parsedData.full_name === 'string' ? parsedData.full_name.trim() : '';
    const isGarbageName =
      !rawName ||
      rawName.startsWith('%PDF') ||
      /^[\d\W_]+$/.test(rawName) ||
      !/\p{L}/u.test(rawName) ||
      /[\x00-\x08\x0E-\x1F]/.test(rawName);

    if (isGarbageName) {
      parsedData.full_name = null;
      if (!Array.isArray(parsedData.missing_fields)) {
        parsedData.missing_fields = [];
      }
      if (!parsedData.missing_fields.includes('full_name')) {
        parsedData.missing_fields.push('full_name');
      }
    } else {
      parsedData.full_name = rawName;
    }

    const hasUsableData = Boolean(
      parsedData.full_name ||
        parsedData.email ||
        parsedData.phone ||
        parsedData.job_title ||
        parsedData.current_employer ||
        parsedData.highest_education ||
        parsedData.summary ||
        (Array.isArray(parsedData.skills) && parsedData.skills.length > 0) ||
        (Array.isArray(parsedData.tools) && parsedData.tools.length > 0)
    );

    if (!hasUsableData) {
      return sendJson(res, 422, {
        error: 'Unreadable file — could not extract candidate details.',
        errorCode: 'unreadable_file'
      });
    }

    return sendJson(res, 200, parsedData);
  } catch (err: any) {
    console.error('Error parsing resume:', err);
    const details = extractGeminiErrorDetails(err);
    const errorCode = isRateLimitError(err)
      ? 'rate_limit'
      : isServiceUnavailableError(err)
        ? 'service_unavailable'
        : isUnreadableDocumentError(err)
          ? 'unreadable_file'
          : 'parse_error';

    return sendJson(res, details.httpStatus, {
      error: formatGeminiError(details),
      geminiStatus: details.geminiStatus,
      geminiCode: details.httpStatus,
      geminiMessage: details.geminiMessage,
      ...(details.model ? { model: details.model } : {}),
      errorCode,
      ...(isRateLimitError(err) ? { retryAfterSeconds: extractRetryAfterSeconds(err) } : {})
    });
  }
}
