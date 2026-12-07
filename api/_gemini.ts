import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export const MAX_RESUME_FILE_BYTES = 3 * 1024 * 1024; // 3 MB per file (stays safely within Vercel's ~4.5 MB body limit after base64 encoding)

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

export function isRateLimitError(err: any): boolean {
  const status = err?.status ?? err?.code ?? err?.error?.code;
  const msg = String(err?.message || '');
  return status === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota');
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

export async function generateWithFallback(
  ai: GoogleGenAI,
  models: string[],
  contents: any,
  baseConfig: Record<string, any>
) {
  let lastRetryableErr: any = null;
  for (const model of models) {
    try {
      const config = { ...baseConfig };
      if (model === 'gemini-4-hydrogen') {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      } else {
        delete config.thinkingConfig;
      }
      return await ai.models.generateContent({
        model,
        contents,
        config
      });
    } catch (err: any) {
      if (isRateLimitError(err) || isServiceUnavailableError(err)) {
        lastRetryableErr = err;
        continue;
      }
      throw err;
    }
  }
  throw lastRetryableErr;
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
