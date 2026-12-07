import { GoogleGenAI } from '@google/genai';

export const GEMINI_MODELS = {
  primary: 'gemini-3.5-flash-lite',
  fallback: 'gemini-3.1-flash-lite'
} as const;

export const MAX_RESUME_FILE_BYTES = 3 * 1024 * 1024; // 3 MB per file (stays safely within Vercel's ~4.5 MB body limit after base64 encoding)

export interface GeminiErrorDetails {
  httpStatus: number;
  geminiStatus: string;
  geminiMessage: string;
  model?: string;
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isRateLimitError(err: any): boolean {
  const status = err?.status ?? err?.code ?? err?.error?.code;
  const msg = String(err?.message || '');
  return status === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.toLowerCase().includes('quota');
}

export function isServiceUnavailableError(err: any): boolean {
  const status = err?.status ?? err?.code ?? err?.error?.code;
  const msg = String(err?.message || '');
  return status === 503 || msg.includes('503') || msg.includes('UNAVAILABLE') || msg.toLowerCase().includes('overloaded');
}

export function isUnreadableDocumentError(err: any): boolean {
  const status = err?.status ?? err?.code ?? err?.error?.code;
  const msg = String(err?.message || '').toLowerCase();
  return (
    status === 400 ||
    msg.includes('invalid_argument') ||
    msg.includes('unable to process') ||
    msg.includes('no pages') ||
    msg.includes('unsupported mime') ||
    msg.includes('corrupt') ||
    msg.includes('could not decode')
  );
}

export function extractRetryAfterSeconds(err: any): number {
  const msg = String(err?.message || '');
  const retryInMatch = msg.match(/retry in\s+([\d.]+)s/i);
  if (retryInMatch) {
    const secs = Math.ceil(parseFloat(retryInMatch[1]));
    if (Number.isFinite(secs) && secs > 0) return Math.min(65, Math.max(2, secs));
  }
  const retryDelayMatch = msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (retryDelayMatch) {
    const secs = parseInt(retryDelayMatch[1], 10);
    if (Number.isFinite(secs) && secs > 0) return Math.min(65, Math.max(2, secs));
  }
  return 15;
}

export function extractGeminiErrorDetails(err: any): GeminiErrorDetails {
  const rawMsg = typeof err?.message === 'string' ? err.message.trim() : String(err || 'Unknown Gemini API error');
  let parsedError: any = err?.error && typeof err.error === 'object' ? err.error : null;

  if (!parsedError && rawMsg) {
    const jsonStart = rawMsg.indexOf('{');
    if (jsonStart !== -1) {
      try {
        const candidate = JSON.parse(rawMsg.slice(jsonStart));
        if (candidate?.error && typeof candidate.error === 'object') {
          parsedError = candidate.error;
        } else if (candidate && typeof candidate === 'object' && (candidate.message || candidate.status || candidate.code)) {
          parsedError = candidate;
        }
      } catch {
        // Not valid JSON; keep rawMsg
      }
    }
  }

  const candidateCodes = [parsedError?.code, err?.status, err?.code, err?.statusCode];
  let httpStatus = 500;
  for (const c of candidateCodes) {
    const num = Number(c);
    if (Number.isInteger(num) && num >= 400 && num <= 599) {
      httpStatus = num;
      break;
    }
  }
  if (httpStatus === 500) {
    if (isRateLimitError(err)) httpStatus = 429;
    else if (isServiceUnavailableError(err)) httpStatus = 503;
    else if (isUnreadableDocumentError(err)) httpStatus = 400;
  }

  const defaultStatusMap: Record<number, string> = {
    400: 'INVALID_ARGUMENT',
    401: 'UNAUTHENTICATED',
    403: 'PERMISSION_DENIED',
    404: 'NOT_FOUND',
    429: 'RESOURCE_EXHAUSTED',
    500: 'INTERNAL',
    503: 'UNAVAILABLE',
    504: 'DEADLINE_EXCEEDED'
  };

  const geminiStatus =
    (typeof parsedError?.status === 'string' && parsedError.status.trim()) ||
    (typeof err?.statusText === 'string' && err.statusText.trim()) ||
    defaultStatusMap[httpStatus] ||
    `HTTP_${httpStatus}`;

  const geminiMessage =
    (typeof parsedError?.message === 'string' && parsedError.message.trim()) ||
    rawMsg ||
    'Gemini API request failed.';

  const model = typeof err?.model === 'string' && err.model.trim() ? err.model.trim() : undefined;

  return {
    httpStatus,
    geminiStatus,
    geminiMessage,
    model
  };
}

export function formatGeminiError(details: GeminiErrorDetails): string {
  const prefix = `[${details.httpStatus} ${details.geminiStatus}]`;
  const modelTag = details.model ? ` (${details.model})` : '';
  return `${prefix}${modelTag} ${details.geminiMessage}`;
}

export interface GenerateWithRetryOptions {
  primaryModel?: string;
  fallbackModel?: string;
  primaryRetries?: number;
  retryDelaysMs?: number[];
}

export async function generateWithRetryAndFallback(
  ai: GoogleGenAI,
  contents: any,
  baseConfig: Record<string, any>,
  options: GenerateWithRetryOptions = {}
) {
  const primaryModel = options.primaryModel ?? GEMINI_MODELS.primary;
  const fallbackModel = options.fallbackModel ?? GEMINI_MODELS.fallback;
  const primaryRetries = options.primaryRetries ?? 2;
  const retryDelaysMs = options.retryDelaysMs ?? [2000, 4000];

  let lastRetryableErr: any = null;

  // Attempt primary model: initial attempt + up to `primaryRetries` retries on 429 or 503
  for (let attempt = 0; attempt <= primaryRetries; attempt++) {
    try {
      return await ai.models.generateContent({
        model: primaryModel,
        contents,
        config: { ...baseConfig }
      });
    } catch (err: any) {
      if (err && typeof err === 'object') {
        err.model = primaryModel;
      }
      if (isRateLimitError(err) || isServiceUnavailableError(err)) {
        lastRetryableErr = err;
        if (attempt < primaryRetries) {
          const delayMs = retryDelaysMs[attempt] ?? 2000;
          await sleep(delayMs);
          continue;
        }
        break;
      }
      throw err;
    }
  }

  // Fallback: retry once with fallbackModel if primary exhausted retries on 429 or 503
  if (fallbackModel && fallbackModel !== primaryModel) {
    try {
      return await ai.models.generateContent({
        model: fallbackModel,
        contents,
        config: { ...baseConfig }
      });
    } catch (fallbackErr: any) {
      if (fallbackErr && typeof fallbackErr === 'object') {
        fallbackErr.model = fallbackModel;
      }
      throw fallbackErr;
    }
  }

  throw lastRetryableErr;
}

export async function generateWithFallback(
  ai: GoogleGenAI,
  models: string[],
  contents: any,
  baseConfig: Record<string, any>
) {
  const [primaryModel = GEMINI_MODELS.primary, fallbackModel = GEMINI_MODELS.fallback] = models;
  return generateWithRetryAndFallback(ai, contents, baseConfig, {
    primaryModel,
    fallbackModel,
    primaryRetries: 2,
    retryDelaysMs: [2000, 4000]
  });
}

export function sendJson(res: any, statusCode: number, payload: unknown): void {
  if (typeof res.setHeader === 'function') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
  }
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode).json(payload);
    return;
  }
  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

export function parseJsonBody(req: any): { body: any; error?: string } {
  if (req.body === undefined || req.body === null) {
    return { body: {} };
  }
  if (typeof req.body === 'string') {
    try {
      return { body: JSON.parse(req.body) };
    } catch {
      return { body: null, error: 'Invalid JSON request body.' };
    }
  }
  if (Buffer.isBuffer(req.body)) {
    try {
      return { body: JSON.parse(req.body.toString('utf8')) };
    } catch {
      return { body: null, error: 'Invalid JSON request body.' };
    }
  }
  if (typeof req.body === 'object') {
    return { body: req.body };
  }
  return { body: null, error: 'Invalid JSON request body.' };
}

export function parseModelJsonResponse(textResponse: string | undefined): { data: any; error?: string } {
  if (!textResponse || !textResponse.trim()) {
    return { data: null, error: 'Invalid JSON — empty response from parser.' };
  }
  try {
    const cleaned = textResponse
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    return { data: JSON.parse(cleaned) };
  } catch {
    return { data: null, error: 'Invalid JSON returned by parser.' };
  }
}
