'use client';

/**
 * Code Graph Visualization
 *
 * Interactive 3D visualization of the Clawd codebase
 * Shows modules, dependencies, and architecture
 */

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import ForceGraph3D to avoid SSR issues
const ForceGraph3D = dynamic(() => import('react-force-graph-3d'), {
  ssr: false,
});

interface GraphNode {
  id: string;
  name: string;
  type: 'service' | 'module' | 'skill' | 'config' | 'api';
  group: string;
  size: number;
  color: string;
}

interface GraphLink {
  source: string;
  target: string;
  type: 'imports' | 'calls' | 'configures';
}

export default function CodeGraphPage() {
  const [graphData, setGraphData] = useState<{ nodes: GraphNode[]; links: GraphLink[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    fetch('/api/code-graph')
      .then((res) => res.json())
      .then((data) => {
        setGraphData(data.graph);
        setStats(data.stats);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load code graph:', err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-cyan-500 mx-auto mb-4"></div>
          <p className="text-cyan-500 font-mono">Loading code graph...</p>
        </div>
      </div>
    );
  }

  if (!graphData) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center text-red-500">
          <p>Failed to load code graph</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden">
      {/* Header */}
      <div className="absolute top-5 left-5 z-50">
        <h1 className="text-cyan-500 font-mono text-sm font-semibold tracking-wider uppercase">
          Clawd Code Graph
        </h1>
        <p className="text-gray-500 text-xs mt-1">3D Infrastructure Visualization</p>
      </div>

      {/* Legend */}
      <div className="absolute top-5 right-5 z-50 bg-black/80 backdrop-blur-md border border-cyan-500/30 rounded-lg p-4 text-xs font-mono">
        <div className="text-cyan-500 font-semibold mb-3 uppercase tracking-wide">Legend</div>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]"></div>
            <span className="text-gray-300">Services</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.5)]"></div>
            <span className="text-gray-300">Modules</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
            <span className="text-gray-300">Skills</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.5)]"></div>
            <span className="text-gray-300">Config</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]"></div>
            <span className="text-gray-300">APIs</span>
          </div>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="absolute bottom-5 left-5 z-50 bg-black/80 backdrop-blur-md border border-cyan-500/30 rounded-lg p-4 text-xs font-mono min-w-[250px]">
          <div className="text-cyan-500 font-semibold mb-3 uppercase tracking-wide">Statistics</div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-500">Total Nodes:</span>
              <span className="text-white font-semibold">{stats.totalNodes}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Total Links:</span>
              <span className="text-white font-semibold">{stats.totalLinks}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Services:</span>
              <span className="text-cyan-400 font-semibold">{stats.serviceCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Modules:</span>
              <span className="text-purple-400 font-semibold">{stats.moduleCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Skills:</span>
              <span className="text-green-400 font-semibold">{stats.skillCount}</span>
            </div>
          </div>
        </div>
      )}

      {/* 3D Graph */}
      <ForceGraph3D
        graphData={graphData}
        nodeLabel="name"
        nodeAutoColorBy="group"
        nodeRelSize={6}
        linkColor={() => 'rgba(100, 200, 255, 0.3)'}
        linkWidth={1}
        linkOpacity={0.4}
        nodeColor={(node: any) => node.color}
        backgroundColor="rgba(0, 0, 0, 1)"
        showNavInfo={false}
        onNodeClick={(node: any) => {
          console.log('Node clicked:', node);
        }}
      />
    </div>
  );
}
