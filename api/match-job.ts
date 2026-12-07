import {
  extractRetryAfterSeconds,
  generateWithFallback,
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

    const response = await generateWithFallback(
      ai,
      ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'],
      prompt,
      {
        responseMimeType: 'application/json',
        temperature: 0.2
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
    if (isRateLimitError(err)) {
      const retryAfterSeconds = extractRetryAfterSeconds(err);
      return sendJson(res, 429, {
        error: `Rate limit exceeded (429). Please retry in ${retryAfterSeconds}s.`,
        errorCode: 'rate_limit',
        retryAfterSeconds
      });
    }
    if (isServiceUnavailableError(err)) {
      return sendJson(res, 503, {
        error: 'Service temporarily unavailable (503). Please try again shortly.',
        errorCode: 'service_unavailable'
      });
    }
    console.error('Error matching job:', err);
    return sendJson(res, 500, {
      error: err?.message || 'Failed to match job description.',
      errorCode: 'match_error'
    });
  }
}
