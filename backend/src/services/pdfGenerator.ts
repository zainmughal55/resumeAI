import puppeteer from 'puppeteer';
import { RewrittenSections } from './aiService';

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function textToHTML(text?: string): string {
  if (!text) return '';
  return esc(text)
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return '';
      if (trimmed.startsWith('•') || trimmed.startsWith('-') || trimmed.startsWith('*')) {
        return `<li>${esc(trimmed.replace(/^[•\-*]\s*/, ''))}</li>`;
      }
      return `<p>${esc(trimmed)}</p>`;
    })
    .join('');
}

function buildPolishedHTML(name: string, email: string, sections: RewrittenSections): string {
  const skillTags = (sections.skills || '')
    .split(/[,\n•\-]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => `<span class="tag">${esc(s)}</span>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: 'Georgia', 'Times New Roman', serif;
    font-size: 10.5pt;
    color: #1a1a2e;
    padding: 44px 52px;
    max-width: 800px;
    margin: 0 auto;
    line-height: 1.55;
  }
  h1 { font-size: 26pt; color: #16213e; letter-spacing: 0.5px; font-weight: 700; }
  .contact { color: #555; font-size: 9.5pt; margin: 6px 0 22px; }
  .divider { border: none; border-top: 2.5px solid #0f3460; margin: 0 0 20px; }
  h2 {
    font-size: 11pt;
    color: #0f3460;
    text-transform: uppercase;
    letter-spacing: 2px;
    margin: 20px 0 8px;
    font-weight: 700;
  }
  p { margin-bottom: 6px; font-size: 10pt; color: #2d2d2d; }
  ul { padding-left: 18px; margin-bottom: 6px; }
  li { margin-bottom: 4px; font-size: 10pt; }
  .tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
  .tag {
    background: #e8f4f8;
    color: #0f3460;
    padding: 3px 12px;
    border-radius: 20px;
    font-size: 9pt;
    font-family: Arial, sans-serif;
    border: 1px solid #c5dde8;
  }
</style>
</head>
<body>
  <h1>${esc(name)}</h1>
  <p class="contact">${esc(email)}</p>
  <hr class="divider">

  ${sections.summary ? `<h2>Professional Summary</h2>${textToHTML(sections.summary)}` : ''}
  ${sections.experience ? `<h2>Experience</h2>${textToHTML(sections.experience)}` : ''}
  ${sections.education ? `<h2>Education</h2>${textToHTML(sections.education)}` : ''}
  ${sections.skills ? `<h2>Skills</h2><div class="tags">${skillTags}</div>` : ''}
  ${sections.projects ? `<h2>Projects</h2>${textToHTML(sections.projects)}` : ''}
  ${sections.certifications ? `<h2>Certifications</h2>${textToHTML(sections.certifications)}` : ''}
</body>
</html>`;
}

function buildATSHTML(name: string, email: string, sections: RewrittenSections): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10.5pt;
    color: #000;
    padding: 36px 44px;
    max-width: 780px;
    margin: 0 auto;
    line-height: 1.5;
  }
  h1 { font-size: 14pt; font-weight: bold; }
  .contact { font-size: 9.5pt; margin: 3px 0 14px; }
  h2 {
    font-size: 11pt;
    font-weight: bold;
    text-transform: uppercase;
    border-bottom: 1px solid #000;
    padding-bottom: 2px;
    margin: 14px 0 6px;
  }
  p { margin-bottom: 4px; font-size: 10pt; }
  ul { padding-left: 16px; margin-bottom: 4px; }
  li { margin-bottom: 3px; font-size: 10pt; }
</style>
</head>
<body>
  <h1>${esc(name)}</h1>
  <p class="contact">${esc(email)}</p>

  ${sections.summary ? `<h2>Summary</h2>${textToHTML(sections.summary)}` : ''}
  ${sections.experience ? `<h2>Experience</h2>${textToHTML(sections.experience)}` : ''}
  ${sections.education ? `<h2>Education</h2>${textToHTML(sections.education)}` : ''}
  ${sections.skills ? `<h2>Skills</h2><p>${esc(sections.skills.replace(/\n/g, ', '))}</p>` : ''}
  ${sections.projects ? `<h2>Projects</h2>${textToHTML(sections.projects)}` : ''}
  ${sections.certifications ? `<h2>Certifications</h2>${textToHTML(sections.certifications)}` : ''}
</body>
</html>`;
}

async function renderPage(page: Awaited<ReturnType<Awaited<ReturnType<typeof puppeteer.launch>>['newPage']>>, html: string): Promise<Buffer> {
  await page.setContent(html, { waitUntil: 'load' });
  const pdf = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' },
  });
  return Buffer.from(pdf);
}

export async function generateBothPDFs(
  name: string,
  email: string,
  polishedSections: RewrittenSections,
  atsSections: RewrittenSections
): Promise<{ polished: Buffer; ats: Buffer }> {
  const executablePath =
    process.platform === 'darwin'
      ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
      : process.env.CHROME_PATH ?? 'google-chrome-stable';

  const browser = await puppeteer.launch({
    headless: 'new' as const,
    executablePath,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  });
  try {
    const [polishedPage, atsPage] = await Promise.all([browser.newPage(), browser.newPage()]);
    const [polished, ats] = await Promise.all([
      renderPage(polishedPage, buildPolishedHTML(name, email, polishedSections)),
      renderPage(atsPage, buildATSHTML(name, email, atsSections)),
    ]);
    return { polished, ats };
  } finally {
    await browser.close();
  }
}
