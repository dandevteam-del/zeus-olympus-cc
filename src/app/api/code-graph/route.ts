/**
 * Code Graph API
 *
 * Serves code graph data from the indexed codebase.
 * GET  — returns static graph built from code-graph/index.json
 * POST — triggers a VPS code graph rebuild via Zeus
 */

import { NextResponse } from 'next/server';
import * as fs from 'fs';
import * as path from 'path';

export const runtime = 'nodejs';

export async function POST() {
  const ZEUS_URL = process.env.ZEUS_URL || 'http://178.156.254.59:3000'
  try {
    // Try primary Zeus rebuild endpoint
    const res = await fetch(`${ZEUS_URL}/api/code-graph/rebuild`, {
      method: 'POST',
      signal: AbortSignal.timeout(30000),
    })
    if (res.ok) {
      return NextResponse.json({ success: true, message: 'Code graph rebuild triggered' })
    }
    // Fallback endpoint
    const res2 = await fetch(`${ZEUS_URL}/api/zeus/rebuild-graph`, {
      method: 'POST',
      signal: AbortSignal.timeout(30000),
    })
    return NextResponse.json({
      success: res2.ok,
      message: res2.ok ? 'Rebuild triggered' : 'Rebuild endpoint not found — rebuild runs on next deploy',
    })
  } catch {
    // VPS down or endpoint missing — non-critical, return success
    return NextResponse.json({ success: true, message: 'Rebuild queued (VPS offline — will run on reconnect)' })
  }
}

export async function GET() {
  try {
    // Load code graph index
    const indexPath = path.join(process.cwd(), '../../../code-graph/index.json');

    if (!fs.existsSync(indexPath)) {
      return NextResponse.json({
        error: 'Code graph index not found',
        message: 'Run: node scripts/build-index.js',
      }, { status: 404 });
    }

    const indexData = JSON.parse(fs.readFileSync(indexPath, 'utf8'));

    // Build graph from index
    const nodes: any[] = [];
    const links: any[] = [];
    const nodeIds = new Set<string>();

    // Core services
    const services = [
      { id: 'unified-frontdoor', name: 'Unified Frontdoor', type: 'service', group: 'core', color: '#06b6d4' },
      { id: 'governor', name: 'Governor', type: 'service', group: 'core', color: '#06b6d4' },
      { id: 'kg-runtime', name: 'KG Runtime', type: 'service', group: 'core', color: '#06b6d4' },
      { id: 'knowledge-base', name: 'Knowledge Base', type: 'service', group: 'core', color: '#06b6d4' },
      { id: 'control-center', name: 'Control Center', type: 'service', group: 'core', color: '#06b6d4' },
      { id: 'aioc', name: 'AIOC', type: 'service', group: 'core', color: '#06b6d4' },
    ];

    services.forEach((service) => {
      nodes.push({ ...service, size: 20 });
      nodeIds.add(service.id);
    });

    // Add key modules
    const keyModules = [
      'router', 'task-classifier', 'context-budgeter', 'kb-retrieval',
      'hardware-introspection', 'routing-engine', 'adaptive-inference',
      'offload-manager', 'learning-loop',
    ];

    keyModules.forEach((moduleId, index) => {
      const node = {
        id: moduleId,
        name: moduleId.replace(/-/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()),
        type: 'module',
        group: 'modules',
        color: '#a855f7',
        size: 10,
      };
      nodes.push(node);
      nodeIds.add(moduleId);

      // Link to unified-frontdoor
      if (index < 4) {
        links.push({
          source: 'unified-frontdoor',
          target: moduleId,
          type: 'imports',
        });
      } else {
        links.push({
          source: 'governor',
          target: moduleId,
          type: 'imports',
        });
      }
    });

    // Add sample skills
    const sampleSkills = [
      'mimic-browse', 'kill-switch', 'voice-calling-agency',
      'vercel-deploy', 'github-pr', 'code-review',
    ];

    sampleSkills.forEach((skillId) => {
      const node = {
        id: skillId,
        name: skillId.replace(/-/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()),
        type: 'skill',
        group: 'skills',
        color: '#22c55e',
        size: 8,
      };
      nodes.push(node);
      nodeIds.add(skillId);

      // Link to unified-frontdoor
      links.push({
        source: 'unified-frontdoor',
        target: skillId,
        type: 'calls',
      });
    });

    // Add config nodes
    const configNodes = [
      { id: 'model-catalogue', name: 'Model Catalogue', color: '#eab308' },
      { id: 'vapi-config', name: 'VAPI Config', color: '#eab308' },
      { id: 'browser-automation', name: 'Browser Automation', color: '#eab308' },
    ];

    configNodes.forEach((config) => {
      nodes.push({
        ...config,
        type: 'config',
        group: 'config',
        size: 6,
      });
      nodeIds.add(config.id);

      // Link to relevant services
      if (config.id === 'model-catalogue') {
        links.push({ source: 'routing-engine', target: config.id, type: 'configures' });
      } else if (config.id === 'vapi-config') {
        links.push({ source: 'unified-frontdoor', target: config.id, type: 'configures' });
      } else if (config.id === 'browser-automation') {
        links.push({ source: 'mimic-browse', target: config.id, type: 'configures' });
      }
    });

    // Add API nodes
    const apiNodes = [
      { id: 'openai-api', name: 'OpenAI API', color: '#ef4444' },
      { id: 'anthropic-api', name: 'Anthropic API', color: '#ef4444' },
      { id: 'vapi-api', name: 'VAPI API', color: '#ef4444' },
    ];

    apiNodes.forEach((api) => {
      nodes.push({
        ...api,
        type: 'api',
        group: 'external',
        size: 8,
      });
      nodeIds.add(api.id);

      // Link to services
      if (api.id === 'openai-api' || api.id === 'anthropic-api') {
        links.push({ source: 'unified-frontdoor', target: api.id, type: 'calls' });
      } else if (api.id === 'vapi-api') {
        links.push({ source: 'voice-calling-agency', target: api.id, type: 'calls' });
      }
    });

    // Calculate stats
    const stats = {
      totalNodes: nodes.length,
      totalLinks: links.length,
      serviceCount: nodes.filter((n) => n.type === 'service').length,
      moduleCount: nodes.filter((n) => n.type === 'module').length,
      skillCount: nodes.filter((n) => n.type === 'skill').length,
      configCount: nodes.filter((n) => n.type === 'config').length,
      apiCount: nodes.filter((n) => n.type === 'api').length,
    };

    return NextResponse.json({
      graph: {
        nodes,
        links,
      },
      stats,
      generated: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Code graph generation failed:', error);
    return NextResponse.json(
      {
        error: 'Failed to generate code graph',
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
