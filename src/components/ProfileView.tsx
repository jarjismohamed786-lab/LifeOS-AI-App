/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { UserProfile } from '../types';
import { User, Zap, Trophy, ShieldAlert, Check, RefreshCw, Key, LogOut, Database, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { isSupabaseConfigured } from '../dbService';

interface ProfileViewProps {
  userProfile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export default function ProfileView({ userProfile, onUpdateProfile, onSignOut }: ProfileViewProps) {
  const [fullName, setFullName] = useState(userProfile.full_name);
  const [isUpdating, setIsUpdating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [showBillingModal, setShowBillingModal] = useState(false);
  const [showDbGuide, setShowDbGuide] = useState(false);

  const handleSaveProfile = async () => {
    if (!fullName.trim()) return;
    setIsUpdating(true);
    setFeedback(null);
    try {
      const nextProfile: UserProfile = {
        ...userProfile,
        full_name: fullName,
      };
      await onUpdateProfile(nextProfile);
      setFeedback('Profile updated successfully!');
      setTimeout(() => setFeedback(null), 3000);
    } catch (e) {
      console.error(e);
      setFeedback('Error compiling profile.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleTogglePremium = async () => {
    const isPremiumNow = userProfile.subscription_status === 'premium';
    const nextStatus = isPremiumNow ? 'free' : 'premium';
    
    const nextProfile: UserProfile = {
      ...userProfile,
      subscription_status: nextStatus,
      daily_ai_usage: 0 // Reset usage on switch
    };
    await onUpdateProfile(nextProfile);
    setShowBillingModal(false);
    setFeedback(`Account status switched to ${nextStatus.toUpperCase()}!`);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleResetCredits = async () => {
    const nextProfile: UserProfile = {
      ...userProfile,
      daily_ai_usage: 0,
    };
    await onUpdateProfile(nextProfile);
    setFeedback('Daily AI requests usage counter has been reset!');
    setTimeout(() => setFeedback(null), 3000);
  };

  const isRealDb = isSupabaseConfigured();

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50 dark:bg-slate-950 pb-20 font-sans select-none">
      {/* Header bar titles */}
      <div>
        <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest block font-mono">My Account Profiles</span>
        <h2 className="font-display font-bold text-lg text-slate-800 dark:text-white mt-0.5">Profile Management</h2>
      </div>

      {feedback && (
        <div className="p-3 text-xs text-emerald-700 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/40 rounded-xl border border-emerald-500/10 transition-all flex items-center gap-1.5 font-sans font-medium">
          <Check size={14} />
          <span>{feedback}</span>
        </div>
      )}

      {/* Account Bio Info edit */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 space-y-4">
        <h3 className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Account Metrics</h3>
        
        <div className="space-y-3 font-sans">
          <div>
            <label className="block text-[10px] font-medium text-slate-500 mb-1">Registered Email Address</label>
            <input
              type="text"
              value={userProfile.email}
              disabled
              className="w-full text-xs px-3 py-2 bg-slate-100 dark:bg-slate-955 border border-slate-100 dark:border-slate-850 text-slate-400 rounded-xl cursor-not-allowed focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-medium text-slate-505 mb-1">Full Name</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="User name"
                className="w-full text-xs px-3 py-1.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
              />
              <button
                onClick={handleSaveProfile}
                disabled={isUpdating || !fullName.trim() || fullName === userProfile.full_name}
                className="px-3 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 rounded-xl text-xs font-semibold text-white transition cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Account Subscription plan widget */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[10px] font-semibold text-slate-405 uppercase block">Subscription Structure</span>
            <p className="text-xs font-bold text-slate-800 dark:text-white capitalize">
              {userProfile.subscription_status === 'premium' ? 'Premium Elite Tier' : 'Standard Free Tier'}
            </p>
          </div>
          <button
            onClick={() => setShowBillingModal(true)}
            className="text-[10px] font-bold font-sans px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl transition cursor-pointer"
          >
            Manage Billing Pricing
          </button>
        </div>

        {/* Counter of usage reset */}
        <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-light/5 flex items-center justify-between">
          <div className="space-y-0.5 font-sans">
            <span className="text-[9px] text-slate-400 font-mono">Today's Request limit usage</span>
            <p className="text-xs font-semibold text-slate-800 dark:text-white">
              {userProfile.daily_ai_usage} of {userProfile.subscription_status === 'premium' ? 'Unlimited' : '5 limit quota'} requests consumed
            </p>
          </div>
          <button
            onClick={handleResetCredits}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-850 rounded-lg text-slate-450 hover:text-emerald-500 transition-colors"
            title="Reset Daily Credit Consumption"
          >
            <RefreshCw size={13} className="animate-hover" />
          </button>
        </div>
      </div>

      {/* Database Connection widget status */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <h3 className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Database Architecture</h3>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database size={15} className={isRealDb ? 'text-emerald-500' : 'text-slate-400'} />
            <span className="text-xs font-medium text-slate-850 dark:text-white">
              {isRealDb ? 'Supabase Connected ✓' : 'Local Sandbox Key DB'}
            </span>
          </div>
          <button
            onClick={() => setShowDbGuide(!showDbGuide)}
            className="text-[10px] font-bold text-emerald-500 flex items-center gap-0.5 hover:text-emerald-600"
          >
            Setup Guide <HelpCircle size={10} />
          </button>
        </div>

        {/* Database setup details guidelines slide block */}
        <AnimatePresence>
          {showDbGuide && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="text-[10px] text-slate-505 font-sans bg-slate-50 dark:bg-slate-950 rounded-xl p-3.5 space-y-2.5 border border-light leading-relaxed font-light overflow-hidden"
            >
              <p>
                This application has 100% full-stack support and real integrations. To write and sync profile, CV histories, resumes, planner tasks, and mock interview reports directly onto your own cloud database, manage these connection strings in your sandbox secrets:
              </p>
              <div className="space-y-1 font-mono text-[9px]">
                <div className="bg-white dark:bg-slate-900 p-1 rounded font-semibold text-emerald-600 border">VITE_SUPABASE_URL</div>
                <div className="bg-white dark:bg-slate-900 p-1 rounded font-semibold text-emerald-600 border">VITE_SUPABASE_ANON_KEY</div>
              </div>
              <p>
                If these keys are absent, our client helper handles persistent state locally in localStorage, guaranteeing responsive operations in the live preview.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Credentials help guides */}
      <div className="p-4 bg-orange-500/5 dark:bg-orange-950/10 rounded-2xl border border-orange-500/10 space-y-1">
        <span className="text-[10px] font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-widest block flex items-center gap-1">
          <ShieldAlert size={12} /> Server-Side Gemini API Keys
        </span>
        <p className="text-[10px] text-slate-505 leading-relaxed font-light font-sans">
          AI actions are handled server-side utilizing the <strong className="font-semibold">@google/genai</strong> SDK. Your Gemini key is securely connected through the standard Settings panel. No public exposure of keys to browsers or trackers occurs.
        </p>
      </div>

      {/* Sign Out Button */}
      <button
        onClick={onSignOut}
        className="w-full h-11 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 rounded-xl font-medium text-slate-600 dark:text-slate-300 text-xs flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200/50 dark:border-slate-800 transition-all active:scale-98"
      >
        <LogOut size={14} /> Simulate Account Sign Out
      </button>

      {/* Pricing Billing Upgrades Modal overlay */}
      <AnimatePresence>
        {showBillingModal && (
          <div className="fixed inset-0 bg-black/45 dark:bg-black/60 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 w-full max-w-sm space-y-5 text-center shadow-lg font-sans"
            >
              <div className="space-y-1">
                <span className="text-[9px] font-mono text-emerald-500 font-bold uppercase tracking-widest">Subscription Options</span>
                <h3 className="font-display font-bold text-sm text-slate-850 dark:text-white capitalize">
                  LifeOS AI Elite Upgrade
                </h3>
                <p className="text-xs text-slate-400 font-light leading-relaxed">
                  Unlock limitless operations for standard study summary, PDF document analysis, and resume creation.
                </p>
              </div>

              {/* Tiers outline list */}
              <div className="space-y-3">
                <div className="p-3 bg-emerald-550/5 rounded-xl border border-emerald-500/10 text-left relative overflow-hidden">
                  <div className="absolute top-2 right-2 bg-emerald-500 text-white font-mono text-[8px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded">
                    Popular
                  </div>
                  <span className="text-xs font-bold text-slate-800 dark:text-white block">Elite Premium Plan</span>
                  <p className="text-[10px] text-slate-500 font-light mt-0.5">Unlimited AI content creations, deep mock interview analyses, and priority PDF extras.</p>
                  <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-1.5">$9.95 / Month</p>
                </div>
              </div>

              <div className="flex gap-2 font-sans">
                <button
                  onClick={() => setShowBillingModal(false)}
                  className="flex-1 h-9 bg-slate-100 dark:bg-slate-950 text-slate-500 rounded-xl cursor-pointer text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleTogglePremium}
                  className="flex-1 h-9 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl cursor-pointer text-xs font-medium transition shadow font-semibold"
                >
                  {userProfile.subscription_status === 'premium' ? 'Downgrade to Free' : 'Upgrade Account Now'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
