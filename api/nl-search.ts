import { Type } from '@google/genai';
import {
  GEMINI_MODELS,
  extractGeminiErrorDetails,
  extractRetryAfterSeconds,
  formatGeminiError,
  generateWithRetryAndFallback,
  getGeminiClient,
  isRateLimitError,
  isServiceUnavailableError,
  parseJsonBody,
  parseModelJsonResponse,
  sendJson
} from './_gemini.js';

export const config = {
  maxDuration: 30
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

    const { query, availableTags } = parsedReq.body || {};
    if (!query || typeof query !== 'string' || !query.trim()) {
      return sendJson(res, 400, {
        error: 'Search query is required.',
        errorCode: 'invalid_request'
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return sendJson(res, 500, {
        error: 'GEMINI_API_KEY is not configured on the server.',
        errorCode: 'missing_api_key'
      });
    }

    const tagsList = Array.isArray(availableTags) ? availableTags.slice(0, 50).join(', ') : '';
    const systemInstruction = `You translate natural-language recruitment searches for an Indian staffing agency into structured candidate filters.
Rules:
- Only populate filters that are clearly stated or strongly implied in the user's search query. Leave all other fields null (or empty array for keywords).
- department must be strictly one of: "HR", "Accounts & Finance", "IT", "Sales", "Marketing", "Operations", "Admin", "Legal", "Engineering", "Customer Support", "Other", or null.
- seniority must be strictly one of: "Fresher", "Junior", "Mid", "Senior", "Manager", "Director", or null.
- availability must be strictly one of: "Immediately", "15 days", "30 days", "60+ days", or null. Map phrases like "immediate joiner" or "available now" -> "Immediately"; "within 15 days" -> "15 days"; "1 month" / "30 days notice" -> "30 days"; "2 months" / "60 days" / "90 days" -> "60+ days".
- status must be strictly one of: "New", "Shortlisted", "Interviewing", "Offered", "Hired", "Rejected", or null.
- city: extract the Indian or international city name cleanly (e.g. "Mumbai", "Bengaluru", "Pune", "Delhi", "Hyderabad", "Chennai"). Map "Bangalore" -> "Bengaluru" only if not explicitly searching text, or keep the canonical city name "Mumbai", "Bangalore", etc. (keep what the user wrote, e.g. "Mumbai").
- min_experience / max_experience: extract numeric years from phrases like "3+ years" (min_experience: 3), "2-5 years" (min_experience: 2, max_experience: 5), "at least 4 yrs" (min_experience: 4), "under 3 years" (max_experience: 3).
- keywords: list specific role titles, skills, tools, software, certifications, or company names mentioned (e.g. for "accounts executive in Mumbai with Tally and 3+ years", keywords: ["accounts executive", "Tally"]). Do NOT put city, experience numbers, availability, or generic filler words into keywords.
- tag: if the user mentions one of the existing tags (${tagsList || 'Urgent, Walk-in, Referral'}), return that exact tag; otherwise null.
- explanation: a concise 1-sentence summary of the filters applied.`;

    const response = await generateWithRetryAndFallback(
      ai,
      `Parse this candidate search query into filters:\n"${query.trim()}"`,
      {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            keywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Specific job titles, skills, tools, or software keywords to match'
            },
            department: {
              type: Type.STRING,
              nullable: true,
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
              ]
            },
            seniority: {
              type: Type.STRING,
              nullable: true,
              enum: ['Fresher', 'Junior', 'Mid', 'Senior', 'Manager', 'Director']
            },
            city: { type: Type.STRING, nullable: true },
            min_experience: { type: Type.NUMBER, nullable: true },
            max_experience: { type: Type.NUMBER, nullable: true },
            availability: {
              type: Type.STRING,
              nullable: true,
              enum: ['Immediately', '15 days', '30 days', '60+ days']
            },
            status: {
              type: Type.STRING,
              nullable: true,
              enum: ['New', 'Shortlisted', 'Interviewing', 'Offered', 'Hired', 'Rejected']
            },
            tag: { type: Type.STRING, nullable: true },
            explanation: { type: Type.STRING }
          },
          required: ['keywords', 'explanation']
        }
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
        error: parsed.error || 'Invalid JSON returned by search parser.',
        errorCode: 'invalid_json'
      });
    }

    return sendJson(res, 200, parsed.data);
  } catch (err: any) {
    console.error('Error parsing natural language search:', err);
    const details = extractGeminiErrorDetails(err);
    const errorCode = isRateLimitError(err)
      ? 'rate_limit'
      : isServiceUnavailableError(err)
        ? 'service_unavailable'
        : 'search_error';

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
