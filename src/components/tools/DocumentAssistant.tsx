/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { UserProfile } from '../../types';
import { ArrowLeft, Sparkles, FileText, Upload, CheckCircle, Info, ChevronRight, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DocumentAssistantProps {
  onBack: () => void;
  userProfile: UserProfile;
  onUseCredits: () => boolean;
  onSaveHistory: (title: string, subtitle: string, contents: any) => Promise<void>;
}

const SAMPLE_DOCUMENTS = [
  {
    name: 'Employment Contract Draft.txt',
    title: 'Offer Letter - Senior Product Architect',
    content: 'This contract outlines employment details for the Senior Product Architect role starting September 1st, 2026. Compensation is $160,000 annually paid bi-weekly. Standard benefits include 4 weeks of paid annual vacation leave, health insurance premium coverage, and a fitness stipend. The employee commits to completing onboarding reviews in Week 1, submitting a monthly goals report, and respecting intellectual property confidentiality agreements. Under section 4.2 of termination clauses, a 30-day notice is mandatory by either party.'
  },
  {
    name: 'Q3 Financial Review Proposals.txt',
    title: 'Q3 Financial Revenue Planning Summary',
    content: 'Our revenue Q3 goal targets $2.4M in recurring SaaS licensing pipelines. Customer churn ratios decreased by 1.8% over previous review spans, while average enterprise contract price increased to $45K. Immediate cost centers include database infrastructure scaling and regional AWS storage. Key recommendations: migrate 4 low-usage development databases to scale-to-zero options to reduce costs under the $20,000 allowance, invest in targeted partner marketing campaigns, and review billing pipelines to ensure standard security compliance.'
  }
];

export default function DocumentAssistant({ onBack, userProfile, onUseCredits, onSaveHistory }: DocumentAssistantProps) {
  const [fileName, setFileName] = useState('');
  const [textContent, setTextContent] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Checks for actionable items checked
  const [checkedActions, setCheckedActions] = useState<boolean[]>([]);

  const handleDocumentAnalyze = async () => {
    if (!textContent.trim()) {
      setErrorMessage('Please paste document text or select a classic preset below.');
      return;
    }

    // Spend credits
    const allowed = onUseCredits();
    if (!allowed) return;

    setIsLoading(true);
    setErrorMessage(null);
    setResults(null);
    setCheckedActions([]);

    try {
      const response = await fetch('/api/ai/document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: textContent,
          fileName: fileName || 'Uploaded_document.txt'
        }),
      });

      if (!response.ok) throw new Error('Document analytics interface returned failure.');
      const data = await response.json();

      if (data.error) throw new Error(data.error);

      setResults(data);
      if (data.actionItems) {
        setCheckedActions(new Array(data.actionItems.length).fill(false));
      }

      await onSaveHistory(
        `Doc Audit: ${fileName || 'unnamed.txt'}`,
        `Extracted key summary & action logs`,
        data
      );
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Error occurred during Document extraction.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadPreset = (preset: typeof SAMPLE_DOCUMENTS[0]) => {
    setFileName(preset.name);
    setTextContent(preset.content);
    setErrorMessage(null);
  };

  const handleToggleCheck = (idx: number) => {
    const next = [...checkedActions];
    next[idx] = !next[idx];
    setCheckedActions(next);
  };

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setFileName(file.name);
      
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setTextContent(event.target.result as string);
        }
      };
      reader.readAsText(file);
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
        <h1 className="font-display font-semibold text-slate-800 dark:text-white text-md">AI Document Auditor</h1>
        <div className="w-8"></div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {errorMessage && (
          <div className="p-3 text-sm text-red-650 bg-red-50 dark:text-red-450 dark:bg-red-950/40 rounded-xl border border-red-200/40">
            {errorMessage}
          </div>
        )}

        <AnimatePresence mode="wait">
          {!results ? (
            // Upload Controls setup state
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6 pb-20"
            >
              {/* Drag Area */}
              <div 
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleFileDrop}
                className="bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-3 cursor-pointer"
              >
                <div className="w-12 h-12 bg-emerald-500/5 hover:bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto text-emerald-500 transition-colors">
                  <Upload size={20} />
                </div>
                <div>
                  <h3 className="font-display font-medium text-xs text-slate-800 dark:text-slate-250">Drag & Drop Document Here</h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Supports text and draft files (.txt, .md, contract copies)</span>
                </div>
              </div>

              {/* Paste Block */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-805 rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-center text-xs font-semibold pb-1 border-b">
                  <span>Manual Document Paste</span>
                  <span className="text-[10px] font-mono font-normal text-slate-400">{fileName || 'raw_text_data.txt'}</span>
                </div>
                <textarea
                  value={textContent}
                  onChange={(e) => {
                    setTextContent(e.target.value);
                    if (!fileName) setFileName('Manual_Paste.txt');
                  }}
                  placeholder="Paste legal papers, SaaS summaries, proposals, or work logs text here to audit..."
                  rows={5}
                  className="w-full text-xs bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-white p-2 border border-light dark:border-slate-800 rounded-xl focus:outline-none resize-none"
                />
              </div>

              {/* Sample Presets */}
              <div className="space-y-2">
                <span className="text-xs text-slate-400 font-medium block">Test with Sample Presets:</span>
                <div className="space-y-2">
                  {SAMPLE_DOCUMENTS.map((doc, idx) => (
                    <button
                      key={idx}
                      onClick={() => loadPreset(doc)}
                      className="w-full flex items-center justify-between text-left p-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 hover:border-emerald-500 rounded-xl transition-all cursor-pointer shadow-xs active:scale-99"
                    >
                      <div>
                        <h4 className="text-xs font-semibold text-slate-800 dark:text-white flex items-center gap-1">
                          <FileText size={13} className="text-emerald-500" />
                          {doc.title}
                        </h4>
                        <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">{doc.name}</span>
                      </div>
                      <ChevronRight size={14} className="text-slate-400" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Trigger */}
              <button
                onClick={handleDocumentAnalyze}
                disabled={isLoading}
                className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-150 text-white rounded-xl font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition shadow hover:shadow-md"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
                    Extracting Key Insights & Risks...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Analyze & Audit Document
                  </>
                )}
              </button>
            </motion.div>
          ) : (
            // Results Panel Block State
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-5 pb-20"
            >
              {/* Back selector control */}
              <div className="flex justify-between items-center text-xs">
                <span className="font-display font-medium text-emerald-600 uppercase">Audit Sheet Complete</span>
                <button onClick={() => setResults(null)} className="font-medium hover:text-emerald-500">Analyze New File</button>
              </div>

              {/* File Title Header */}
              <div className="bg-emerald-500/10 dark:bg-emerald-950/20 p-4 border border-emerald-500/20 rounded-2xl">
                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <FileText size={16} />
                  <span className="font-display font-bold text-sm tracking-wide">Analysis: {fileName}</span>
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 font-mono">Length: {textContent.length} letters</span>
              </div>

              {/* 1. Concise Summary */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 space-y-2 show-sm">
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Executive Summary</span>
                <p className="text-xs text-slate-700 dark:text-slate-300 font-light leading-relaxed">
                  {results.summary}
                </p>
              </div>

              {/* 2. Takeaway Key points */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 space-y-3 show-sm">
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Key Extraction Takeaways</span>
                <div className="space-y-2">
                  {results.keyPoints?.map((p: string, i: number) => (
                    <div key={i} className="flex gap-2 text-xs text-slate-600 dark:text-slate-350">
                      <ChevronRight size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                      <span className="font-light leading-relaxed">{p}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Checkable Action items */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-805 rounded-2xl p-4 space-y-3 show-sm">
                <span className="text-[10px] text-slate-404 font-semibold uppercase tracking-wider block">Action Items Checklist</span>
                <p className="text-[11px] text-slate-400 block pb-1 border-b">Check progress tasks directly to organize your study/work flows:</p>
                <div className="space-y-2">
                  {results.actionItems?.map((act: string, idx: number) => {
                    const isChecked = checkedActions[idx];
                    return (
                      <button
                        key={idx}
                        onClick={() => handleToggleCheck(idx)}
                        className="w-full flex gap-3 text-left items-start cursor-pointer group"
                      >
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                          isChecked
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-slate-200 group-hover:border-emerald-500'
                        }`}>
                          {isChecked && <Check size={12} />}
                        </div>
                        <span className={`text-xs transition-all ${
                          isChecked 
                            ? 'text-slate-400 line-through' 
                            : 'text-slate-705 dark:text-slate-300'
                        }`}>
                          {act}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
