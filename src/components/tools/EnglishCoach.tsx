/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { UserProfile, EnglishSession } from '../../types';
import { ArrowLeft, Sparkles, MessageSquare, BookOpen, Check, HelpCircle, GraduationCap, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface EnglishCoachProps {
  onBack: () => void;
  userProfile: UserProfile;
  onUseCredits: () => boolean;
  onSaveHistory: (title: string, subtitle: string, contents: any) => Promise<void>;
}

export default function EnglishCoach({ onBack, userProfile, onUseCredits, onSaveHistory }: EnglishCoachProps) {
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [session, setSession] = useState<EnglishSession | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSpeechAudit = async () => {
    if (!inputText.trim()) {
      setErrorMessage('Please enter some text notes to assess.');
      return;
    }

    if (inputText.length < 15) {
      setErrorMessage('Please type at least structured phrases/conversations (15+ chars) to run a valuable evaluation.');
      return;
    }

    // Spend usage units
    const allowed = onUseCredits();
    if (!allowed) return;

    setIsLoading(true);
    setErrorMessage(null);
    setSession(null);

    try {
      const response = await fetch('/api/ai/english', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputText }),
      });

      if (!response.ok) throw new Error('Query request failed.');
      const data = await response.json();

      if (data.error) throw new Error(data.error);

      const generated: EnglishSession = {
        id: 'eng_' + Math.random().toString(36).substring(2, 9),
        input_text: inputText,
        corrections: data.corrections || [],
        vocabulary_boosts: data.vocabulary_boosts || [],
        created_at: new Date().toISOString()
      };

      setSession(generated);
      await onSaveHistory(
        `English Coach Session`,
        `Grammar corrections & vocabulary boosts`,
        generated
      );
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Error executing Speech/Grammar metrics.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 font-sans">
      {/* Header Bar */}
      <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 shrink-0">
        <button 
          onClick={onBack}
          className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-display font-semibold text-slate-800 dark:text-white text-md">AI English Trainer</h1>
        <div className="w-8"></div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {errorMessage && (
          <div className="p-3 text-sm text-red-650 bg-red-50 dark:text-red-400 dark:bg-red-950/40 border border-red-200/40 rounded-xl">
            {errorMessage}
          </div>
        )}

        <AnimatePresence mode="wait">
          {!session ? (
            // Form setup State
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6 pb-20"
            >
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 space-y-4">
                <div className="flex items-center gap-1.5 font-display font-semibold text-sm text-slate-800 dark:text-white pb-1 border-b border-light">
                  <GraduationCap size={16} className="text-emerald-500" />
                  Speech grammar auditor
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Enter spoken copy, emails, or drafts *</label>
                  <textarea
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="e.g., I have been working in this company since 2 years. I want to tell that my team did an awesome job and resolved many bugs..."
                    rows={6}
                    className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white resize-none"
                  />
                </div>
              </div>

              <button
                onClick={handleSpeechAudit}
                disabled={isLoading}
                className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-150 text-white rounded-xl font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow shadow-emerald-500/10 active:scale-98"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
                    Auditing Language Flow...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Audit English Flow
                  </>
                )}
              </button>
            </motion.div>
          ) : (
            // Results breakdown state
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-5 pb-20"
            >
              {/* Reset view controller */}
              <div className="flex justify-between items-center text-xs">
                <span className="font-display font-bold text-emerald-600">English flow analysis:</span>
                <button onClick={() => setSession(null)} className="hover:text-emerald-500 font-medium">New Audit</button>
              </div>

              {/* Grammar Corrections */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
                <div className="text-xs font-semibold text-slate-800 dark:text-white border-b pb-2 flex items-center gap-1.5 uppercase tracking-wide">
                  <GraduationCap size={15} className="text-rose-500" />
                  Grammar & Style Corrections
                </div>

                {session.corrections.length === 0 ? (
                  <div className="text-center py-4 text-xs font-serif text-slate-500 italic">
                    Stellar! No evident grammatical issues found. High communication flows!
                  </div>
                ) : (
                  <div className="space-y-4">
                    {session.corrections.map((corr, idx) => (
                      <div key={idx} className="space-y-1.5 border-b border-slate-50 dark:border-slate-950 pb-3 last:border-0 last:pb-0">
                        {/* Draft original */}
                        <div className="flex gap-2 text-xs">
                          <span className="text-[10px] font-bold text-rose-500 bg-rose-500/5 px-1.5 py-0.5 rounded uppercase self-start">Original</span>
                          <span className="text-slate-600 dark:text-slate-400 font-light italic strike">"{corr.original}"</span>
                        </div>
                        {/* Corrected version */}
                        <div className="flex gap-2 text-xs">
                          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/5 px-2 py-0.5 rounded uppercase self-start">Optimal</span>
                          <span className="text-slate-800 dark:text-white font-medium">"{corr.corrected}"</span>
                        </div>
                        {/* Discussion */}
                        <p className="text-[10px] text-slate-405 leading-relaxed font-light pl-[62px]">
                          {corr.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Vocabulary Boosters */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
                <div className="text-xs font-semibold text-slate-800 dark:text-white border-b pb-2 flex items-center gap-1.5 uppercase tracking-wide">
                  <BookOpen size={14} className="text-emerald-500" />
                  Executive Vocabulary Boosters
                </div>

                <div className="space-y-3.5">
                  {session.vocabulary_boosts.map((boost, idx) => (
                    <div key={idx} className="space-y-2">
                      <div className="flex justify-between items-baseline">
                        <h4 className="text-xs font-display font-semibold text-emerald-600 dark:text-emerald-400">
                          {boost.word}
                        </h4>
                        <span className="text-[10px] text-zinc-400 capitalize">Advanced terminology</span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed font-light">
                        <strong className="font-semibold text-slate-700 dark:text-slate-200">Meaning:</strong> {boost.definition}
                      </p>
                      <div className="text-[10px] text-slate-405 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-light/5 italic leading-relaxed">
                        Ex: "{boost.example}"
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
