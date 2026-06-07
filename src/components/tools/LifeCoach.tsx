/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { UserProfile, LifeCoachSession } from '../../types';
import { ArrowLeft, Sparkles, Heart, Check, Plus, Compass, Quote, Activity, Smile, Target, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LifeCoachProps {
  onBack: () => void;
  userProfile: UserProfile;
  onUseCredits: () => boolean;
  onSaveHistory: (title: string, subtitle: string, contents: any) => Promise<void>;
  onAddTask: (title: string, category: 'work' | 'study' | 'personal' | 'career', priority: 'high' | 'medium' | 'low', isHabit: boolean) => Promise<void>;
}

export default function LifeCoach({ onBack, userProfile, onUseCredits, onSaveHistory, onAddTask }: LifeCoachProps) {
  const [topic, setTopic] = useState('');
  const [focusArea, setFocusArea] = useState<'wellness' | 'career' | 'relationships' | 'productivity' | 'general'>('wellness');
  const [isLoading, setIsLoading] = useState(false);
  const [session, setSession] = useState<LifeCoachSession | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [addedHabits, setAddedHabits] = useState<Record<string, boolean>>({});

  const handleConsultCoach = async () => {
    if (!topic.trim()) {
      setErrorMessage('Please state what is on your mind or what change you want to make.');
      return;
    }

    // Spend usage limits
    const allowed = onUseCredits();
    if (!allowed) return;

    setIsLoading(true);
    setErrorMessage(null);
    setSession(null);
    setAddedHabits({});

    try {
      const response = await fetch('/api/ai/lifecoach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          focusArea,
        }),
      });

      if (!response.ok) throw new Error('Query request failed.');
      const data = await response.json();

      if (data.error) throw new Error(data.error);

      const coachSession: LifeCoachSession = {
        id: 'lc_' + Math.random().toString(36).substring(2, 9),
        topic,
        focus_area: focusArea,
        insight: data.insight || 'Remember that sustainable growth comes from microscopic daily choices.',
        mindful_perspective: data.mindful_perspective || 'Quiet your environment, close your eyes, and take three full, deliberate breaths.',
        recommended_habits: data.recommended_habits || ['Mindful check-in', '10-minute stretch'],
        inspirational_quote: data.inspirational_quote || 'The best way to predict the future is to create it.',
        created_at: new Date().toISOString(),
      };

      setSession(coachSession);

      await onSaveHistory(
        `Life Coach: ${focusArea.toUpperCase()} Balance`,
        topic.length > 40 ? `${topic.slice(0, 37)}...` : topic,
        coachSession
      );
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Error aligning with the Wisdom Life Coach. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddHabitToPlanner = async (habitName: string) => {
    if (addedHabits[habitName]) return;
    try {
      // Map focus area to default categories
      const categoryMap = {
        wellness: 'personal',
        career: 'career',
        relationships: 'personal',
        productivity: 'work',
        general: 'personal',
      } as const;

      await onAddTask(
        habitName,
        categoryMap[focusArea] || 'personal',
        'medium',
        true // registering as habit
      );

      setAddedHabits((prev) => ({ ...prev, [habitName]: true }));
    } catch (err) {
      console.error('Failed to add habit to tracker:', err);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 font-sans">
      {/* Header bar */}
      <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 shrink-0">
        <button
          onClick={onBack}
          className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
        >
          <ArrowLeft size={20} />
        </button>
        <span className="font-display font-semibold text-slate-800 dark:text-white text-md flex items-center gap-1.5">
          <Heart size={16} className="text-emerald-500 fill-emerald-500/25 animate-pulse" />
          AI Life Coach & Reflector
        </span>
        <div className="w-8"></div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {errorMessage && (
          <div className="p-3.5 text-xs text-rose-600 bg-rose-50 dark:text-rose-400 dark:bg-rose-950/40 rounded-xl border border-rose-100 dark:border-rose-900/30">
            {errorMessage}
          </div>
        )}

        <AnimatePresence mode="wait">
          {!session ? (
            // Form setup state
            <motion.div
              key="setup"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6 pb-20"
            >
              <div className="text-center space-y-1.5 py-2">
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xs mx-auto">
                  A compassionate, wise companion to help you navigate obstacles, design daily habits, and establish life alignments.
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 space-y-5 shadow-xs">
                {/* Topic textarea */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    What is on your mind today? *
                  </label>
                  <textarea
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., I've been feeling deeply burnt out and having trouble staying mindful with work and personal life balance. I want to build better evening wind-down rituals..."
                    rows={5}
                    className="w-full text-xs p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white focus:ring-1 focus:ring-emerald-500/30 focus:outline-none resize-none leading-relaxed font-light"
                  />
                  <div className="flex justify-between items-center text-[10px] text-slate-400">
                    <span>Describe a challenge, feeling, or habit change</span>
                    <span>{topic.length} chars</span>
                  </div>
                </div>

                {/* Focus choice grids */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Choose Focus Alignment
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'wellness' as const, name: 'Wellness & Mind', icon: <Smile size={14} /> },
                      { id: 'productivity' as const, name: 'Productivity', icon: <Activity size={14} /> },
                      { id: 'relationships' as const, name: 'Relationships', icon: <Heart size={14} /> },
                      { id: 'career' as const, name: 'Career / Studies', icon: <Target size={14} /> },
                    ].map((area) => (
                      <button
                        key={area.id}
                        type="button"
                        onClick={() => setFocusArea(area.id)}
                        className={`p-3.5 border rounded-2xl flex items-center gap-2.5 transition text-xs font-medium cursor-pointer ${
                          focusArea === area.id
                            ? 'border-emerald-500 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 font-bold'
                            : 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500'
                        }`}
                      >
                        <span className={focusArea === area.id ? 'text-emerald-500' : 'text-slate-400'}>
                          {area.icon}
                        </span>
                        <span>{area.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={handleConsultCoach}
                disabled={isLoading}
                className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition shadow hover:shadow-md"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
                    Generating Empathetic Insight...
                  </>
                ) : (
                  <>
                    <Sparkles size={14} />
                    Consult Wise Life Coach
                  </>
                )}
              </button>
            </motion.div>
          ) : (
            // Output display state
            <motion.div
              key="output"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6 pb-20"
            >
              {/* Compass Insight bubble */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 space-y-4 shadow-xs relative overflow-hidden">
                <div className="flex items-center gap-2 text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-850 pb-3">
                  <Compass size={16} className="text-emerald-500" />
                  <span className="font-display font-semibold text-xs capitalize">{focusArea} Coach Insight</span>
                </div>
                <p className="text-xs text-slate-650 dark:text-slate-300 leading-relaxed font-light font-sans">
                  {session.insight}
                </p>
              </div>

              {/* Mindful prompt block */}
              <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-4 space-y-2">
                <span className="text-[9px] uppercase font-bold tracking-widest text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Activity size={12} /> Somatic Reflection Exercise
                </span>
                <p className="text-xs font-light text-slate-700 dark:text-slate-350 leading-relaxed">
                  {session.mindful_perspective}
                </p>
              </div>

              {/* Recommended integration habits */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 space-y-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono mb-1">
                  Recommended Habit Streaks
                </span>
                <p className="text-[11px] text-slate-400 font-light mb-3">
                  Integrate these dynamic AI habit suggestions instantly to your LifeOS Daily Habit Planner to build consistency:
                </p>

                <div className="space-y-2">
                  {session.recommended_habits.map((habit, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-light/5"
                    >
                      <span className="text-xs text-slate-700 dark:text-slate-200 font-medium truncate pr-4">
                        {habit}
                      </span>
                      {addedHabits[habit] ? (
                        <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-1 select-none">
                          <Check size={12} /> Saved in Habit List
                        </span>
                      ) : (
                        <button
                          onClick={() => handleAddHabitToPlanner(habit)}
                          className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-[10px] font-bold cursor-pointer transition-all flex items-center gap-0.5"
                        >
                          <Plus size={11} /> Pin Habit Streak
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Inspirational Quote Card */}
              <div className="p-5 bg-gradient-to-tr from-slate-900 to-emerald-950 border border-emerald-500/10 rounded-3xl relative overflow-hidden text-center text-white space-y-2.5">
                <Quote size={20} className="text-emerald-400/40 mx-auto" />
                <p className="text-xs italic font-light leading-relaxed font-serif text-slate-200">
                  "{session.inspirational_quote}"
                </p>
                <div className="w-12 h-0.5 bg-emerald-500/30 mx-auto rounded-full"></div>
              </div>

              {/* Restart alignment option */}
              <button
                onClick={() => setSession(null)}
                className="w-full h-10 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-850 transition"
              >
                Reflect on Another Topic
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
