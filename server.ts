import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

async function startServer() {
  const app = express();
  const port = process.env.PORT || 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

  app.post('/api/parse-resume', async (req, res) => {
    try {
      const { resumeText, fileBase64, mimeType } = req.body;
      if (!resumeText && (!fileBase64 || !mimeType)) {
        return res.status(400).json({ error: 'resumeText or fileBase64 with mimeType is required.' });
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

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              full_name: { type: 'STRING', nullable: true },
              email: { type: 'STRING', nullable: true },
              phone: { type: 'STRING', nullable: true },
              linkedin: { type: 'STRING', nullable: true },
              city: { type: 'STRING', nullable: true },
              state: { type: 'STRING', nullable: true },
              country: { type: 'STRING', nullable: true },
              department: { type: 'STRING', enum: ["HR", "Accounts & Finance", "IT", "Sales", "Marketing", "Operations", "Admin", "Legal", "Engineering", "Customer Support", "Other"], nullable: true },
              job_title: { type: 'STRING', nullable: true },
              seniority: { type: 'STRING', enum: ["Fresher", "Junior", "Mid", "Senior", "Manager", "Director"], nullable: true },
              total_experience_years: { type: 'NUMBER', nullable: true },
              current_employer: { type: 'STRING', nullable: true },
              skills: { type: 'ARRAY', items: { type: 'STRING' } },
              tools: { type: 'ARRAY', items: { type: 'STRING' } },
              certifications: { type: 'ARRAY', items: { type: 'STRING' } },
              highest_education: { type: 'STRING', nullable: true },
              university: { type: 'STRING', nullable: true },
              languages: { type: 'ARRAY', items: { type: 'STRING' } },
              notice_period: { type: 'STRING', nullable: true },
              expected_salary: { type: 'STRING', nullable: true },
              summary: { type: 'STRING', nullable: true },
              confidence: { type: 'NUMBER' },
              missing_fields: { type: 'ARRAY', items: { type: 'STRING' } }
            },
            required: ["confidence", "skills", "tools", "certifications", "languages", "missing_fields"]
          },
          temperature: 0.1,
        }
      });

      const textResponse = response.text;
      if (!textResponse) {
        throw new Error('Empty response from Gemini API');
      }

      const parsedData = JSON.parse(textResponse);

      // Rule 6 check: If full_name is null or looks like garbage (starts with "%PDF" or contains no letters)
      if (!parsedData.full_name || parsedData.full_name.startsWith('%PDF') || !/[a-zA-Z]/.test(parsedData.full_name)) {
        throw new Error('Invalid resume: unreadable or garbage full_name extracted');
      }

      return res.json(parsedData);

    } catch (err: any) {
      console.error('Error parsing resume:', err);
      return res.status(500).json({ error: err.message || 'Failed to parse resume' });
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

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        }
      });

      const textResponse = response.text;
      if (!textResponse) {
        throw new Error('Empty response from Gemini API');
      }

      const matches = JSON.parse(textResponse);
      return res.json(matches);

    } catch (err: any) {
      console.error('Error matching job:', err);
      return res.status(500).json({ error: err.message || 'Failed to match job description' });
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
