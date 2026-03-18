import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

/**
 * Export template to PDF
 *
 * Strategy:
 * 1. Write HTML content to temp file
 * 2. Use headless Chrome/Chromium to render to PDF (best quality)
 * 3. Fallback: use wkhtmltopdf if available
 * 4. Fallback: use Playwright if installed
 *
 * The PDF preserves all styling, fonts, and layout from the HTML template.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { content, path: filePath } = body;

    if (!content) {
      return NextResponse.json({ error: 'content required' }, { status: 400 });
    }

    const ext = filePath ? path.extname(filePath).toLowerCase() : '.html';

    // For non-HTML files, wrap in basic HTML
    let htmlContent = content;
    if (ext !== '.html') {
      htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Inter, -apple-system, sans-serif; padding: 48px; max-width: 800px; margin: 0 auto; color: #333; line-height: 1.6; }
    pre { background: #f4f4f4; padding: 16px; border-radius: 4px; overflow-x: auto; font-size: 12px; }
    code { font-family: 'JetBrains Mono', Menlo, monospace; }
    h1, h2, h3 { color: #1a1a1a; }
    a { color: #0066cc; }
  </style>
</head>
<body>
${ext === '.md' ? markdownToHtml(content) : `<pre><code>${escapeHtml(content)}</code></pre>`}
</body>
</html>`;
    }

    // Write temp HTML file
    const tmpDir = os.tmpdir();
    const tmpHtml = path.join(tmpDir, `zeus-template-${Date.now()}.html`);
    const tmpPdf = path.join(tmpDir, `zeus-template-${Date.now()}.pdf`);

    fs.writeFileSync(tmpHtml, htmlContent, 'utf-8');

    // Try rendering with available tools
    const rendered = await tryRenderPDF(tmpHtml, tmpPdf);

    if (!rendered) {
      // Cleanup
      try { fs.unlinkSync(tmpHtml); } catch {}
      return NextResponse.json({ error: 'No PDF renderer available. Install chromium, wkhtmltopdf, or playwright.' }, { status: 500 });
    }

    // Read PDF and return as blob
    const pdfBuffer = fs.readFileSync(tmpPdf);

    // Cleanup
    try { fs.unlinkSync(tmpHtml); } catch {}
    try { fs.unlinkSync(tmpPdf); } catch {}

    return new Response(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="template-export.pdf"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

async function tryRenderPDF(htmlPath: string, pdfPath: string): Promise<boolean> {
  // Strategy 1: Playwright (best quality, most likely installed)
  try {
    const result = await execPromise(
      `npx playwright pdf "file://${htmlPath}" "${pdfPath}" --format=A4 2>/dev/null`
    );
    if (fs.existsSync(pdfPath) && fs.statSync(pdfPath).size > 0) return true;
  } catch {}

  // Strategy 2: Headless Chrome
  const chromePaths = [
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ];
  for (const chrome of chromePaths) {
    if (fs.existsSync(chrome)) {
      try {
        await execPromise(
          `"${chrome}" --headless --disable-gpu --no-sandbox --print-to-pdf="${pdfPath}" "file://${htmlPath}" 2>/dev/null`
        );
        if (fs.existsSync(pdfPath) && fs.statSync(pdfPath).size > 0) return true;
      } catch {}
    }
  }

  // Strategy 3: wkhtmltopdf
  try {
    await execPromise(`which wkhtmltopdf && wkhtmltopdf "${htmlPath}" "${pdfPath}" 2>/dev/null`);
    if (fs.existsSync(pdfPath) && fs.statSync(pdfPath).size > 0) return true;
  } catch {}

  return false;
}

function execPromise(cmd: string): Promise<string> {
  return new Promise((resolve, reject) => {
    exec(cmd, { timeout: 30000 }, (err, stdout, stderr) => {
      if (err) reject(err);
      else resolve(stdout);
    });
  });
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function markdownToHtml(md: string): string {
  // Basic markdown to HTML conversion
  return md
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
    .replace(/^(?!<[hul])(.*\S.*)$/gm, '<p>$1</p>')
    .replace(/\n{2,}/g, '\n');
}
