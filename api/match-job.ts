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

    const { jobDescription, candidates } = parsedReq.body || {};
    if (!jobDescription || !candidates || !Array.isArray(candidates)) {
      return sendJson(res, 400, {
        error: 'jobDescription and candidates array are required.',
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

    const prompt = `You are an expert AI Recruitment Assistant.
Evaluate the following list of candidates against the provided Job Description.
For every candidate, calculate a match score from 0 to 100 based on skills, experience, seniority, and domain relevance.
Provide a concise, compelling one-line reason for each match.

Return the result strictly as a valid JSON array of objects with keys: "candidate_id", "score" (number 0-100), and "reason" (string).

JOB DESCRIPTION:
${jobDescription}

CANDIDATES:
${JSON.stringify(
  candidates.map((c: any) => ({
    id: c.id,
    full_name: c.full_name,
    job_title: c.job_title,
    department: c.department,
    seniority: c.seniority,
    total_experience_years: c.total_experience_years,
    skills: c.skills,
    summary: c.summary
  }))
)}
`;

    const response = await generateWithRetryAndFallback(
      ai,
      prompt,
      {
        responseMimeType: 'application/json',
        temperature: 0.2
      },
      {
        primaryModel: GEMINI_MODELS.primary,
        fallbackModel: GEMINI_MODELS.fallback,
        primaryRetries: 2,
        retryDelaysMs: [2000, 4000]
      }
    );

    const parsed = parseModelJsonResponse(response.text);
    if (parsed.error || !Array.isArray(parsed.data)) {
      return sendJson(res, 422, {
        error: parsed.error || 'Invalid JSON returned by matching engine.',
        errorCode: 'invalid_json'
      });
    }

    return sendJson(res, 200, parsed.data);
  } catch (err: any) {
    console.error('Error matching job:', err);
    const details = extractGeminiErrorDetails(err);
    const errorCode = isRateLimitError(err)
      ? 'rate_limit'
      : isServiceUnavailableError(err)
        ? 'service_unavailable'
        : 'match_error';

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
