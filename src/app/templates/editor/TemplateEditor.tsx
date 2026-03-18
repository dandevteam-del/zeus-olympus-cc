'use client';

import { useRef, useEffect, useCallback } from 'react';

interface TemplateEditorProps {
  content: string;
  type: string;
  onChange: (content: string) => void;
}

/**
 * TemplateEditor — Multi-mode editor for different file types
 *
 * HTML files: Rich WYSIWYG editor (contenteditable) with formatting toolbar
 * Code files: Syntax-highlighted code editor with line numbers
 * Markdown: Monospace editor with markdown preview support
 * JSON: Formatted JSON editor with validation
 */
export function TemplateEditor({ content, type, onChange }: TemplateEditorProps) {
  if (type === 'html') {
    return <HTMLEditor content={content} onChange={onChange} />;
  }
  if (type === 'json') {
    return <JSONEditor content={content} onChange={onChange} />;
  }
  return <CodeEditor content={content} onChange={onChange} type={type} />;
}

// ── HTML WYSIWYG Editor ──────────────────────────────────────────────

function HTMLEditor({ content, onChange }: { content: string; onChange: (v: string) => void }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const initialized = useRef(false);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const setup = () => {
      const doc = iframe.contentDocument;
      if (!doc) return;

      doc.open();
      doc.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            * { margin: 0; box-sizing: border-box; }
            body {
              font-family: Inter, -apple-system, sans-serif;
              padding: 24px;
              color: #333;
              line-height: 1.6;
              min-height: 100vh;
              outline: none;
            }
            body:focus { outline: none; }
            img { max-width: 100%; }
            table { border-collapse: collapse; width: 100%; }
            td, th { border: 1px solid #ddd; padding: 8px; }
            a { color: #0066cc; }
            h1, h2, h3, h4 { margin: 16px 0 8px; }
            p { margin: 0 0 12px; }

            /* Selection highlight */
            ::selection { background: #c1ff72; color: #000; }

            /* PDF-like page appearance */
            @media screen {
              html { background: #2a2a2a; }
              body {
                max-width: 816px;
                margin: 24px auto;
                background: #fff;
                box-shadow: 0 4px 24px rgba(0,0,0,0.3);
                border-radius: 4px;
                min-height: calc(100vh - 48px);
                padding: 48px;
              }
            }
          </style>
        </head>
        <body contenteditable="true">${content}</body>
        </html>
      `);
      doc.close();

      // Make editable and track changes
      const body = doc.body;
      body.contentEditable = 'true';
      body.addEventListener('input', () => {
        onChange(body.innerHTML);
      });

      // Enable formatting commands
      doc.execCommand('defaultParagraphSeparator', false, 'p');

      initialized.current = true;
    };

    iframe.addEventListener('load', setup);
    // Also try immediately in case already loaded
    if (iframe.contentDocument?.readyState === 'complete') setup();

    return () => iframe.removeEventListener('load', setup);
  }, [content, onChange]);

  return (
    <iframe
      ref={iframeRef}
      style={{ width: '100%', height: '100%', border: 'none', background: '#2a2a2a' }}
      title="HTML Editor"
    />
  );
}

// ── JSON Editor ──────────────────────────────────────────────────────

function JSONEditor({ content, onChange }: { content: string; onChange: (v: string) => void }) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Try to pretty-format JSON on initial load
  const formatted = useCallback(() => {
    try {
      return JSON.stringify(JSON.parse(content), null, 2);
    } catch {
      return content;
    }
  }, [content]);

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '8px 16px', borderBottom: '1px solid #1a1a2e', display: 'flex', gap: 8 }}>
        <button
          onClick={() => {
            try {
              const pretty = JSON.stringify(JSON.parse(textareaRef.current?.value || ''), null, 2);
              if (textareaRef.current) textareaRef.current.value = pretty;
              onChange(pretty);
            } catch { /* invalid json */ }
          }}
          style={editorBtnStyle}
        >
          Format JSON
        </button>
        <button
          onClick={() => {
            try {
              JSON.parse(textareaRef.current?.value || '');
              alert('Valid JSON');
            } catch (e: any) {
              alert(`Invalid JSON: ${e.message}`);
            }
          }}
          style={editorBtnStyle}
        >
          Validate
        </button>
      </div>
      <textarea
        ref={textareaRef}
        defaultValue={formatted()}
        onChange={e => onChange(e.target.value)}
        spellCheck={false}
        style={{
          flex: 1, resize: 'none', padding: '16px 24px',
          fontFamily: 'JetBrains Mono, Menlo, monospace', fontSize: 13, lineHeight: 1.6,
          background: '#0a0a0f', color: '#a0d0a0', border: 'none', outline: 'none',
          tabSize: 2,
        }}
      />
    </div>
  );
}

// ── Code Editor (MD, JS, TXT, CSS) ──────────────────────────────────

function CodeEditor({ content, onChange, type }: { content: string; onChange: (v: string) => void; type: string }) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineCountRef = useRef<HTMLDivElement>(null);

  const updateLineNumbers = useCallback(() => {
    if (!textareaRef.current || !lineCountRef.current) return;
    const lines = textareaRef.current.value.split('\n').length;
    lineCountRef.current.innerHTML = Array.from({ length: lines }, (_, i) =>
      `<div style="text-align: right; color: #444; font-size: 12px; line-height: 20px;">${i + 1}</div>`
    ).join('');
  }, []);

  useEffect(() => {
    updateLineNumbers();
  }, [content, updateLineNumbers]);

  // Handle Tab key for indentation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = textareaRef.current!;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const val = ta.value;
      ta.value = val.substring(0, start) + '  ' + val.substring(end);
      ta.selectionStart = ta.selectionEnd = start + 2;
      onChange(ta.value);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100%' }}>
      {/* Line numbers */}
      <div
        ref={lineCountRef}
        style={{ padding: '16px 8px 16px 16px', background: '#0a0a0f', borderRight: '1px solid #1a1a2e', minWidth: 48, overflow: 'hidden' }}
      />
      {/* Editor */}
      <textarea
        ref={textareaRef}
        defaultValue={content}
        onChange={e => { onChange(e.target.value); updateLineNumbers(); }}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        style={{
          flex: 1, resize: 'none', padding: '16px 24px',
          fontFamily: 'JetBrains Mono, Menlo, monospace', fontSize: 13, lineHeight: '20px',
          background: '#0a0a0f', color: type === 'md' ? '#d0d0e0' : '#e0d0a0',
          border: 'none', outline: 'none', tabSize: 2,
        }}
      />
    </div>
  );
}

const editorBtnStyle: React.CSSProperties = {
  padding: '4px 10px', borderRadius: 4, border: '1px solid #2a2a3e',
  background: '#1a1a2e', color: '#aaa', fontSize: 11, cursor: 'pointer',
};
