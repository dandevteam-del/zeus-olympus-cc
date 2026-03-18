'use client';

/**
 * MASTER CONTROL DASHBOARD
 *
 * Full admin access - ONLY accessible on localhost.
 * Control all customer features, plans, and system settings.
 */

import { useState, useEffect } from 'react';
import {
  Users, Settings, Shield, Zap, Database, Activity,
  DollarSign, Lock, Unlock, RefreshCw, AlertTriangle
} from 'lucide-react';

interface Customer {
  id: string;
  email: string;
  plan: string;
  status: 'active' | 'suspended' | 'trial';
  featureFlags: FeatureFlags;
  subscription: {
    mrr: number;
    requests_used: number;
    requests_limit: number;
  };
}

interface FeatureFlags {
  channels: string[];
  skills_enabled: string;
  skills_count: number;
  api_access: boolean;
  api_rate_limit: number;
  aioc_enabled: boolean;
  aioc_max_agents: number;
  white_label: boolean;
  custom_integrations: boolean;
  overriddenByMaster: boolean;
}

export default function MasterControlDashboard() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [masterKey] = useState(process.env.NEXT_PUBLIC_MASTER_KEY || '');

  // Load customers
  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      const response = await fetch('/api/admin/feature-flags', {
        headers: {
          'x-master-key': masterKey,
        },
      });
      const data = await response.json();
      setCustomers(data.customers || []);
      setLoading(false);
    } catch (error) {
      console.error('Failed to load customers:', error);
      setLoading(false);
    }
  };

  const updateFeatureFlags = async (customerId: string, flags: Partial<FeatureFlags>) => {
    try {
      const response = await fetch('/api/admin/feature-flags', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-master-key': masterKey,
        },
        body: JSON.stringify({
          customer_id: customerId,
          feature_flags: flags,
        }),
      });

      if (response.ok) {
        await loadCustomers();
        alert('Feature flags updated successfully');
      }
    } catch (error) {
      console.error('Failed to update feature flags:', error);
      alert('Failed to update feature flags');
    }
  };

  const restoreToDefaults = async (customerId: string) => {
    if (!confirm('Restore this customer to plan defaults?')) return;

    try {
      const response = await fetch(`/api/admin/feature-flags?customer_id=${customerId}`, {
        method: 'DELETE',
        headers: {
          'x-master-key': masterKey,
        },
      });

      if (response.ok) {
        await loadCustomers();
        alert('Restored to plan defaults');
      }
    } catch (error) {
      console.error('Failed to restore:', error);
      alert('Failed to restore');
    }
  };

  const getTotalMRR = () => {
    return customers.reduce((sum, c) => sum + (c.subscription?.mrr || 0), 0);
  };

  const getActiveCustomers = () => {
    return customers.filter(c => c.status === 'active').length;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="text-white">Loading Master Control...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-red-600 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Shield className="w-8 h-8" />
            <div>
              <h1 className="text-2xl font-bold">MASTER CONTROL TERMINAL</h1>
              <p className="text-sm text-red-100">Full Admin Access - Localhost Only</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <div className="text-sm text-red-100">Total MRR</div>
              <div className="text-2xl font-bold">${getTotalMRR().toLocaleString()}</div>
            </div>
            <div className="text-right">
              <div className="text-sm text-red-100">Active Customers</div>
              <div className="text-2xl font-bold">{getActiveCustomers()}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-6 p-6">
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm">Total Customers</div>
              <div className="text-3xl font-bold mt-1">{customers.length}</div>
            </div>
            <Users className="w-10 h-10 text-blue-500" />
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm">Enterprise Plans</div>
              <div className="text-3xl font-bold mt-1">
                {customers.filter(c => c.plan === 'enterprise').length}
              </div>
            </div>
            <Zap className="w-10 h-10 text-yellow-500" />
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm">AIOC Enabled</div>
              <div className="text-3xl font-bold mt-1">
                {customers.filter(c => c.featureFlags?.aioc_enabled).length}
              </div>
            </div>
            <Activity className="w-10 h-10 text-green-500" />
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm">Master Overrides</div>
              <div className="text-3xl font-bold mt-1">
                {customers.filter(c => c.featureFlags?.overriddenByMaster).length}
              </div>
            </div>
            <AlertTriangle className="w-10 h-10 text-orange-500" />
          </div>
        </div>
      </div>

      {/* Customer Table */}
      <div className="p-6">
        <div className="bg-gray-800 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-700">
            <h2 className="text-xl font-bold">All Customers</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Plan</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Usage</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">MRR</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">AIOC</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Override</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {customers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-gray-750">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium">{customer.email}</div>
                      <div className="text-xs text-gray-400">{customer.id}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs rounded ${
                        customer.plan === 'enterprise' ? 'bg-yellow-600' :
                        customer.plan === 'pro' ? 'bg-blue-600' :
                        'bg-gray-600'
                      }`}>
                        {customer.plan.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs rounded ${
                        customer.status === 'active' ? 'bg-green-600' :
                        customer.status === 'trial' ? 'bg-blue-600' :
                        'bg-red-600'
                      }`}>
                        {customer.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {customer.subscription?.requests_used || 0} / {customer.subscription?.requests_limit || 0}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold">
                      ${customer.subscription?.mrr || 0}
                    </td>
                    <td className="px-6 py-4">
                      {customer.featureFlags?.aioc_enabled ? (
                        <Unlock className="w-5 h-5 text-green-500" />
                      ) : (
                        <Lock className="w-5 h-5 text-gray-500" />
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {customer.featureFlags?.overriddenByMaster && (
                        <AlertTriangle className="w-5 h-5 text-orange-500" />
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => setSelectedCustomer(customer)}
                        className="px-3 py-1 bg-blue-600 rounded text-sm mr-2 hover:bg-blue-700"
                      >
                        <Settings className="w-4 h-4" />
                      </button>
                      {customer.featureFlags?.overriddenByMaster && (
                        <button
                          onClick={() => restoreToDefaults(customer.id)}
                          className="px-3 py-1 bg-orange-600 rounded text-sm hover:bg-orange-700"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">Master Control - {selectedCustomer.email}</h2>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Feature toggles will go here */}
            <div className="space-y-4">
              <div className="text-sm text-gray-400">
                Full feature control interface coming next...
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
