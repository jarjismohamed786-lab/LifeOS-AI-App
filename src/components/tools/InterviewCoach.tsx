/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { UserProfile, InterviewSession } from '../../types';
import { Play, Sparkles, Send, ArrowLeft, Trophy, AlertCircle, ArrowRight, MessageSquare, History, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface InterviewCoachProps {
  onBack: () => void;
  userProfile: UserProfile;
  onUseCredits: () => boolean;
  onSaveHistory: (title: string, subtitle: string, contents: any) => Promise<void>;
}

export default function InterviewCoach({ onBack, userProfile, onUseCredits, onSaveHistory }: InterviewCoachProps) {
  const [role, setRole] = useState('Frontend Engineer');
  const [type, setType] = useState<'technical' | 'hr'>('technical');
  const [session, setSession] = useState<InterviewSession | null>(null);

  // Active state parameters
  const [isLoading, setIsLoading] = useState(false);
  const [answerInputs, setAnswerInputs] = useState<string[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState('');
  
  // Current evaluation turn storage
  const [lastTurnEvaluation, setLastTurnEvaluation] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const startInterview = async () => {
    if (!role.trim()) {
      setErrorMessage('Please type a valid professional role.');
      return;
    }

    // Spend usage units
    const allowed = onUseCredits();
    if (!allowed) return;

    setIsLoading(true);
    setErrorMessage(null);
    setLastTurnEvaluation(null);

    try {
      const response = await fetch('/api/ai/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start', role, type }),
      });

      if (!response.ok) throw new Error('Interactions with server failed.');
      const data = await response.json();
      
      if (data.error) throw new Error(data.error);

      if (data.questions && data.questions.length > 0) {
        setSession({
          id: 'int_' + Math.random().toString(36).substring(2, 9),
          role: role,
          type: type,
          current_question_index: 0,
          questions: data.questions,
          answers: [],
          status: 'ongoing',
          created_at: new Date().toISOString()
        });
        setAnswerInputs([]);
        setCurrentAnswer('');
      } else {
        throw new Error('Could not formulate questions. Retry again.');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Error occurred starting mock interview.');
    } finally {
      setIsLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!session || !currentAnswer.trim()) return;

    // Credit validation
    const allowed = onUseCredits();
    if (!allowed) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const current_index = session.current_question_index;
      const is_last_question = current_index === session.questions.length - 1;
      
      const response = await fetch('/api/ai/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: is_last_question ? 'report' : 'evaluate',
          role: session.role,
          type: session.type,
          questions: session.questions,
          answers: [...session.answers, currentAnswer],
          answerText: currentAnswer
        }),
      });

      if (!response.ok) throw new Error('Evaluation request failed.');
      const data = await response.json();

      if (data.error) throw new Error(data.error);

      // Save user answer
      const updatedAnswers = [...session.answers, currentAnswer];
      
      if (is_last_question && data.report) {
        // Mock session complete! Save final reports
        const finalSession: InterviewSession = {
          ...session,
          answers: updatedAnswers,
          current_question_index: current_index + 1,
          status: 'completed',
          report: data.report
        };
        setSession(finalSession);
        setLastTurnEvaluation(data.evaluation);
        await onSaveHistory(
          `Interview Report: ${session.role}`,
          `Score: ${data.report.overall_score}%`,
          finalSession
        );
      } else {
        // Move to verification phase of this question turn
        setLastTurnEvaluation(data.evaluation);
        setSession({
          ...session,
          answers: updatedAnswers,
        });
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Error saving answer evaluation.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleNextTurn = () => {
    if (!session) return;
    setSession({
      ...session,
      current_question_index: session.current_question_index + 1
    });
    setLastTurnEvaluation(null);
    setCurrentAnswer('');
  };

  const handleReset = () => {
    setSession(null);
    setLastTurnEvaluation(null);
    setCurrentAnswer('');
    setErrorMessage(null);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 font-sans">
      {/* Header bar */}
      <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 shrink-0">
        <button 
          onClick={onBack}
          className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-display font-semibold text-slate-800 dark:text-white text-md">AI Interview Coach</h1>
        <div className="w-8"></div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {errorMessage && (
          <div className="p-3 text-sm text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-950/40 border border-red-200/40 rounded-xl flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{errorMessage}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {!session ? (
            // Form Setup State
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6 pb-20"
            >
              <div className="bg-white dark:bg-slate-900 p-4 border border-slate-100 dark:border-slate-800 rounded-2xl space-y-4">
                <h2 className="font-display font-semibold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <MessageSquare size={16} className="text-emerald-500" />
                  Mock Coach Details
                </h2>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Target Professional Role</label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g., Senior iOS Architect, Data Analyst, HR Generalist"
                    className="w-full text-sm px-3 py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">Interview Focus Category</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setType('technical')}
                      className={`h-10 text-xs font-medium rounded-xl border cursor-pointer capitalize transition-all ${
                        type === 'technical'
                          ? 'border-emerald-500 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400'
                          : 'border-slate-150 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-500'
                      }`}
                    >
                      Technical & Concepts
                    </button>
                    <button
                      onClick={() => setType('hr')}
                      className={`h-10 text-xs font-medium rounded-xl border cursor-pointer capitalize transition-all ${
                        type === 'hr'
                          ? 'border-emerald-500 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400'
                          : 'border-slate-150 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-500'
                      }`}
                    >
                      HR & Behavioral
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-emerald-500/5 dark:bg-emerald-950/10 rounded-2xl border border-emerald-500/10">
                <div className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed">
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">Simulation details:</span> Your AI coach will generate 5 questions tailored to the position selected. You'll input answers step-by-step and obtain instant scoring indicators to refine your pitches.
                </div>
              </div>

              <button
                onClick={startInterview}
                disabled={isLoading}
                className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-150 text-white rounded-xl font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md active:scale-98"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
                    Synthesized Board Questions...
                  </>
                ) : (
                  <>
                    <Play size={16} />
                    Begin Mock Interview
                  </>
                )}
              </button>
            </motion.div>
          ) : session.status === 'ongoing' ? (
            // Interactive Turn State
            <motion.div
              key={session.current_question_index}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6 pb-20"
            >
              {/* Progress Indicator */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-serif italic text-slate-500">
                  Question {session.current_question_index + 1} of {session.questions.length}
                </span>
                <span className="text-[10px] font-mono font-medium px-2 py-0.5 bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 rounded-lg uppercase tracking-wider">
                  {session.type} simulation
                </span>
              </div>

              {/* Board Question Statement Card */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500" />
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest block">AI Interviewer Prompt</span>
                <p className="font-display font-medium text-slate-800 dark:text-white leading-normal">
                  {session.questions[session.current_question_index]}
                </p>
              </div>

              {!lastTurnEvaluation ? (
                // Input Answer panel
                <div className="space-y-4">
                  <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">Your Response Answer Draft</label>
                    <textarea
                      value={currentAnswer}
                      onChange={(e) => setCurrentAnswer(e.target.value)}
                      placeholder="Type your response argument in detail. Suggest methodologies, metrics, or the STAR behavioral outline where possible..."
                      rows={6}
                      className="w-full text-sm p-1 bg-transparent border-none text-slate-800 dark:text-white focus:outline-none resize-none"
                    />
                    
                    <div className="text-[10px] text-slate-400 text-right">
                      {currentAnswer.trim().split(/\s+/).filter(Boolean).length} words
                    </div>
                  </div>

                  <button
                    onClick={submitAnswer}
                    disabled={isLoading || !currentAnswer.trim()}
                    className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-150 text-white rounded-xl font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md active:scale-98"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
                        Evaluating Verbal Pitches...
                      </>
                    ) : (
                      <>
                        <Send size={15} />
                        Submit Answer to Interviewer
                      </>
                    )}
                  </button>
                </div>
              ) : (
                // Turn Evaluation Output Panel
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-5"
                >
                  <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
                    {/* Score badge */}
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                      <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Evaluation Score</span>
                      <div className="flex items-center gap-1.5">
                        <Trophy size={16} className="text-amber-500" />
                        <span className={`font-display font-medium text-lg ${
                          lastTurnEvaluation.score >= 80 ? 'text-emerald-500' :
                          lastTurnEvaluation.score >= 60 ? 'text-amber-500' : 'text-red-500'
                        }`}>
                          {lastTurnEvaluation.score}/100
                        </span>
                      </div>
                    </div>

                    {/* Strengths & critique */}
                    <div className="space-y-3">
                      <div>
                        <span className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider block mb-1">Key Strengths</span>
                        <ul className="text-xs text-slate-600 dark:text-slate-350 space-y-1 pl-4 list-disc">
                          {lastTurnEvaluation.strengths?.map((str: string, i: number) => (
                            <li key={i}>{str}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <span className="text-[10px] font-semibold text-rose-500 uppercase tracking-wider block mb-1">Areas to Optimize</span>
                        <ul className="text-xs text-slate-600 dark:text-slate-350 space-y-1 pl-4 list-disc">
                          {lastTurnEvaluation.weaknesses?.map((weak: string, i: number) => (
                            <li key={i}>{weak}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Recommended answer */}
                    <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1.5">
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest block flex items-center gap-1">
                        <Sparkles size={11} className="text-emerald-500" /> Better Alternative Model Answer
                      </span>
                      <p className="text-xs text-slate-600 dark:text-slate-350 italic leading-relaxed">
                        {lastTurnEvaluation.better_alternatives?.[0] || 'Clarified alternative structures can enhance response impact.'}
                      </p>
                    </div>
                  </div>

                  {/* Transition to next turn */}
                  <button
                    onClick={handleNextTurn}
                    className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-medium text-sm flex items-center justify-center gap-1.5 cursor-pointer transition shadow hover:shadow-md"
                  >
                    Next Question Question
                    <ArrowRight size={15} />
                  </button>
                </motion.div>
              )}
            </motion.div>
          ) : (
            // Final Completed Performance Report State
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6 pb-20"
            >
              {/* Report Header Card */}
              <div className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white p-6 rounded-2xl relative shadow-md">
                <div className="space-y-1 border-b border-white/20 pb-4 mb-4">
                  <span className="text-[10px] select-none text-white/80 font-semibold uppercase tracking-widest block">Mock Certification Report</span>
                  <h2 className="font-display font-bold text-lg">{session.role}</h2>
                  <p className="text-xs text-white/80 capitalize">{session.type} Performance Summary</p>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-white/70 uppercase">Overall Score</span>
                    <p className="font-display font-medium text-xl">{session.report?.overall_score}%</p>
                  </div>
                  <div className="space-y-0.5 border-x border-white/10">
                    <span className="text-[9px] text-white/70 uppercase">HR Rating</span>
                    <p className="font-display font-medium text-xl">{session.report?.communication_rating || 'A'}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-white/70 uppercase">Knowledge Rating</span>
                    <p className="font-display font-medium text-xl">{session.report?.technical_rating || 'B+'}</p>
                  </div>
                </div>
              </div>

              {/* Assessment Description */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
                <div className="flex items-center gap-1.5 text-slate-800 dark:text-white pb-3 border-b border-light/10">
                  <MessageSquare size={16} className="text-emerald-500" />
                  <span className="font-display font-semibold text-sm">Official Board Statement</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed text-light">
                  {session.report?.summary}
                </p>

                {/* Development Plan Action Items */}
                <div className="space-y-2 pt-2">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest block">Development Action Plan Goals</span>
                  <div className="space-y-1.5">
                    {session.report?.action_items?.map((item: string, i: number) => (
                      <div key={i} className="flex gap-2 text-xs text-slate-600 dark:text-slate-350">
                        <ChevronRight size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Restart session */}
              <button
                onClick={handleReset}
                className="w-full h-11 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-300 font-medium text-sm transition-colors cursor-pointer border border-slate-250/50 dark:border-slate-800 flex items-center justify-center gap-1"
              >
                Start New Coaching Preparation Session
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
