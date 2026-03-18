/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  experimental: { serverActions: { bodySizeLimit: '60mb' } },
  
  // Proxy ALL API calls to the live Zeus VPS engine
  // This makes every page talk to real data instead of empty local DB
  async rewrites() {
    const ZEUS_VPS = process.env.ZEUS_API_URL || 'https://178-156-254-59.sslip.io';
    return [
      // Zeus engine APIs — CRM, playbooks, skills, health, etc.
      { source: '/api/zeus/:path*', destination: `${ZEUS_VPS}/api/:path*` },
      { source: '/api/auto-debugger/:path*', destination: `${ZEUS_VPS}/api/auto-debugger/:path*` },
      { source: '/api/playbooks', destination: `${ZEUS_VPS}/api/playbooks` },
      { source: '/api/10k/:path*', destination: `${ZEUS_VPS}/api/10k/:path*` },
      { source: '/api/15k/:path*', destination: `${ZEUS_VPS}/api/15k/:path*` },
      { source: '/api/20k/:path*', destination: `${ZEUS_VPS}/api/20k/:path*` },
      { source: '/api/30k/:path*', destination: `${ZEUS_VPS}/api/30k/:path*` },
      { source: '/api/50k/:path*', destination: `${ZEUS_VPS}/api/50k/:path*` },
      { source: '/api/olympus/:path*', destination: `${ZEUS_VPS}/api/olympus/:path*` },
      { source: '/api/seo/:path*', destination: `${ZEUS_VPS}/api/seo/:path*` },
      { source: '/api/video-forge/:path*', destination: `${ZEUS_VPS}/api/video-forge/:path*` },
      { source: '/api/outreach/:path*', destination: `${ZEUS_VPS}/api/outreach/:path*` },
      { source: '/api/marketing/:path*', destination: `${ZEUS_VPS}/api/marketing/:path*` },
      { source: '/api/billing/:path*', destination: `${ZEUS_VPS}/api/billing/:path*` },
      { source: '/api/social-listen/:path*', destination: `${ZEUS_VPS}/api/social-listen/:path*` },
      { source: '/api/revenue/:path*', destination: `${ZEUS_VPS}/api/revenue/:path*` },
      { source: '/api/pipeline/:path*', destination: `${ZEUS_VPS}/api/pipeline/:path*` },
      { source: '/api/automations/:path*', destination: `${ZEUS_VPS}/api/automations/:path*` },
      { source: '/api/gaps/:path*', destination: `${ZEUS_VPS}/api/gaps/:path*` },
      { source: '/api/ghl/:path*', destination: `${ZEUS_VPS}/api/ghl/:path*` },
      // Message/chat endpoint
      { source: '/api/message', destination: `${ZEUS_VPS}/message` },
      // Health
      { source: '/api/engine-health', destination: `${ZEUS_VPS}/health` },
    ];
  },
};
export default nextConfig;
