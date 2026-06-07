/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { HistoryItem } from '../types';
import { History, Trash2, CalendarClock, ChevronRight, ArrowLeft, Trophy, Sparkles, BookOpen, FileText, CheckCircle, GraduationCap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface HistoryViewProps {
  historyList: HistoryItem[];
  onClearHistory: () => Promise<void>;
}

export default function HistoryView({ historyList, onClearHistory }: HistoryViewProps) {
  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50 dark:bg-slate-950 pb-20 font-sans select-none">
      <AnimatePresence mode="wait">
        {!selectedItem ? (
          // General History List State
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {/* Header titles */}
            <div className="flex justify-between items-center">
              <div>
                <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest block font-mono">Operations Tracker</span>
                <h2 className="font-display font-bold text-lg text-slate-800 dark:text-white mt-0.5 animate-fade-in">Execution Logs</h2>
              </div>
              {historyList.length > 0 && (
                <button
                  onClick={onClearHistory}
                  className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg text-slate-400 hover:text-red-500 transition-colors flex items-center gap-1 text-[10px] uppercase font-bold"
                >
                  <Trash2 size={13} /> Clear
                </button>
              )}
            </div>

            {historyList.length === 0 ? (
              <div className="text-center py-16 text-xs font-serif text-slate-400 italic">
                Logs empty. Any resumes optimized, mock interviews completed, or study flashcards compiled will reside here!
              </div>
            ) : (
              <div className="space-y-3 pb-8">
                {historyList.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setSelectedItem(item)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-2xl cursor-pointer flex gap-3.5 items-center justify-between hover:border-emerald-500 transition"
                  >
                    <div className="flex items-center gap-3.5 truncate">
                      <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-emerald-500 shrink-0">
                        {item.tool_type === 'resume' ? <FileText size={15} /> :
                         item.tool_type === 'interview' ? <Trophy size={14} /> : <BookOpen size={14} />}
                      </div>
                      <div className="truncate text-left">
                        <h4 className="font-display font-semibold text-xs text-slate-850 dark:text-white truncate">
                          {item.title}
                        </h4>
                        <span className="text-[9px] text-slate-400 font-light block mt-0.5 truncate max-w-xs">{item.subtitle}</span>
                      </div>
                    </div>
                    <ChevronRight size={14} className="text-slate-400 shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        ) : (
          // Detailed Inspection Card State
          <motion.div
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-5 pb-8"
          >
            {/* Header inspectors */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedItem(null)}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-850 rounded-lg text-slate-500"
              >
                <ArrowLeft size={18} />
              </button>
              <span className="text-xs font-semibold uppercase text-slate-400">Back to execution logs</span>
            </div>

            {/* Resume Analytics Details renderer */}
            {selectedItem.tool_type === 'resume' && selectedItem.content?.optimized && (
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl space-y-4">
                <div className="border-b pb-3">
                  <span className="text-[9px] text-emerald-500 font-mono font-bold tracking-widest uppercase block">ATS Resume Backup Record</span>
                  <h3 className="font-display font-bold text-sm text-slate-800 dark:text-white mt-1">
                    {selectedItem.content?.form?.jobTitle}
                  </h3>
                </div>

                <div className="space-y-3 font-light text-xs text-slate-600 dark:text-slate-350 leading-relaxed">
                  <div>
                    <h4 className="font-semibold text-slate-700 dark:text-slate-200 text-[10px] uppercase">Optimized Summary</h4>
                    <p className="mt-1">{selectedItem.content.optimized.summary}</p>
                  </div>
                  
                  <div className="pt-2">
                    <h4 className="font-semibold text-slate-700 dark:text-slate-200 text-[10px] uppercase">Suggested ATS Keywords</h4>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {selectedItem.content.optimized.skills_suggestion?.map((tag: string, i: number) => (
                        <span key={i} className="px-2 py-0.5 font-mono text-[9px] bg-slate-50 dark:bg-slate-950 text-emerald-600 dark:text-emerald-400 border border-light rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Interview Certification Details renderer */}
            {selectedItem.tool_type === 'interview' && selectedItem.content?.report && (
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 p-5 rounded-2xl space-y-4 font-sans">
                {/* Certification Score metrics banner */}
                <div className="bg-gradient-to-br from-indigo-900 to-indigo-950 text-white p-4 rounded-xl text-center space-y-1">
                  <span className="text-[9px] text-indigo-400 font-medium uppercase font-mono tracking-widest">Performance Record</span>
                  <p className="font-display font-semibold text-xs text-light">{selectedItem.content.role}</p>
                  <h4 className="text-xl font-bold">{selectedItem.content.report.overall_score}% SCORE</h4>
                </div>

                <div>
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Board Assessment Statement</h3>
                  <p className="text-xs leading-relaxed font-light text-slate-600 dark:text-slate-350">
                    {selectedItem.content.report.summary}
                  </p>
                </div>

                <div className="pt-2 space-y-1.5">
                  <h3 className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block mb-1">Target Development Goals</h3>
                  {selectedItem.content.report.action_items?.map((act: string, i: number) => (
                    <div key={i} className="flex gap-2 text-xs text-slate-600 dark:text-slate-350">
                      <CheckCircle size={13} className="text-indigo-400 shrink-0 mt-0.5" />
                      <span>{act}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Study Deck details renderer */}
            {selectedItem.tool_type === 'study' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl space-y-4">
                <div className="border-b pb-3">
                  <span className="text-[9px] text-emerald-500 font-bold uppercase tracking-wider block">Academics Asset Backup</span>
                  <h3 className="font-display font-bold text-sm text-slate-800 dark:text-white capitalize mt-1">
                    {selectedItem.content?.title}
                  </h3>
                </div>

                {selectedItem.content?.summary_content && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed font-light">
                    {selectedItem.content.summary_content}
                  </p>
                )}

                {selectedItem.content?.quiz_questions && (
                  <div className="space-y-4 pt-1">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block border-b pb-1">Historical Quiz Question Outlines</span>
                    {selectedItem.content.quiz_questions.map((q: any, i: number) => (
                      <div key={i} className="space-y-1 text-xs">
                        <p className="font-semibold text-slate-850 dark:text-white">Q {i + 1}: {q.question}</p>
                        <p className="text-[10px] text-slate-500">Correct Answer Option: {q.options[q.correct_index]}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
