import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { IResumeParsedSection } from '../models/Resume';
import { ApiError } from '../utils/ApiError';

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
];

function extractSections(text: string): IResumeParsedSection {
  const sectionMap: Array<{ key: keyof IResumeParsedSection; pattern: RegExp }> = [
    { key: 'summary', pattern: /\b(summary|objective|profile|about me|professional summary)\b/i },
    { key: 'experience', pattern: /\b(experience|work history|employment|professional experience|work experience)\b/i },
    { key: 'education', pattern: /\b(education|academic background|qualifications|degrees)\b/i },
    { key: 'skills', pattern: /\b(skills|technical skills|competencies|expertise|technologies|key skills)\b/i },
    { key: 'certifications', pattern: /\b(certifications|certificates|licenses|accreditations)\b/i },
    { key: 'projects', pattern: /\b(projects|portfolio|personal projects|side projects)\b/i },
  ];

  const lines = text.split('\n');
  const found: Array<{ key: keyof IResumeParsedSection; lineIndex: number }> = [];

  lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (trimmed.length < 50) {
      for (const { key, pattern } of sectionMap) {
        if (pattern.test(trimmed) && !found.find((f) => f.key === key)) {
          found.push({ key, lineIndex: i });
        }
      }
    }
  });

  found.sort((a, b) => a.lineIndex - b.lineIndex);

  const sections: IResumeParsedSection = {};
  found.forEach(({ key, lineIndex }, i) => {
    const nextLineIndex = found[i + 1]?.lineIndex ?? lines.length;
    sections[key] = lines.slice(lineIndex, nextLineIndex).join('\n').trim();
  });

  return sections;
}

export interface ParseResult {
  rawText: string;
  sections: IResumeParsedSection;
}

export async function parseResume(buffer: Buffer, mimeType: string): Promise<ParseResult> {
  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    throw new ApiError(400, 'Unsupported file format. Please upload a PDF or DOCX file.');
  }

  let rawText = '';

  if (mimeType === 'application/pdf') {
    const data = await pdfParse(buffer);
    rawText = data.text;
  } else {
    const result = await mammoth.extractRawText({ buffer });
    rawText = result.value;
  }

  if (!rawText.trim()) {
    throw new ApiError(400, 'Could not extract text from this file. Make sure it is not image-only or password-protected.');
  }

  return { rawText, sections: extractSections(rawText) };
}
