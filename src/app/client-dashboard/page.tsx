'use client';

/**
 * CLIENT DASHBOARD
 *
 * Limited features based on customer plan.
 * Shows locked features to encourage upgrades.
 */

import { useState, useEffect } from 'react';
import {
  Zap, Lock, Users, BarChart, MessageSquare, Code,
  Cpu, TrendingUp, Shield, Globe, Sparkles
} from 'lucide-react';

interface CustomerPlan {
  plan: string;
  features: {
    channels: string[];
    skills_count: number;
    api_access: boolean;
    aioc_enabled: boolean;
    max_agents: number;
    max_requests_per_day: number;
    white_label: boolean;
  };
  usage: {
    requests_used: number;
    requests_limit: number;
    storage_used: number;
    storage_limit: number;
  };
}

const PLAN_FEATURES = {
  basic: {
    channels: ['web'],
    skills: 50,
    api: false,
    aioc: false,
    agents: 0,
  },
  pro: {
    channels: ['web', 'telegram', 'discord'],
    skills: 200,
    api: true,
    aioc: false,
    agents: 0,
  },
  developer: {
    channels: ['all'],
    skills: 1193,
    api: true,
    aioc: false,
    agents: 0,
  },
  enterprise: {
    channels: ['all', 'custom'],
    skills: 1193,
    api: true,
    aioc: true,
    agents: 1000,
  },
};

export default function ClientDashboard() {
  const [plan, setPlan] = useState<CustomerPlan | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPlan();
  }, []);

  const loadPlan = async () => {
    try {
      const response = await fetch('/api/customer/plan');
      const data = await response.json();
      setPlan(data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to load plan:', error);
      setLoading(false);
    }
  };

  const isFeatureEnabled = (feature: string): boolean => {
    if (!plan) return false;

    switch (feature) {
      case 'api':
        return plan.features.api_access;
      case 'aioc':
        return plan.features.aioc_enabled;
      case 'white_label':
        return plan.features.white_label;
      default:
        return false;
    }
  };

  const FeatureCard = ({
    icon: Icon,
    title,
    description,
    enabled,
    upgradeText
  }: {
    icon: any;
    title: string;
    description: string;
    enabled: boolean;
    upgradeText?: string;
  }) => (
    <div className={`relative bg-gray-800 rounded-lg p-6 ${enabled ? '' : 'opacity-60'}`}>
      {!enabled && (
        <div className="absolute top-4 right-4">
          <Lock className="w-6 h-6 text-yellow-500" />
        </div>
      )}

      <div className="flex items-center space-x-3 mb-3">
        <Icon className={`w-8 h-8 ${enabled ? 'text-green-500' : 'text-gray-500'}`} />
        <h3 className="text-xl font-bold">{title}</h3>
      </div>

      <p className="text-gray-400 text-sm mb-4">{description}</p>

      {!enabled && upgradeText && (
        <button className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2 rounded hover:from-blue-700 hover:to-purple-700 transition">
          {upgradeText}
        </button>
      )}

      {enabled && (
        <div className="flex items-center text-green-500 text-sm">
          <Sparkles className="w-4 h-4 mr-2" />
          Active
        </div>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  const currentPlan = plan?.plan || 'basic';
  const planFeatures = PLAN_FEATURES[currentPlan as keyof typeof PLAN_FEATURES];

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Zeus AI Dashboard</h1>
            <p className="text-sm text-blue-100">
              {currentPlan.toUpperCase()} Plan
            </p>
          </div>
          <button className="bg-white text-blue-600 px-6 py-2 rounded-lg font-bold hover:bg-gray-100 transition">
            Upgrade Plan
          </button>
        </div>
      </div>

      {/* Usage Stats */}
      <div className="grid grid-cols-3 gap-6 p-6">
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <div className="text-gray-400 text-sm">API Requests</div>
            <Zap className="w-5 h-5 text-yellow-500" />
          </div>
          <div className="text-3xl font-bold mb-1">
            {plan?.usage.requests_used.toLocaleString()}
          </div>
          <div className="text-sm text-gray-400">
            of {plan?.usage.requests_limit.toLocaleString()} / day
          </div>
          <div className="mt-3 bg-gray-700 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full"
              style={{
                width: `${Math.min(100, ((plan?.usage.requests_used || 0) / (plan?.usage.requests_limit || 1)) * 100)}%`
              }}
            />
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <div className="text-gray-400 text-sm">Storage Used</div>
            <BarChart className="w-5 h-5 text-blue-500" />
          </div>
          <div className="text-3xl font-bold mb-1">
            {plan?.usage.storage_used.toFixed(1)} GB
          </div>
          <div className="text-sm text-gray-400">
            of {plan?.usage.storage_limit} GB
          </div>
          <div className="mt-3 bg-gray-700 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full"
              style={{
                width: `${Math.min(100, ((plan?.usage.storage_used || 0) / (plan?.usage.storage_limit || 1)) * 100)}%`
              }}
            />
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <div className="text-gray-400 text-sm">Active Skills</div>
            <Code className="w-5 h-5 text-green-500" />
          </div>
          <div className="text-3xl font-bold mb-1">
            {plan?.features.skills_count || 0}
          </div>
          <div className="text-sm text-gray-400">
            skills available
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="p-6">
        <h2 className="text-2xl font-bold mb-6">Your Features</h2>

        <div className="grid grid-cols-3 gap-6">
          {/* Always show all features, lock if not enabled */}

          <FeatureCard
            icon={MessageSquare}
            title="Multi-Channel"
            description="Connect Telegram, Discord, Slack, WhatsApp, and more"
            enabled={planFeatures.channels.includes('all')}
            upgradeText="Upgrade to Pro for multi-channel"
          />

          <FeatureCard
            icon={Code}
            title="Full Skill Library"
            description="Access all 1,193 skills for maximum automation"
            enabled={planFeatures.skills === 1193}
            upgradeText="Upgrade to Developer for all skills"
          />

          <FeatureCard
            icon={Zap}
            title="Unlimited API"
            description="Unlimited API requests per day"
            enabled={planFeatures.api}
            upgradeText="Upgrade to Pro for API access"
          />

          <FeatureCard
            icon={Cpu}
            title="AIOC Platform"
            description="12 departments, 333 AI roles, spawn 1000+ agents"
            enabled={planFeatures.aioc}
            upgradeText="Upgrade to Enterprise for AIOC"
          />

          <FeatureCard
            icon={Users}
            title="Agent Spawning"
            description="Spawn hundreds of AI agents simultaneously"
            enabled={planFeatures.agents > 0}
            upgradeText="Upgrade to Enterprise for agents"
          />

          <FeatureCard
            icon={Shield}
            title="White-Label"
            description="Customize branding and domain"
            enabled={isFeatureEnabled('white_label')}
            upgradeText="Upgrade to Enterprise for white-label"
          />

          <FeatureCard
            icon={Globe}
            title="Custom Integrations"
            description="Build custom channel integrations"
            enabled={currentPlan === 'enterprise'}
            upgradeText="Upgrade to Enterprise for custom integrations"
          />

          <FeatureCard
            icon={TrendingUp}
            title="Priority Support"
            description="24/7 dedicated support team"
            enabled={currentPlan === 'enterprise'}
            upgradeText="Upgrade to Enterprise for priority support"
          />

          <FeatureCard
            icon={Shield}
            title="SLA Guarantee"
            description="99.9% uptime guarantee"
            enabled={currentPlan === 'enterprise'}
            upgradeText="Upgrade to Enterprise for SLA"
          />
        </div>
      </div>

      {/* Upgrade Banner */}
      {currentPlan !== 'enterprise' && (
        <div className="m-6 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-8 text-center">
          <h2 className="text-3xl font-bold mb-4">
            Unlock More Power 🚀
          </h2>
          <p className="text-lg mb-6">
            Upgrade to access AIOC, agent spawning, and enterprise features
          </p>
          <button className="bg-white text-blue-600 px-8 py-3 rounded-lg font-bold hover:bg-gray-100 transition text-lg">
            View Upgrade Options
          </button>
        </div>
      )}
    </div>
  );
}
