'use client';

import { useState, useEffect, useCallback } from 'react';
import { TemplateEditor } from './editor/TemplateEditor';

// ── Types ──────────────────────────────────────────────────────────────

interface TemplateFile {
  id?: string;
  name: string;
  path: string;
  relativePath: string;
  category: string;
  subcategory: string;
  type: 'html' | 'md' | 'json' | 'js' | 'txt' | 'pdf' | 'png' | 'css';
  size: number;
  modified: string;
  active: boolean;
}

// ── Constants ──────────────────────────────────────────────────────────

const CATEGORY_META: Record<string, { icon: string; label: string }> = {
  email:              { icon: '📧', label: 'Email Templates' },
  call:               { icon: '📞', label: 'Call Scripts & Personas' },
  sms:                { icon: '💬', label: 'SMS Templates' },
  'digital-products': { icon: '📚', label: 'Digital Products' },
  'print-materials':  { icon: '🖨️', label: 'Print Materials' },
  'n8n-workflows':    { icon: '⚙️', label: 'N8N Workflows' },
};

// ── Main Page ──────────────────────────────────────────────────────────

export default function TemplateWorkspace() {
  const [files, setFiles] = useState<TemplateFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<TemplateFile | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [previewMode, setPreviewMode] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [viewMode, setViewMode] = useState<'all' | 'active'>('all');
  const [toggling, setToggling] = useState<string | null>(null);
  const [branding, setBranding] = useState(false);
  const [brandKits, setBrandKits] = useState<{ name: string; brand: string; company: string; accent: string }[]>([]);
  const [selectedBrandKit, setSelectedBrandKit] = useState<string>('opulentbots');

  // Load available brand kits
  useEffect(() => {
    fetch('/templates/api/brand')
      .then(r => r.json())
      .then(data => { if (data.kits) setBrandKits(data.kits); })
      .catch(() => setBrandKits([{ name: 'opulentbots', brand: 'OpulentBots', company: 'Opulent Bots LLC', accent: '#c1ff72' }]));
  }, []);

  // Load file list
  useEffect(() => {
    setLoading(true);
    const params = viewMode === 'active' ? '?active=true' : '';
    fetch(`/templates/api/list${params}`)
      .then(r => r.json())
      .then(data => {
        setFiles(data.files || []);
        const cats = new Set<string>((data.files || []).map((f: TemplateFile) => f.category));
        setExpandedCategories(cats);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [viewMode]);

  // Load file content
  const openFile = useCallback(async (file: TemplateFile) => {
    if (dirty && !confirm('You have unsaved changes. Discard?')) return;
    setSelectedFile(file);
    setDirty(false);
    setPreviewMode(false);
    try {
      const r = await fetch(`/templates/api/read?path=${encodeURIComponent(file.path)}`);
      const data = await r.json();
      setFileContent(data.content || '');
    } catch (err) {
      console.error('Failed to read file:', err);
      setFileContent('');
    }
  }, [dirty]);

  // Save file
  const saveFile = useCallback(async () => {
    if (!selectedFile) return;
    setSaving(true);
    try {
      const r = await fetch('/templates/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: selectedFile.path, content: fileContent }),
      });
      if (r.ok) {
        setDirty(false);
        setToast({ msg: `Saved ${selectedFile.name}`, type: 'success' });
      } else {
        setToast({ msg: 'Save failed', type: 'error' });
      }
    } catch {
      setToast({ msg: 'Save failed', type: 'error' });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 3000);
    }
  }, [selectedFile, fileContent]);

  // Export to PDF
  const exportPDF = useCallback(async () => {
    if (!selectedFile) return;
    try {
      const r = await fetch('/templates/api/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: selectedFile.path, content: fileContent }),
      });
      if (r.ok) {
        const blob = await r.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = selectedFile.name.replace(/\.[^.]+$/, '.pdf');
        a.click();
        URL.revokeObjectURL(url);
        setToast({ msg: 'PDF exported', type: 'success' });
      }
    } catch {
      setToast({ msg: 'PDF export failed', type: 'error' });
    }
    setTimeout(() => setToast(null), 3000);
  }, [selectedFile, fileContent]);

  // Brand file — apply OpulentBots branding
  const brandFile = useCallback(async () => {
    if (!selectedFile) return;
    setBranding(true);
    try {
      // Auto-detect format from category/subcategory
      let format = 'digital-product';
      const cat = selectedFile.category;
      const sub = selectedFile.subcategory;
      if (cat === 'email') format = 'email';
      else if (cat === 'call' || cat === 'sms') format = 'call-script';
      else if (sub.includes('proposal')) format = 'proposal';
      else if (sub.includes('report')) format = 'report';
      else if (sub.includes('ebook')) format = 'ebook';
      else if (sub.includes('playbook')) format = 'playbook';
      else if (sub.includes('masterclass')) format = 'masterclass';
      else if (sub.includes('security-audit')) format = 'security-audit';
      else if (sub.includes('lead-magnet')) format = 'lead-magnet';

      const r = await fetch('/templates/api/brand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: fileContent, format, brandKit: selectedBrandKit }),
      });
      if (r.ok) {
        const data = await r.json();
        setFileContent(data.content);
        setDirty(true);
        setToast({ msg: `Branded as ${format} (${data.brandKit || selectedBrandKit})`, type: 'success' });
      } else {
        const err = await r.json().catch(() => ({ error: 'Unknown error' }));
        setToast({ msg: `Branding failed: ${err.error}`, type: 'error' });
      }
    } catch {
      setToast({ msg: 'Branding failed', type: 'error' });
    } finally {
      setBranding(false);
      setTimeout(() => setToast(null), 3000);
    }
  }, [selectedFile, fileContent, selectedBrandKit]);

  // Toggle active status
  const toggleActive = useCallback(async (file: TemplateFile) => {
    if (!file.id) return;
    setToggling(file.id);
    try {
      const r = await fetch('/templates/api/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: file.id, active: !file.active }),
      });
      if (r.ok) {
        setFiles(prev => prev.map(f =>
          (f.id === file.id || f.path === file.path) ? { ...f, active: !f.active } : f
        ));
        if (selectedFile && (selectedFile.id === file.id || selectedFile.path === file.path)) {
          setSelectedFile({ ...selectedFile, active: !selectedFile.active });
        }
        setToast({ msg: `${file.name} ${!file.active ? 'activated' : 'deactivated'}`, type: 'success' });
      } else {
        setToast({ msg: 'Toggle failed', type: 'error' });
      }
    } catch {
      setToast({ msg: 'Toggle failed', type: 'error' });
    } finally {
      setToggling(null);
      setTimeout(() => setToast(null), 3000);
    }
  }, [selectedFile]);

  // Bulk activate category
  const bulkToggleCategory = useCallback(async (category: string, active: boolean) => {
    try {
      const r = await fetch('/templates/api/bulk-toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, active }),
      });
      if (r.ok) {
        const data = await r.json();
        setFiles(prev => prev.map(f =>
          f.category === category ? { ...f, active } : f
        ));
        setToast({ msg: `${data.count} templates ${active ? 'activated' : 'deactivated'}`, type: 'success' });
      }
    } catch {
      setToast({ msg: 'Bulk toggle failed', type: 'error' });
    }
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        saveFile();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [saveFile]);

  // Group files by category
  const grouped = files.reduce<Record<string, Record<string, TemplateFile[]>>>((acc, f) => {
    if (searchQuery && !f.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !f.subcategory.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !f.category.toLowerCase().includes(searchQuery.toLowerCase())) return acc;
    if (!acc[f.category]) acc[f.category] = {};
    if (!acc[f.category][f.subcategory]) acc[f.category][f.subcategory] = [];
    acc[f.category][f.subcategory].push(f);
    return acc;
  }, {});

  const activeCount = files.filter(f => f.active).length;

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0a0a0a', color: '#e0e0e0', fontFamily: 'Inter, sans-serif' }}>
      {/* ── Sidebar: File Browser ──────────────────────────── */}
      <aside style={{ width: 340, borderRight: '1px solid #1a1a2e', display: 'flex', flexDirection: 'column', background: '#0d0d14' }}>
        {/* Header */}
        <div style={{ padding: '16px 16px 12px', borderBottom: '1px solid #1a1a2e' }}>
          <h1 style={{ fontSize: 18, fontWeight: 700, color: '#c1ff72', margin: 0, marginBottom: 12 }}>
            Template Workspace
          </h1>

          {/* View Mode Toggle */}
          <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
            <button
              onClick={() => setViewMode('all')}
              style={{
                flex: 1, padding: '7px 0', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                border: viewMode === 'all' ? '1px solid #c1ff72' : '1px solid #2a2a3e',
                background: viewMode === 'all' ? '#c1ff72' : '#1a1a2e',
                color: viewMode === 'all' ? '#000' : '#888',
              }}
            >
              All Templates
            </button>
            <button
              onClick={() => setViewMode('active')}
              style={{
                flex: 1, padding: '7px 0', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                border: viewMode === 'active' ? '1px solid #c1ff72' : '1px solid #2a2a3e',
                background: viewMode === 'active' ? '#c1ff72' : '#1a1a2e',
                color: viewMode === 'active' ? '#000' : '#888',
              }}
            >
              Active ({activeCount})
            </button>
          </div>

          <input
            type="text"
            placeholder="Search templates..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{
              width: '100%', padding: '8px 12px', borderRadius: 6,
              border: '1px solid #2a2a3e', background: '#111118', color: '#e0e0e0',
              fontSize: 13, outline: 'none', boxSizing: 'border-box',
            }}
          />
        </div>

        {/* File Tree */}
        <div style={{ flex: 1, overflow: 'auto', padding: '8px 0' }}>
          {loading ? (
            <div style={{ padding: 20, textAlign: 'center', color: '#666' }}>Loading templates...</div>
          ) : Object.keys(grouped).length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', color: '#666' }}>
              {viewMode === 'active' ? 'No active templates. Switch to "All" and activate some.' : 'No templates found'}
            </div>
          ) : (
            Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b)).map(([cat, subs]) => {
              const meta = CATEGORY_META[cat] || { icon: '📄', label: cat };
              const isExpanded = expandedCategories.has(cat);
              const catFiles = Object.values(subs).flat();
              const catActiveCount = catFiles.filter(f => f.active).length;

              return (
                <div key={cat}>
                  <div
                    style={{
                      padding: '8px 12px', display: 'flex', alignItems: 'center',
                      gap: 6, fontSize: 13, fontWeight: 600, color: '#c1ff72',
                      userSelect: 'none',
                    }}
                  >
                    <span
                      onClick={() => {
                        const next = new Set(expandedCategories);
                        isExpanded ? next.delete(cat) : next.add(cat);
                        setExpandedCategories(next);
                      }}
                      style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}
                    >
                      <span style={{ fontSize: 10, color: '#666' }}>{isExpanded ? '▼' : '▶'}</span>
                      <span>{meta.icon}</span>
                      <span>{meta.label}</span>
                      <span style={{ fontSize: 11, color: '#555', fontWeight: 400 }}>
                        {catActiveCount}/{catFiles.length}
                      </span>
                    </span>

                    {/* Bulk activate/deactivate */}
                    {viewMode === 'all' && (
                      <button
                        onClick={() => bulkToggleCategory(cat, catActiveCount < catFiles.length)}
                        style={{
                          padding: '2px 6px', borderRadius: 4, fontSize: 10, cursor: 'pointer',
                          border: '1px solid #2a2a3e', background: catActiveCount === catFiles.length ? '#1a3a1a' : '#1a1a2e',
                          color: catActiveCount === catFiles.length ? '#c1ff72' : '#666',
                        }}
                        title={catActiveCount === catFiles.length ? 'Deactivate all' : 'Activate all'}
                      >
                        {catActiveCount === catFiles.length ? 'All On' : 'Activate All'}
                      </button>
                    )}
                  </div>

                  {isExpanded && Object.entries(subs).sort(([a], [b]) => a.localeCompare(b)).map(([sub, subFiles]) => (
                    <div key={sub}>
                      <div style={{ padding: '4px 16px 4px 36px', fontSize: 11, color: '#888', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        {sub.replace(/-/g, ' ')}
                      </div>
                      {subFiles.map(f => (
                        <div
                          key={f.path}
                          style={{
                            padding: '6px 12px 6px 48px', display: 'flex', alignItems: 'center', gap: 6,
                            fontSize: 12, cursor: 'pointer',
                            color: selectedFile?.path === f.path ? '#c1ff72' : '#aaa',
                            background: selectedFile?.path === f.path ? '#1a1a2e' : 'transparent',
                          }}
                        >
                          <span
                            onClick={() => openFile(f)}
                            style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                            title={f.name}
                          >
                            {typeIcon(f.type)} {f.name}
                          </span>

                          {/* Active toggle dot */}
                          <span
                            onClick={(e) => { e.stopPropagation(); toggleActive(f); }}
                            title={f.active ? 'Active — click to deactivate' : 'Inactive — click to activate'}
                            style={{
                              width: 10, height: 10, borderRadius: '50%', flexShrink: 0, cursor: 'pointer',
                              background: f.active ? '#c1ff72' : '#333',
                              border: f.active ? '1px solid #a0d060' : '1px solid #555',
                              opacity: toggling === f.id ? 0.5 : 1,
                              transition: 'all 0.15s',
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              );
            })
          )}
        </div>

        {/* Stats Footer */}
        <div style={{ padding: '8px 16px', borderTop: '1px solid #1a1a2e', fontSize: 11, color: '#555' }}>
          {files.length} templates | {activeCount} active | {Object.keys(grouped).length} categories
        </div>
      </aside>

      {/* ── Main Content: Editor ──────────────────────────── */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Toolbar */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px',
          borderBottom: '1px solid #1a1a2e', background: '#0d0d14',
        }}>
          {selectedFile ? (
            <>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#e0e0e0' }}>
                {selectedFile.category}/{selectedFile.subcategory}/{selectedFile.name}
                {dirty && <span style={{ color: '#ff6b6b', marginLeft: 4 }}>*</span>}
              </span>
              <span style={{ flex: 1 }} />

              {/* Font controls for HTML files */}
              {(selectedFile.type === 'html') && (
                <select
                  onChange={e => document.execCommand('fontName', false, e.target.value)}
                  style={toolbarSelectStyle}
                  defaultValue=""
                >
                  <option value="" disabled>Font</option>
                  <option value="Inter">Inter</option>
                  <option value="Arial">Arial</option>
                  <option value="Georgia">Georgia</option>
                  <option value="Courier New">Courier New</option>
                  <option value="Times New Roman">Times New Roman</option>
                  <option value="Verdana">Verdana</option>
                  <option value="Helvetica">Helvetica</option>
                </select>
              )}
              {(selectedFile.type === 'html') && (
                <select
                  onChange={e => document.execCommand('fontSize', false, e.target.value)}
                  style={toolbarSelectStyle}
                  defaultValue=""
                >
                  <option value="" disabled>Size</option>
                  <option value="1">Small</option>
                  <option value="3">Normal</option>
                  <option value="5">Large</option>
                  <option value="7">X-Large</option>
                </select>
              )}
              {(selectedFile.type === 'html') && (
                <>
                  <ToolbarBtn label="B" cmd="bold" />
                  <ToolbarBtn label="I" cmd="italic" />
                  <ToolbarBtn label="U" cmd="underline" />
                  <ToolbarBtn label="🎨" cmd="foreColor" value="#c1ff72" title="Brand green" />
                </>
              )}

              {/* Active/Inactive toggle */}
              <button
                onClick={() => toggleActive(selectedFile)}
                disabled={toggling === selectedFile.id}
                style={{
                  ...toolbarBtnStyle,
                  background: selectedFile.active ? '#1a3a1a' : '#2a1a1a',
                  color: selectedFile.active ? '#c1ff72' : '#ff6b6b',
                  border: selectedFile.active ? '1px solid #2a5a2a' : '1px solid #5a2a2a',
                }}
              >
                {selectedFile.active ? '● Active' : '○ Inactive'}
              </button>

              <button onClick={() => setPreviewMode(!previewMode)} style={toolbarBtnStyle}>
                {previewMode ? 'Edit' : 'Preview'}
              </button>
              <button onClick={exportPDF} style={toolbarBtnStyle}>
                PDF
              </button>
              {brandKits.length > 1 && (
                <select
                  value={selectedBrandKit}
                  onChange={(e) => setSelectedBrandKit(e.target.value)}
                  style={{
                    background: '#1a1a2e',
                    color: '#d4d4d4',
                    border: '1px solid #2a2a3e',
                    borderRadius: '6px',
                    padding: '6px 8px',
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                  title="Select brand kit to apply"
                >
                  {brandKits.map((kit) => (
                    <option key={kit.name} value={kit.name}>
                      {kit.brand}
                    </option>
                  ))}
                </select>
              )}
              <button
                onClick={brandFile}
                disabled={branding}
                style={{
                  ...toolbarBtnStyle,
                  background: branding ? '#2a4a1a' : '#1a3a1a',
                  color: brandKits.find(k => k.name === selectedBrandKit)?.accent || '#c1ff72',
                  border: '1px solid #2a5a2a',
                  fontWeight: 600,
                }}
                title={`Apply ${brandKits.find(k => k.name === selectedBrandKit)?.brand || 'OpulentBots'} branding to this template`}
              >
                {branding ? 'Branding...' : '🎨 Brand It'}
              </button>
              <button
                onClick={saveFile}
                disabled={saving || !dirty}
                style={{
                  ...toolbarBtnStyle,
                  background: dirty ? '#c1ff72' : '#2a2a3e',
                  color: dirty ? '#000' : '#666',
                  fontWeight: dirty ? 700 : 400,
                }}
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </>
          ) : (
            <span style={{ color: '#555', fontSize: 13 }}>Select a template to edit</span>
          )}
        </div>

        {/* Editor / Preview Area */}
        <div style={{ flex: 1, overflow: 'auto' }}>
          {!selectedFile ? (
            <WelcomeScreen fileCount={files.length} categoryCount={Object.keys(grouped).length} activeCount={activeCount} />
          ) : previewMode ? (
            <PreviewPane content={fileContent} type={selectedFile.type} />
          ) : (
            <TemplateEditor
              content={fileContent}
              type={selectedFile.type}
              onChange={(val) => { setFileContent(val); setDirty(true); }}
            />
          )}
        </div>

        {/* Toast */}
        {toast && (
          <div style={{
            position: 'fixed', bottom: 20, right: 20, padding: '10px 20px',
            borderRadius: 8, fontSize: 13, fontWeight: 600, zIndex: 9999,
            background: toast.type === 'success' ? '#c1ff72' : '#ff6b6b',
            color: '#000',
          }}>
            {toast.msg}
          </div>
        )}
      </main>
    </div>
  );
}

// ── Sub-Components ──────────────────────────────────────────────────

function WelcomeScreen({ fileCount, categoryCount, activeCount }: { fileCount: number; categoryCount: number; activeCount: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', gap: 16 }}>
      <div style={{ fontSize: 48 }}>📋</div>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: '#c1ff72', margin: 0 }}>Zeus Template Workspace</h2>
      <p style={{ color: '#888', fontSize: 14, margin: 0, maxWidth: 400, textAlign: 'center' }}>
        View, edit, and activate outreach templates. Active templates are used by Zeus in campaigns.
        Changes save to both database and filesystem for immediate use.
      </p>
      <div style={{ display: 'flex', gap: 24, marginTop: 8 }}>
        <Stat label="Templates" value={fileCount} />
        <Stat label="Active" value={activeCount} color="#c1ff72" />
        <Stat label="Categories" value={categoryCount} />
      </div>
      <div style={{ marginTop: 16, display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
        {Object.entries(CATEGORY_META).map(([key, { icon, label }]) => (
          <span key={key} style={{ padding: '4px 10px', borderRadius: 12, background: '#1a1a2e', fontSize: 12, color: '#aaa' }}>
            {icon} {label}
          </span>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 28, fontWeight: 700, color: color || '#c1ff72' }}>{value}</div>
      <div style={{ fontSize: 11, color: '#666', textTransform: 'uppercase', letterSpacing: 1 }}>{label}</div>
    </div>
  );
}

function PreviewPane({ content, type }: { content: string; type: string }) {
  if (type === 'html') {
    return (
      <div style={{ height: '100%', background: '#fff' }}>
        <iframe
          srcDoc={content}
          style={{ width: '100%', height: '100%', border: 'none' }}
          sandbox="allow-same-origin"
          title="Template Preview"
        />
      </div>
    );
  }
  if (type === 'png' || type === 'pdf') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: '#111' }}>
        <div style={{ color: '#888', fontSize: 14 }}>Binary file — preview not available in editor. Use Export PDF.</div>
      </div>
    );
  }
  return (
    <pre style={{ padding: 24, margin: 0, fontSize: 13, lineHeight: 1.6, color: '#ddd', whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
      {content}
    </pre>
  );
}

function ToolbarBtn({ label, cmd, value, title }: { label: string; cmd: string; value?: string; title?: string }) {
  return (
    <button
      onClick={() => document.execCommand(cmd, false, value)}
      style={{ ...toolbarBtnStyle, minWidth: 32, fontWeight: cmd === 'bold' ? 700 : cmd === 'italic' ? 400 : 400, fontStyle: cmd === 'italic' ? 'italic' : 'normal', textDecoration: cmd === 'underline' ? 'underline' : 'none' }}
      title={title || cmd}
    >
      {label}
    </button>
  );
}

function typeIcon(type: string): string {
  switch (type) {
    case 'html': return '🌐';
    case 'md': return '📝';
    case 'json': return '📋';
    case 'js': return '⚡';
    case 'pdf': return '📄';
    case 'png': return '🖼️';
    case 'css': return '🎨';
    default: return '📄';
  }
}

// ── Styles ──────────────────────────────────────────────────────────

const toolbarBtnStyle: React.CSSProperties = {
  padding: '6px 12px', borderRadius: 6, border: '1px solid #2a2a3e',
  background: '#1a1a2e', color: '#ccc', fontSize: 12, cursor: 'pointer',
  whiteSpace: 'nowrap',
};

const toolbarSelectStyle: React.CSSProperties = {
  padding: '5px 8px', borderRadius: 6, border: '1px solid #2a2a3e',
  background: '#1a1a2e', color: '#ccc', fontSize: 12,
};
