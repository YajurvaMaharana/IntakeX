import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

async function startServer() {
  const app = express();
  const port = process.env.PORT || 3000;

  app.use(express.json({ limit: '10mb' }));

  // Initialize Gemini API
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

  // API endpoint for resume parsing
  app.post('/api/parse-resume', async (req, res) => {
    try {
      const { resumeText } = req.body;
      if (!resumeText || typeof resumeText !== 'string') {
        return res.status(400).json({ error: 'resumeText is required and must be a string.' });
      }

      if (!ai) {
        // Fallback mock parser if GEMINI_API_KEY is not set
        return res.json({
          full_name: "Rahul Sharma",
          email: "rahul.sharma@example.com",
          phone: "+919876543210",
          linkedin: "https://linkedin.com/in/rahulsharma",
          city: "Bengaluru",
          state: "Karnataka",
          country: "India",
          department: "Engineering",
          job_title: "Senior Software Engineer",
          seniority: "Senior",
          total_experience_years: 5.5,
          current_employer: "TechCorp India",
          skills: ["React", "TypeScript", "Node.js", "Python", "GraphQL", "AWS", "Docker", "PostgreSQL"],
          tools: ["VS Code", "Git", "Jira", "Postman", "AWS Console"],
          certifications: ["AWS Certified Developer"],
          highest_education: "B.Tech in Computer Science",
          university: "IIT Delhi",
          languages: ["English", "Hindi"],
          notice_period: "30 Days",
          expected_salary: "₹24,00,000",
          summary: "Results-driven Senior Software Engineer with 5.5+ years of experience building scalable web applications using React, Node.js, and cloud infrastructure. Proven track record of mentoring junior engineers and leading cross-functional delivery.",
          confidence: 95,
          missing_fields: []
        });
      }

      const prompt = `You are a Resume Parsing and Candidate Categorization Assistant for a recruitment/staffing business in India.
Read the following resume text and return structured data strictly as a valid JSON object matching the requested schema.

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
}

RESUME TEXT:
${resumeText}`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        }
      });

      const textResponse = response.text;
      if (!textResponse) {
        throw new Error('Empty response from Gemini API');
      }

      const parsedData = JSON.parse(textResponse);
      return res.json(parsedData);

    } catch (err: any) {
      console.error('Error parsing resume:', err);
      return res.status(500).json({ error: err.message || 'Failed to parse resume' });
    }
  });

  // Create Vite server in middleware mode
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
