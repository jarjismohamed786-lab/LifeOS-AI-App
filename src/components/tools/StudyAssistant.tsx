/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { UserProfile, StudyMaterial } from '../../types';
import { Sparkles, ArrowLeft, BookOpen, FileText, CheckCircle, HelpCircle, RotateCw, RefreshCw, Check, X, Bookmark } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface StudyAssistantProps {
  onBack: () => void;
  userProfile: UserProfile;
  onUseCredits: () => boolean;
  onSaveHistory: (title: string, subtitle: string, contents: any) => Promise<void>;
}

export default function StudyAssistant({ onBack, userProfile, onUseCredits, onSaveHistory }: StudyAssistantProps) {
  const [taskType, setTaskType] = useState<'summary' | 'quiz' | 'flashcards'>('summary');
  const [topicTitle, setTopicTitle] = useState('');
  const [textContent, setTextContent] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [resultMaterial, setResultMaterial] = useState<StudyMaterial | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Quiz-specific playing state
  const [quizScores, setQuizScores] = useState<number[]>([]); // indexes of answers Chosen
  const [submittedQuiz, setSubmittedQuiz] = useState(false);

  // Flashcards active slider
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const handleStudyBuild = async () => {
    if (!topicTitle.trim() || !textContent.trim()) {
      setErrorMessage('Please type a Title and provide study Content Notes.');
      return;
    }

    if (textContent.length < 50) {
      setErrorMessage('Please paste at least 50 characters of lecture text for high-quality outcomes.');
      return;
    }

    // Spend usage units
    const allowed = onUseCredits();
    if (!allowed) return;

    setIsLoading(true);
    setErrorMessage(null);
    setResultMaterial(null);
    setQuizScores([]);
    setSubmittedQuiz(false);
    setActiveCardIndex(0);
    setIsFlipped(false);

    try {
      const response = await fetch('/api/ai/study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskType,
          topicTitle,
          textContent
        }),
      });

      if (!response.ok) throw new Error('Query request failed.');
      const data = await response.json();

      if (data.error) throw new Error(data.error);

      const generated: StudyMaterial = {
        id: 'std_' + Math.random().toString(36).substring(2, 9),
        title: topicTitle,
        type: taskType,
        source_name: 'AI Pocket Study Assistant',
        summary_content: data.summary_content,
        quiz_questions: data.quiz_questions,
        flashcards: data.flashcards,
        created_at: new Date().toISOString()
      };

      setResultMaterial(generated);
      await onSaveHistory(
        `${generated.title} (${taskType.toUpperCase()})`,
        `Study assistant resource generated.`,
        generated
      );
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Error formulating study resources.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectOption = (qIdx: number, optionIdx: number) => {
    if (submittedQuiz) return;
    const next = [...quizScores];
    next[qIdx] = optionIdx;
    setQuizScores(next);
  };

  const calculateQuizScore = () => {
    if (!resultMaterial?.quiz_questions) return 0;
    let correct = 0;
    resultMaterial.quiz_questions.forEach((q, i) => {
      if (quizScores[i] === q.correct_index) correct++;
    });
    return correct;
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
        <h1 className="font-display font-semibold text-slate-800 dark:text-white text-md">AI Study Assistant</h1>
        <div className="w-8"></div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {errorMessage && (
          <div className="p-3 text-sm text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-950/40 rounded-xl border border-red-200/40">
            {errorMessage}
          </div>
        )}

        <AnimatePresence mode="wait">
          {!resultMaterial ? (
            // Form Selection Controls Setup State
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6 pb-20"
            >
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 space-y-4">
                <div className="flex items-center gap-1.5 font-display font-semibold text-sm text-slate-800 dark:text-white pb-1 border-b border-light">
                  <BookOpen size={16} className="text-emerald-500" />
                  Select study tool type
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(['summary', 'quiz', 'flashcards'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTaskType(t)}
                      className={`py-2 text-xs font-semibold rounded-xl border cursor-pointer capitalize transition-all ${
                        taskType === t
                          ? 'border-emerald-500 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400'
                          : 'border-slate-150 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-500'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Study Topic / Course Title</label>
                    <input
                      type="text"
                      value={topicTitle}
                      onChange={(e) => setTopicTitle(e.target.value)}
                      placeholder="e.g., Photosynthesis Bio 101, Marketing Strategy"
                      className="w-full text-sm px-3 py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Lecture Text Notes / Source Extract Data</label>
                    <textarea
                      value={textContent}
                      onChange={(e) => setTextContent(e.target.value)}
                      placeholder="Paste textbook outlines, homework notes, or lecture transcripts here..."
                      rows={8}
                      className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white min-h-[140px]"
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons trigger */}
              <button
                onClick={handleStudyBuild}
                disabled={isLoading}
                className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-150 text-white rounded-xl font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow shadow-emerald-500/10 active:scale-98"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
                    Synthesizing Lectures & Keycards...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Generate Study Material
                  </>
                )}
              </button>
            </motion.div>
          ) : (
            // Results State Display
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6 pb-20"
            >
              {/* Back controls tab */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-display font-semibold text-emerald-600 capitalize">
                  {taskType} Generated Successfully!
                </span>
                <button
                  onClick={() => setResultMaterial(null)}
                  className="text-xs text-slate-505 flex items-center gap-1 hover:text-emerald-500"
                >
                  <RefreshCw size={12} /> New Builder
                </button>
              </div>

              {/* Tool Render: 1. SUMMARY */}
              {taskType === 'summary' && resultMaterial.summary_content && (
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl space-y-4 max-w-full font-sans leading-relaxed text-slate-750 text-sm">
                  <div className="text-sm font-semibold border-b pb-2 flex items-center gap-1.5 text-slate-800 dark:text-white">
                    <FileText size={16} className="text-emerald-500" />
                    Summary Sheets: {topicTitle}
                  </div>
                  
                  {/* Clean readable pre-formatted line summaries */}
                  <div className="whitespace-pre-wrap font-light text-slate-600 dark:text-slate-300 text-xs space-y-2">
                    {resultMaterial.summary_content}
                  </div>
                </div>
              )}

              {/* Tool Render: 2. QUIZ GAME */}
              {taskType === 'quiz' && resultMaterial.quiz_questions && (
                <div className="space-y-5">
                  <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-2xl">
                    <span className="text-[10px] uppercase text-slate-400 font-semibold tracking-wider flex items-center gap-1">
                      <HelpCircle size={12} className="text-emerald-500" /> Challenger Multiple Choice Quiz
                    </span>
                    <h3 className="font-display font-bold text-sm text-slate-800 dark:text-white mt-1 capitalize">
                      {topicTitle} Core Test
                    </h3>
                  </div>

                  <div className="space-y-4">
                    {resultMaterial.quiz_questions.map((q, qIdx) => (
                      <div key={qIdx} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-2xl space-y-3 relative">
                        <span className="text-[9px] font-mono text-slate-405 font-medium block">QUESTION {qIdx + 1}</span>
                        <p className="font-display font-medium text-xs text-slate-800 dark:text-white leading-normal">
                          {q.question}
                        </p>

                        <div className="space-y-1.5 pt-1">
                          {q.options.map((opt, oIdx) => {
                            const isSelected = quizScores[qIdx] === oIdx;
                            const isCorrect = q.correct_index === oIdx;

                            let btnStyle = 'border-slate-150 dark:border-slate-800 text-slate-600 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-950/40';
                            if (isSelected) {
                              if (submittedQuiz) {
                                btnStyle = isCorrect
                                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold shadow'
                                  : 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400 font-semibold';
                              } else {
                                btnStyle = 'border-emerald-500 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 font-semibold';
                              }
                            } else if (submittedQuiz && isCorrect) {
                              // Highlight correct option if user missed it
                              btnStyle = 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold';
                            }

                            return (
                              <button
                                key={oIdx}
                                onClick={() => handleSelectOption(qIdx, oIdx)}
                                className={`w-full flex items-center justify-between text-left text-xs px-3 py-2 border rounded-xl transition-all cursor-pointer ${btnStyle}`}
                              >
                                <span>{opt}</span>
                                {submittedQuiz && isCorrect && <Check size={14} className="text-emerald-500 shrink-0 ml-1" />}
                                {submittedQuiz && isSelected && !isCorrect && <X size={14} className="text-rose-500 shrink-0 ml-1" />}
                              </button>
                            );
                          })}
                        </div>

                        {/* Detailed explanation item */}
                        {submittedQuiz && (
                          <motion.div
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-emerald-500/5 dark:bg-emerald-950/20 p-3 rounded-xl border border-emerald-500/10 text-[10px] text-slate-505 leading-relaxed"
                          >
                            <span className="font-semibold block text-emerald-600 dark:text-emerald-400 mb-0.5">Explanation Insights</span>
                            {q.explanation}
                          </motion.div>
                        )}
                      </div>
                    ))}
                  </div>

                  {submittedQuiz ? (
                    // Score Card Display
                    <div className="bg-emerald-500/10 p-5 border border-emerald-500/20 rounded-2xl text-center space-y-2">
                      <span className="text-emerald-600 font-medium text-xs font-display">Test Quiz Complete!</span>
                      <h4 className="text-xl font-bold font-sans text-slate-800 dark:text-white">
                        Accuracy score: {calculateQuizScore()} of {resultMaterial.quiz_questions.length} correct
                      </h4>
                      <p className="text-[11px] text-slate-600 leading-relaxed font-light">
                        Review individual explanation breakdowns to master conceptual gaps!
                      </p>
                    </div>
                  ) : (
                    <button
                      onClick={() => setSubmittedQuiz(true)}
                      disabled={quizScores.length < resultMaterial.quiz_questions.length}
                      className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-150 text-white font-medium text-sm rounded-xl cursor-pointer shadow transition-all active:scale-98 flex items-center justify-center gap-1"
                    >
                      Verify Quiz Submissions
                    </button>
                  )}
                </div>
              )}

              {/* Tool Render: 3. FLASHCARDS */}
              {taskType === 'flashcards' && resultMaterial.flashcards && (
                <div className="space-y-6">
                  {/* Progress Header */}
                  <div className="text-center font-display text-[11px] text-slate-500 italic">
                    Card {activeCardIndex + 1} of {resultMaterial.flashcards.length} • Tap Card to Flip
                  </div>

                  {/* Active Card Flip Canvas */}
                  <div className="flex justify-center py-2">
                    <motion.div
                      style={{ perspective: 1000 }}
                      className="w-full max-w-sm h-64 cursor-pointer"
                      onClick={() => setIsFlipped(!isFlipped)}
                    >
                      <motion.div
                        animate={{ rotateY: isFlipped ? 180 : 0 }}
                        transition={{ duration: 0.4 }}
                        style={{ transformStyle: 'preserve-3d' }}
                        className="w-full h-full relative"
                      >
                        {/* Front Side Card */}
                        <div
                          style={{ backfaceVisibility: 'hidden' }}
                          className="absolute inset-0 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between shadow-sm"
                        >
                          <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase tracking-widest font-mono">
                            <span>Concept study deck</span>
                            <Bookmark size={12} className="text-emerald-500" />
                          </div>
                          <div className="flex-1 flex items-center justify-center text-center">
                            <p className="font-display font-medium text-sm text-slate-800 dark:text-white leading-normal px-2">
                              {resultMaterial.flashcards[activeCardIndex].front}
                            </p>
                          </div>
                          <div className="text-center text-[10px] font-sans text-emerald-500 flex items-center justify-center gap-1 font-medium">
                            <RotateCw size={10} /> Active recall query
                          </div>
                        </div>

                        {/* Back Side Card */}
                        <div
                          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                          className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-emerald-500/10 dark:from-emerald-950/20 dark:to-emerald-900/10 border border-emerald-500/20 rounded-3xl p-6 flex flex-col justify-between shadow-sm"
                        >
                          <div className="flex justify-between items-center text-[10px] text-emerald-600 dark:text-emerald-400 uppercase tracking-widest font-mono font-medium">
                            <span>Answer definition</span>
                            <Bookmark size={12} className="fill-emerald-500 text-emerald-500" />
                          </div>
                          <div className="flex-1 flex items-center justify-center text-center">
                            <p className="font-sans text-xs text-slate-700 dark:text-slate-300 leading-relaxed px-2 font-light">
                              {resultMaterial.flashcards[activeCardIndex].back}
                            </p>
                          </div>
                          <div className="text-center text-[10px] font-sans text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1 font-bold">
                            <CheckCircle size={10} /> Target memorized
                          </div>
                        </div>
                      </motion.div>
                    </motion.div>
                  </div>

                  {/* Slider Control buttons */}
                  <div className="flex gap-2 max-w-xs mx-auto">
                    <button
                      onClick={() => {
                        setActiveCardIndex(prev => Math.max(0, prev - 1));
                        setIsFlipped(false);
                      }}
                      disabled={activeCardIndex === 0}
                      className="flex-1 h-10 border border-slate-150 dark:border-slate-850 hover:bg-slate-100 disabled:opacity-40 text-slate-500 rounded-xl cursor-pointer text-xs font-medium transition-colors"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => {
                        setActiveCardIndex(prev => Math.min(resultMaterial.flashcards!.length - 1, prev + 1));
                        setIsFlipped(false);
                      }}
                      disabled={activeCardIndex === resultMaterial.flashcards.length - 1}
                      className="flex-1 h-10 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white rounded-xl cursor-pointer text-xs font-medium transition shadow"
                    >
                      Next Card
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
