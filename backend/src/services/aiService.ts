import Groq from 'groq-sdk';
import { z } from 'zod';
import { env } from '../config/env';
import { IResumeParsedSection, IResumeAnalysis } from '../models/Resume';
import { logger } from '../utils/logger';

// llama-3.1-8b-instant: free tier — 14,400 req/day, 30 RPM, 6,000 TPM
const groq = new Groq({ apiKey: env.GROQ_API_KEY });

function extractRetryAfterMs(err: unknown): number | null {
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/try again in ([\d.]+)s/i);
  return match ? Math.ceil(parseFloat(match[1]) * 1000) + 500 : null;
}

async function callAI(systemPrompt: string, userContent: string, retries = 2): Promise<unknown> {
  try {
    const response = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
      temperature: 0.3,
      max_tokens: 1200,
      response_format: { type: 'json_object' },
    });
    const text = response.choices[0]?.message?.content ?? '{}';
    return JSON.parse(text);
  } catch (err) {
    const waitMs = extractRetryAfterMs(err);
    if (waitMs && retries > 0) {
      logger.warn(`Groq rate limit hit — retrying in ${waitMs}ms`);
      await new Promise(res => setTimeout(res, waitMs));
      return callAI(systemPrompt, userContent, retries - 1);
    }
    throw err;
  }
}

// ---------- Analysis ----------

const analysisSchema = z.object({
  detectedSkills: z.array(z.string()).catch([]),
  missingSkills:  z.array(z.string()).catch([]),
  atScore:        z.number().min(0).max(100).catch(0),
  suggestions:    z.array(z.string()).catch(['Please try re-analyzing.']),
});

export async function analyzeResume(
  rawText: string,
  _sections: IResumeParsedSection,
  jobTarget?: string
): Promise<IResumeAnalysis> {
  const role = jobTarget || 'a modern software or business professional';

  const systemPrompt = `You are an expert resume analyst and ATS specialist. Analyze the provided resume text and return a JSON object with exactly these keys:
- detectedSkills: array of strings — all technical and soft skills explicitly or implicitly mentioned
- missingSkills: array of strings — high-value skills missing for ${role} in 2025
- atScore: number 0–100 — ATS compatibility score (higher = more ATS-friendly format and keywords)
- suggestions: array of 5–7 strings — specific, actionable improvements the candidate should make

Return only valid JSON, nothing else.`;

  try {
    const raw = await callAI(systemPrompt, `Resume text:\n\n${rawText.slice(0, 3000)}`);
    const result = analysisSchema.parse(raw);
    return {
      detectedSkills: result.detectedSkills,
      missingSkills:  result.missingSkills,
      atScore:        result.atScore,
      suggestions:    result.suggestions,
      rawAnalysis:    JSON.stringify(result),
    };
  } catch (error) {
    logger.error('Groq analysis failed:', error);
    return {
      detectedSkills: [],
      missingSkills:  [],
      atScore: 0,
      suggestions: ['AI analysis encountered an error. Please try re-analyzing.'],
    };
  }
}

// ---------- Rewrite ----------

export interface RewrittenSections {
  summary:        string;
  experience:     string;
  education:      string;
  skills:         string;
  certifications?: string;
  projects?:       string;
}

function coerceToString(val: unknown): unknown {
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) {
    return val
      .map((item) => {
        if (typeof item === 'string') return item;
        if (typeof item === 'object' && item !== null) {
          return Object.values(item as Record<string, unknown>)
            .filter((v) => v != null && v !== '')
            .map((v) => (Array.isArray(v) ? v.join(', ') : String(v)))
            .join(' | ');
        }
        return String(item);
      })
      .join('\n');
  }
  if (typeof val === 'object' && val !== null) {
    return Object.values(val as Record<string, unknown>)
      .filter((v) => v != null && v !== '')
      .map((v) => (Array.isArray(v) ? v.join(', ') : String(v)))
      .join('\n');
  }
  return val;
}

const coercedStr = (fallback: string) =>
  z.preprocess(coerceToString, z.string().catch(fallback));
const coercedOptional = z.preprocess(coerceToString, z.string().optional()).catch(undefined);

const rewrittenSectionsSchema = z.object({
  summary:        coercedStr(''),
  experience:     coercedStr(''),
  education:      coercedStr(''),
  skills:         coercedStr(''),
  certifications: coercedOptional,
  projects:       coercedOptional,
});

function parseRewrittenSections(raw: unknown): RewrittenSections {
  const r = rewrittenSectionsSchema.parse(raw);
  return {
    summary:        r.summary,
    experience:     r.experience,
    education:      r.education,
    skills:         r.skills,
    certifications: r.certifications,
    projects:       r.projects,
  };
}

export async function rewriteForPolished(
  sections: IResumeParsedSection,
  analysis: IResumeAnalysis
): Promise<RewrittenSections> {
  const systemPrompt = `You are a professional resume writer. Rewrite the resume sections to be polished, compelling, and professional. Return JSON with keys: summary, experience, education, skills, certifications (optional), projects (optional).

Rules:
- Improve language and word choice
- Quantify achievements where plausible (e.g. "Reduced load time by 40%", "Led team of 5")
- Fix grammar and awkward phrasing
- Make it compelling and human-readable
- Incorporate these improvements: ${analysis.suggestions.slice(0, 3).join('; ')}

Return only valid JSON, nothing else.`;

  const raw = await callAI(systemPrompt, JSON.stringify({ sections }).slice(0, 3000));
  return parseRewrittenSections(raw);
}

export async function rewriteForATS(
  sections: IResumeParsedSection,
  analysis: IResumeAnalysis,
  jobTarget?: string
): Promise<RewrittenSections> {
  const role = jobTarget || 'a software or business professional';
  const keywords = [...analysis.detectedSkills, ...analysis.missingSkills].slice(0, 20).join(', ');

  const systemPrompt = `You are an ATS optimization expert. Rewrite the resume for maximum ATS compatibility for ${role}. Return JSON with keys: summary, experience, education, skills, certifications (optional), projects (optional).

Strict ATS rules:
- Plain text only — no tables, columns, or special characters
- Standard section headings: Summary, Experience, Education, Skills
- Include these keywords naturally: ${keywords}
- Skills section: comma-separated flat list only
- Dates format: Month YYYY – Month YYYY
- Spell out acronyms at least once

Return only valid JSON, nothing else.`;

  const raw = await callAI(systemPrompt, JSON.stringify({ sections }).slice(0, 3000));
  return parseRewrittenSections(raw);
}
