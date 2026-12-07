import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

async function startServer() {
  const app = express();
  const port = process.env.PORT || 3000;

  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ limit: '25mb', extended: true }));

  app.use((err: any, _req: any, res: any, next: any) => {
    if (err && (err.type === 'entity.too.large' || err.status === 413)) {
      return res.status(413).json({
        error: 'File too large (max 10 MB).',
        errorCode: 'file_too_large'
      });
    }
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({
        error: 'Invalid JSON request payload.',
        errorCode: 'invalid_json'
      });
    }
    return next(err);
  });

  const MAX_FILE_BYTES = 10 * 1024 * 1024;

  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey
    ? new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      })
    : null;

  const isRateLimitError = (err: any): boolean => {
    const status = err?.status ?? err?.code ?? err?.error?.code;
    const msg = String(err?.message || '');
    return status === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota');
  };

  const isServiceUnavailableError = (err: any): boolean => {
    const status = err?.status ?? err?.code ?? err?.error?.code;
    const msg = String(err?.message || '');
    return status === 503 || msg.includes('503') || msg.includes('UNAVAILABLE') || msg.toLowerCase().includes('overloaded');
  };

  const isUnreadableDocumentError = (err: any): boolean => {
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
  };

  const extractRetryAfterSeconds = (err: any): number => {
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
  };

  const generateWithFallback = async (
    models: string[],
    contents: any,
    baseConfig: Record<string, any>
  ) => {
    let lastRetryableErr: any = null;
    for (const model of models) {
      try {
        const config = { ...baseConfig };
        if (model === 'gemini-4-hydrogen') {
          config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        } else {
          delete config.thinkingConfig;
        }
        return await ai!.models.generateContent({
          model,
          contents,
          config,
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
  };

  app.post('/api/parse-resume', async (req, res) => {
    try {
      const { resumeText, fileBase64, mimeType } = req.body;
      if (!resumeText && (!fileBase64 || !mimeType)) {
        return res.status(400).json({
          error: 'Unreadable file — missing resume content.',
          errorCode: 'unreadable_file'
        });
      }

      if (typeof fileBase64 === 'string') {
        const padding = fileBase64.endsWith('==') ? 2 : fileBase64.endsWith('=') ? 1 : 0;
        const approxBytes = Math.floor((fileBase64.length * 3) / 4) - padding;
        if (approxBytes > MAX_FILE_BYTES) {
          return res.status(413).json({
            error: `File too large (${(approxBytes / (1024 * 1024)).toFixed(1)} MB — max 10 MB).`,
            errorCode: 'file_too_large'
          });
        }
      }

      if (typeof resumeText === 'string' && Buffer.byteLength(resumeText, 'utf8') > MAX_FILE_BYTES) {
        return res.status(413).json({
          error: 'File too large (max 10 MB).',
          errorCode: 'file_too_large'
        });
      }

      if (!ai) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on server.' });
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
              mimeType: mimeType,
              data: fileBase64
            }
          }
        ];
      } else {
        contents = [
          { text: prompt + "\n\nRESUME TEXT:\n" + resumeText }
        ];
      }

      const response = await generateWithFallback(
        ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'],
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
              department: { type: Type.STRING, enum: ["HR", "Accounts & Finance", "IT", "Sales", "Marketing", "Operations", "Admin", "Legal", "Engineering", "Customer Support", "Other"], nullable: true },
              job_title: { type: Type.STRING, nullable: true },
              seniority: { type: Type.STRING, enum: ["Fresher", "Junior", "Mid", "Senior", "Manager", "Director"], nullable: true },
              total_experience_years: { type: Type.NUMBER, nullable: true },
              current_employer: { type: Type.STRING, nullable: true },
              skills: { type: Type.ARRAY, items: { type: Type.STRING } },
              tools: { type: Type.ARRAY, items: { type: Type.STRING } },
              certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
              highest_education: { type: Type.STRING, nullable: true },
              university: { type: Type.STRING, nullable: true },
              languages: { type: Type.ARRAY, items: { type: Type.STRING } },
              notice_period: { type: Type.STRING, nullable: true },
              availability: { type: Type.STRING, enum: ["Immediately", "15 days", "30 days", "60+ days"], nullable: true },
              expected_salary: { type: Type.STRING, nullable: true },
              summary: { type: Type.STRING, nullable: true },
              confidence: { type: Type.NUMBER },
              missing_fields: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["confidence", "skills", "tools", "certifications", "languages", "missing_fields"]
          },
          temperature: 0.1,
        }
      );

      const textResponse = response.text;
      if (!textResponse) {
        return res.status(422).json({
          error: 'Invalid JSON — empty response from parser.',
          errorCode: 'invalid_json'
        });
      }

      let parsedData: any;
      try {
        const cleanedJson = textResponse
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        parsedData = JSON.parse(cleanedJson);
      } catch {
        return res.status(422).json({
          error: 'Invalid JSON returned by parser.',
          errorCode: 'invalid_json'
        });
      }

      if (!parsedData || typeof parsedData !== 'object' || Array.isArray(parsedData)) {
        return res.status(422).json({
          error: 'Invalid JSON structure returned by parser.',
          errorCode: 'invalid_json'
        });
      }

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

      // Check whether ANY meaningful candidate data was extracted from the document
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
        return res.status(422).json({
          error: 'Unreadable file — could not extract candidate details.',
          errorCode: 'unreadable_file'
        });
      }

      return res.json(parsedData);

    } catch (err: any) {
      if (isRateLimitError(err)) {
        const retryAfterSeconds = extractRetryAfterSeconds(err);
        return res.status(429).json({
          error: `Rate limit exceeded (429). Retry in ${retryAfterSeconds}s.`,
          errorCode: 'rate_limit',
          retryAfterSeconds
        });
      }
      if (isServiceUnavailableError(err)) {
        return res.status(503).json({
          error: 'Service temporarily unavailable (503).',
          errorCode: 'service_unavailable'
        });
      }
      if (isUnreadableDocumentError(err)) {
        return res.status(422).json({
          error: 'Unreadable file — unsupported or corrupted document.',
          errorCode: 'unreadable_file'
        });
      }
      console.error('Error parsing resume:', err);
      return res.status(500).json({
        error: err.message || 'Failed to parse resume',
        errorCode: 'parse_error'
      });
    }
  });

  app.post('/api/match-job', async (req, res) => {
    try {
      const { jobDescription, candidates } = req.body;
      if (!jobDescription || !candidates || !Array.isArray(candidates)) {
        return res.status(400).json({ error: 'jobDescription and candidates array are required.' });
      }

      if (!ai) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on server.' });
      }

      const prompt = `You are an expert AI Recruitment Assistant.
Evaluate the following list of candidates against the provided Job Description.
For every candidate, calculate a match score from 0 to 100 based on skills, experience, seniority, and domain relevance.
Provide a concise, compelling one-line reason for each match.

Return the result strictly as a valid JSON array of objects with keys: "candidate_id", "score" (number 0-100), and "reason" (string).

JOB DESCRIPTION:
${jobDescription}

CANDIDATES:
${JSON.stringify(candidates.map((c: any) => ({
  id: c.id,
  full_name: c.full_name,
  job_title: c.job_title,
  department: c.department,
  seniority: c.seniority,
  total_experience_years: c.total_experience_years,
  skills: c.skills,
  summary: c.summary
})))}
`;

      const response = await generateWithFallback(
        ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'],
        prompt,
        {
          responseMimeType: 'application/json',
          temperature: 0.2,
        }
      );

      const textResponse = response.text;
      if (!textResponse) {
        throw new Error('Empty response from Gemini API');
      }

      const matches = JSON.parse(textResponse);
      return res.json(matches);

    } catch (err: any) {
      if (isRateLimitError(err)) {
        const retryAfterSeconds = extractRetryAfterSeconds(err);
        return res.status(429).json({
          error: `Rate limit reached. Please retry in ${retryAfterSeconds}s.`,
          retryAfterSeconds
        });
      }
      console.error('Error matching job:', err);
      return res.status(500).json({ error: err.message || 'Failed to match job description' });
    }
  });

  app.post('/api/nl-search', async (req, res) => {
    try {
      const { query, availableTags } = req.body;
      if (!query || typeof query !== 'string' || !query.trim()) {
        return res.status(400).json({ error: 'Search query is required.' });
      }

      if (!ai) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on server.' });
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

      const response = await generateWithFallback(
        ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'],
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
                enum: ['HR', 'Accounts & Finance', 'IT', 'Sales', 'Marketing', 'Operations', 'Admin', 'Legal', 'Engineering', 'Customer Support', 'Other']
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
        }
      );

      const textResponse = response.text;
      if (!textResponse) {
        throw new Error('Empty response from Gemini API');
      }

      const parsedFilters = JSON.parse(textResponse);
      return res.json(parsedFilters);
    } catch (err: any) {
      if (isRateLimitError(err)) {
        const retryAfterSeconds = extractRetryAfterSeconds(err);
        return res.status(429).json({
          error: `Rate limit reached. Please retry in ${retryAfterSeconds}s.`,
          retryAfterSeconds
        });
      }
      console.error('Error parsing natural language search:', err);
      return res.status(500).json({ error: err.message || 'Failed to run natural-language search' });
    }
  });

  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  app.listen(Number(port), '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

startServer();
