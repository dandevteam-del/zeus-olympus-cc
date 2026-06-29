import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Brand API — Apply OpulentBots branding to template content
 *
 * POST { content, format, brandKit? }
 * Returns { content: branded HTML, branded: true, format }
 *
 * Supported formats:
 * - email: Wraps in email design system (inline CSS, table layout, card, signature, footer)
 * - digital-product / report / proposal / ebook / playbook: Injects CSS framework + Google Fonts + cover page
 * - call-script / sms: Light branding (header + formatting)
 */

// ── Brand Kit Types ──────────────────────────────────────────────────

interface BrandProfile {
  colors: Record<string, string>;
  fonts: Record<string, string | number[]>;
  typography?: Record<string, Record<string, string | number>>;
  layout?: Record<string, string | number>;
  googleFontsUrl?: string;
  cssFile?: string;
}

interface BrandKit {
  brand: string;
  company: string;
  logo: { html: string; text: string; icon: string };
  profiles: { 'digital-product': BrandProfile; email: BrandProfile };
  signature: { name: string; title: string; company: string; tagline: string; closingLine: string };
  footer: { companyLine: string; disclaimerLine: string; unsubscribeText: string; preferencesText: string; privacyText: string };
}

// ── Default OpulentBots Brand Kit ────────────────────────────────────

const OPULENTBOTS_KIT: BrandKit = {
  brand: 'OpulentBots',
  company: 'Opulent Bots LLC',
  logo: {
    html: '<img class="ob-logo-img" src="https://opulentbots.com/opulentbots-logo.png" alt="OpulentBots" style="height:32px;width:auto;display:block;border:0;">',
    text: 'OPULENT BOTS',
    icon: 'OB',
  },
  profiles: {
    'digital-product': {
      colors: {
        accent: '#BFFF00', accentSoft: '#D4FF4D', accentDark: '#8FBF00',
        bgDark: '#0D0D0D', bgComponent: '#1A1A1A', bgLight: '#FFFFFF',
        textLight: '#FFFFFF', textDark: '#1A1A1A', textBody: '#333333', textMuted: '#888888',
        danger: '#FF4444', warning: '#FF8C00', success: '#22C55E', info: '#3B82F6',
      },
      fonts: { heading: 'Oswald', body: 'Montserrat', accent: 'Playfair Display' },
      googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Montserrat:wght@300;400;500;600;700&family=Playfair+Display:wght@700;900&display=swap',
      cssFile: 'opulentbots-brand.css',
    },
    email: {
      colors: {
        accent: '#c1ff72', accentDark: '#a8e063', bgBody: '#0a0a0a', bgCard: '#111111',
        bgCallout: '#0f0f0f', textPrimary: '#f0f0f0', textBody: '#d4d4d4',
        textMuted: '#888888', textFooter: '#555555', borderSubtle: 'rgba(255,255,255,0.08)',
        danger: '#ff6b6b', warning: '#ffcc00',
      },
      fonts: { stack: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" },
    },
  },
  signature: {
    name: 'Daniel Armstrong',
    title: 'Founder, OpulentBots',
    company: 'OpulentBots Inc.',
    tagline: 'Intelligent Automation for Modern Business',
    closingLine: 'Talk soon,',
  },
  footer: {
    companyLine: 'OpulentBots Inc. &middot; Intelligent Automation for Modern Business',
    disclaimerLine: 'You received this because you expressed interest in AI automation.',
    unsubscribeText: 'Unsubscribe',
    preferencesText: 'Preferences',
    privacyText: 'Privacy',
  },
};

// ── Brand Kit Loader ─────────────────────────────────────────────────

const BRAND_KITS_DIR = process.env.BRAND_KITS_DIR || path.join(process.env.HOME || '/root', 'clawd', 'caller-outreach-templates', 'brand-kits');

function loadBrandKit(kitName?: string): BrandKit {
  if (!kitName || kitName === 'opulentbots' || kitName === 'OpulentBots') {
    // Try loading from JSON file first, fallback to hardcoded
    try {
      const kitPath = path.join(BRAND_KITS_DIR, 'opulentbots.json');
      if (fs.existsSync(kitPath)) {
        const raw = JSON.parse(fs.readFileSync(kitPath, 'utf-8'));
        return jsonToBrandKit(raw);
      }
    } catch { /* fallback to hardcoded */ }
    return OPULENTBOTS_KIT;
  }

  // Load custom brand kit by name
  const safeName = kitName.replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase();
  const kitPath = path.join(BRAND_KITS_DIR, `${safeName}.json`);

  if (!fs.existsSync(kitPath)) {
    throw new Error(`Brand kit "${kitName}" not found. Available kits: ${listBrandKits().join(', ')}`);
  }

  const raw = JSON.parse(fs.readFileSync(kitPath, 'utf-8'));
  return jsonToBrandKit(raw);
}

function jsonToBrandKit(raw: any): BrandKit {
  return {
    brand: raw.brand || 'Brand',
    company: raw.company || 'Company',
    logo: raw.logo || { html: '', text: raw.brand || 'Brand', icon: (raw.brand || 'B').substring(0, 2).toUpperCase() },
    profiles: {
      'digital-product': raw.profiles?.['digital-product'] || OPULENTBOTS_KIT.profiles['digital-product'],
      email: raw.profiles?.email || OPULENTBOTS_KIT.profiles.email,
    },
    signature: raw.signature || OPULENTBOTS_KIT.signature,
    footer: raw.footer || OPULENTBOTS_KIT.footer,
  };
}

function listBrandKits(): string[] {
  try {
    return fs.readdirSync(BRAND_KITS_DIR)
      .filter(f => f.endsWith('.json') && !f.startsWith('_'))
      .map(f => f.replace('.json', ''));
  } catch { return ['opulentbots']; }
}

// ── API Routes ───────────────────────────────────────────────────────

// GET — List available brand kits
export async function GET() {
  const kits = listBrandKits();
  const details = kits.map(name => {
    try {
      const raw = JSON.parse(fs.readFileSync(path.join(BRAND_KITS_DIR, `${name}.json`), 'utf-8'));
      return { name, brand: raw.brand, company: raw.company, accent: raw.profiles?.email?.colors?.accent || raw.profiles?.['digital-product']?.colors?.accent };
    } catch { return { name, brand: name, company: '', accent: '' }; }
  });
  return NextResponse.json({ kits: details, templateKit: '_template' });
}

// POST — Apply branding
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { content, format, brandKit: kitName } = body;

    if (!content || !format) {
      return NextResponse.json({ error: 'content and format required' }, { status: 400 });
    }

    // Load brand kit — supports custom kits by name
    const kit = loadBrandKit(kitName);

    let branded: string;

    switch (format) {
      case 'email':
        branded = brandEmail(content, kit);
        break;
      case 'digital-product':
      case 'ebook':
      case 'playbook':
      case 'report':
      case 'proposal':
      case 'masterclass':
      case 'security-audit':
      case 'lead-magnet':
        branded = brandDigitalProduct(content, kit, format);
        break;
      case 'call-script':
      case 'sms':
        branded = brandCallScript(content, kit);
        break;
      default:
        branded = brandDigitalProduct(content, kit, format);
    }

    return NextResponse.json({
      content: branded,
      branded: true,
      format,
      brandKit: kit.brand,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// ── Branding Engines ─────────────────────────────────────────────────

function brandEmail(content: string, kit: BrandKit): string {
  const c = kit.profiles.email.colors;
  const sig = kit.signature;
  const foot = kit.footer;
  const fontStack = kit.profiles.email.fonts.stack;

  // If already has full email structure (doctype + tables), apply token fixes inline
  if (content.includes('<table') && content.includes('role="presentation"')) {
    return applyEmailTokens(content, kit);
  }

  // Otherwise wrap plain content in full email design system
  const bodyContent = extractBodyContent(content);

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <title>${kit.brand} Email</title>
  <!--[if mso]>
  <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
  <![endif]-->
  <style>
    body { margin: 0; padding: 0; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; max-width: 100% !important; }
      .mobile-padding { padding-left: 20px !important; padding-right: 20px !important; }
      .mobile-btn { padding: 16px 20px !important; display: block !important; text-align: center !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: ${c.bgBody}; font-family: ${fontStack};">

  <div style="display: none; max-height: 0px; overflow: hidden;">
    ${kit.signature.tagline || kit.brand}
    &zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
  </div>

  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: ${c.bgBody};">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" class="email-container" style="max-width: 600px; width: 100%;">

          <!-- Brand Mark -->
          <tr>
            <td align="center" style="padding: 0 0 32px 0;">
              <span style="font-size: 24px; font-weight: 800; color: ${c.accent}; letter-spacing: -0.3px; text-decoration: none;">${kit.brand}</span>
            </td>
          </tr>

          <!-- Main Card -->
          <tr>
            <td style="background-color: ${c.bgCard}; border-radius: 16px; border: 1px solid ${c.borderSubtle}; overflow: hidden;">

              <!-- Accent Bar -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="height: 3px; background: linear-gradient(90deg, ${c.accent}, ${c.accentDark}); font-size: 0; line-height: 0;">&nbsp;</td>
                </tr>
              </table>

              <!-- Content Area -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td style="padding: 44px 44px 32px 44px;" class="mobile-padding">

                    ${bodyContent}

                    <!-- Divider -->
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin: 8px 0 24px 0;">
                      <tr>
                        <td style="height: 1px; background-color: rgba(255,255,255,0.06); font-size: 0; line-height: 0;">&nbsp;</td>
                      </tr>
                    </table>

                    <!-- Signature -->
                    <p style="margin: 0 0 4px 0; font-size: 16px; font-weight: 400; line-height: 1.5; color: ${c.textBody};">
                      ${sig.closingLine}
                    </p>
                    <p style="margin: 0 0 2px 0; font-size: 16px; font-weight: 600; line-height: 1.5; color: ${c.accent};">
                      ${sig.name}
                    </p>
                    <p style="margin: 0; font-size: 13px; font-weight: 400; line-height: 1.5; color: ${c.textMuted};">
                      ${sig.title}
                    </p>

                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 32px 44px 16px 44px;" class="mobile-padding">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td align="center">
                    <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 400; line-height: 1.5; color: ${c.textFooter};">
                      ${foot.companyLine}
                    </p>
                    <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 400; line-height: 1.5; color: ${c.textFooter};">
                      ${foot.disclaimerLine}
                    </p>
                    <p style="margin: 0; font-size: 12px; font-weight: 400; line-height: 1.5; color: ${c.textFooter};">
                      <a href="{{unsubscribe_link}}" style="color: #777777; text-decoration: underline;">${foot.unsubscribeText}</a>
                      <span style="color: #333333;"> &nbsp;&middot;&nbsp; </span>
                      <a href="{{preferences_link}}" style="color: #777777; text-decoration: underline;">${foot.preferencesText}</a>
                      <span style="color: #333333;"> &nbsp;&middot;&nbsp; </span>
                      <a href="{{privacy_link}}" style="color: #777777; text-decoration: underline;">${foot.privacyText}</a>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>

</body>
</html>`;
}

function brandDigitalProduct(content: string, kit: BrandKit, format: string): string {
  const dp = kit.profiles['digital-product'];
  const c = dp.colors;

  // If already has the brand CSS framework, just ensure tokens are correct
  if (content.includes('ob-logo') && content.includes('opulentbots-brand.css')) {
    return content;
  }

  // Check if it's a full HTML document
  const isFullHtml = content.trim().toLowerCase().startsWith('<!doctype') || content.trim().toLowerCase().startsWith('<html');

  if (isFullHtml) {
    return injectBrandIntoHtml(content, kit, format);
  }

  // Wrap plain/partial content into a full branded document
  const bodyContent = extractBodyContent(content);
  const title = extractTitle(content) || `${kit.brand} Document`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link href="${dp.googleFontsUrl}" rel="stylesheet">
  <style>
${getEmbeddedBrandCSS(c)}
  </style>
</head>
<body>

  <!-- Cover Page -->
  <div class="page page-dark">
    <div class="accent-circle accent-circle-1"></div>
    <div class="accent-circle accent-circle-2"></div>
    <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; z-index: 1;">
      <img class="ob-logo-img" src="https://opulentbots.com/opulentbots-logo.png" alt="OpulentBots" style="height:32px;width:auto;display:block;border:0;">
      <h1 class="cover-title" style="margin-top: 40px;">${title}</h1>
      <p class="cover-subtitle">${kit.signature.tagline}</p>
      <p class="cover-author">By ${kit.signature.name}</p>
    </div>
    <div class="page-footer" style="color: rgba(255,255,255,0.4); font-size: 9px;">opulentbots.com</div>
  </div>

  <!-- Content Pages -->
  <div class="page page-light">
    <div style="flex: 1;">
      ${bodyContent}
    </div>
    <div class="page-footer" style="display: flex; justify-content: space-between; font-size: 9px; color: #888;">
      <span>opulentbots.com</span>
      <span>2</span>
    </div>
  </div>

  <!-- CTA Page -->
  <div class="page page-dark">
    <div class="accent-circle accent-circle-1"></div>
    <div class="accent-swoosh"></div>
    <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; z-index: 1;">
      <p class="cta-label" style="font-family: Oswald, sans-serif; font-size: 12px; font-weight: 600; color: ${c.accent}; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 16px;">Ready to Get Started?</p>
      <h2 class="cta-heading" style="font-family: Oswald, sans-serif; font-size: 42px; font-weight: 700; color: #fff; text-transform: uppercase; margin-bottom: 24px;">Let's Transform<br>Your Business</h2>
      <a href="https://opulentbots.com" class="cta-btn" style="display: inline-block; padding: 16px 48px; background: ${c.accent}; color: ${c.bgDark}; font-family: Oswald, sans-serif; font-size: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; border-radius: 4px; text-decoration: none;">Book a Strategy Call</a>
    </div>
    <div class="page-footer" style="color: rgba(255,255,255,0.4); font-size: 9px;">opulentbots.com</div>
  </div>

</body>
</html>`;
}

function brandCallScript(content: string, kit: BrandKit): string {
  const c = kit.profiles['digital-product'].colors;

  // Light branding — add OpulentBots header
  const header = `<!--
  ═══════════════════════════════════════════════════════
  ${kit.brand} — ${kit.signature.tagline}
  ${kit.company} | opulentbots.com
  ═══════════════════════════════════════════════════════
-->
`;

  if (content.includes(kit.brand)) {
    return content; // Already branded
  }

  // For JSON files, add branding metadata
  try {
    const parsed = JSON.parse(content);
    parsed._branding = {
      company: kit.brand,
      website: 'opulentbots.com',
      tagline: kit.signature.tagline,
      brandedAt: new Date().toISOString(),
    };
    return JSON.stringify(parsed, null, 2);
  } catch {
    // Not JSON — add header comment
    return header + content;
  }
}

// ── Helpers ──────────────────────────────────────────────────────────

function extractBodyContent(html: string): string {
  // Extract content between <body> tags if present
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (bodyMatch) return bodyMatch[1].trim();

  // Strip <html>, <head>, <style>, <script> if present
  let cleaned = html
    .replace(/<html[^>]*>/gi, '')
    .replace(/<\/html>/gi, '')
    .replace(/<head>[\s\S]*?<\/head>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .trim();

  return cleaned || html;
}

function extractTitle(content: string): string {
  const titleMatch = content.match(/<title>(.*?)<\/title>/i);
  if (titleMatch) return titleMatch[1];

  const h1Match = content.match(/<h1[^>]*>(.*?)<\/h1>/i);
  if (h1Match) return h1Match[1].replace(/<[^>]+>/g, '');

  return '';
}

function applyEmailTokens(content: string, kit: BrandKit): string {
  const c = kit.profiles.email.colors;
  let branded = content;

  // Ensure correct accent color
  branded = branded.replace(/#c1ff72/gi, c.accent);
  branded = branded.replace(/#a8e063/gi, c.accentDark);

  // Ensure correct background colors
  branded = branded.replace(/background-color:\s*#0a0a0a/gi, `background-color: ${c.bgBody}`);
  branded = branded.replace(/background-color:\s*#111111/gi, `background-color: ${c.bgCard}`);

  // Ensure correct text colors
  branded = branded.replace(/color:\s*#d4d4d4/gi, `color: ${c.textBody}`);
  branded = branded.replace(/color:\s*#f0f0f0/gi, `color: ${c.textPrimary}`);

  // Enforce design system: callout card border-radius 12px, card 16px
  // Inject mobile-btn class into style block if missing
  if (!branded.includes('.mobile-btn')) {
    branded = branded.replace(
      /<\/style>/i,
      `  .mobile-btn { padding: 16px 20px !important; display: block !important; text-align: center !important; }\n  </style>`
    );
  }

  return branded;
}

function injectBrandIntoHtml(html: string, kit: BrandKit, format: string): string {
  const dp = kit.profiles['digital-product'];
  const c = dp.colors;

  let branded = html;

  // Inject Google Fonts if not present
  if (!branded.includes('fonts.googleapis.com') && dp.googleFontsUrl) {
    branded = branded.replace(
      '</head>',
      `  <link href="${dp.googleFontsUrl}" rel="stylesheet">\n</head>`
    );
  }

  // Inject brand CSS variables if not present
  if (!branded.includes('--ob-lime')) {
    const cssVars = `
  <style>
    :root {
      --ob-lime: ${c.accent};
      --ob-lime-soft: ${c.accentSoft};
      --ob-lime-dark: ${c.accentDark};
      --ob-black: ${c.bgDark};
      --ob-dark: ${c.bgComponent};
      --ob-white: ${c.bgLight};
      --ob-text-dark: ${c.textDark};
      --ob-text-body: ${c.textBody};
      --ob-text-muted: ${c.textMuted};
    }
    body { font-family: '${dp.fonts.body}', sans-serif; }
    h1, h2, h3, h4, h5, h6 { font-family: '${dp.fonts.heading}', sans-serif; text-transform: uppercase; }
  </style>`;
    branded = branded.replace('</head>', `${cssVars}\n</head>`);
  }

  return branded;
}

function getEmbeddedBrandCSS(c: Record<string, string>): string {
  return `
    :root {
      --ob-lime: ${c.accent}; --ob-lime-soft: ${c.accentSoft}; --ob-lime-dark: ${c.accentDark};
      --ob-black: ${c.bgDark}; --ob-dark: ${c.bgComponent}; --ob-white: ${c.bgLight};
      --ob-text-dark: ${c.textDark}; --ob-text-body: ${c.textBody}; --ob-text-muted: ${c.textMuted};
      --ob-red: ${c.danger}; --ob-orange: ${c.warning}; --ob-green: ${c.success}; --ob-blue: ${c.info};
    }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    @page { size: letter; margin: 0; }
    body { font-family: 'Montserrat', sans-serif; color: ${c.textDark}; background: ${c.bgLight}; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .page { width: 8.5in; height: 11in; position: relative; overflow: hidden; page-break-after: always; page-break-inside: avoid; }
    .page:last-child { page-break-after: auto; }
    .page-dark { background: ${c.bgDark}; color: #fff; padding: 35px 50px; display: flex; flex-direction: column; }
    .page-light { background: ${c.bgLight}; color: ${c.textDark}; padding: 44px 50px; display: flex; flex-direction: column; }
    .ob-logo { font-family: 'Oswald', sans-serif; font-size: 14px; font-weight: 700; color: #fff; text-transform: uppercase; letter-spacing: 2px; display: flex; align-items: center; gap: 8px; }
    .ob-logo-icon { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; background: ${c.accent}; color: ${c.bgDark}; border-radius: 50%; font-size: 12px; font-weight: 800; }
    .cover-title { font-family: 'Oswald', sans-serif; font-size: 72px; font-weight: 700; text-transform: uppercase; line-height: 1.1; color: #fff; }
    .cover-subtitle { font-family: 'Montserrat', sans-serif; font-size: 16px; font-weight: 400; color: rgba(255,255,255,0.7); margin-top: 16px; }
    .cover-author { font-family: 'Montserrat', sans-serif; font-size: 11px; font-weight: 500; color: ${c.accent}; text-transform: uppercase; letter-spacing: 2px; margin-top: 24px; }
    .page-footer { position: absolute; bottom: 25px; left: 50px; right: 50px; }
    .accent-circle { position: absolute; border-radius: 50%; border: 1px solid rgba(191,255,0,0.15); }
    .accent-circle-1 { width: 400px; height: 400px; top: -100px; right: -100px; }
    .accent-circle-2 { width: 250px; height: 250px; bottom: -50px; left: -50px; }
    .accent-swoosh { position: absolute; bottom: 0; left: 0; right: 0; height: 120px; background: linear-gradient(180deg, transparent, rgba(191,255,0,0.03)); }
    h1, h2, h3 { font-family: 'Oswald', sans-serif; text-transform: uppercase; }
    h1 { font-size: 30px; font-weight: 700; margin-bottom: 16px; }
    h2 { font-size: 20px; font-weight: 600; margin-bottom: 12px; color: ${c.accent}; }
    h3 { font-size: 15px; font-weight: 600; margin-bottom: 8px; }
    p { font-family: 'Montserrat', sans-serif; font-size: 11px; line-height: 1.65; margin-bottom: 12px; }
    .cta-btn { display: inline-block; padding: 16px 48px; background: ${c.accent}; color: ${c.bgDark}; font-family: 'Oswald', sans-serif; font-size: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; border-radius: 4px; text-decoration: none; }
  `;
}
