/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { UserProfile, EmailDraft } from '../../types';
import { ArrowLeft, Sparkles, Send, Copy, Check, Info, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface EmailWriterProps {
  onBack: () => void;
  userProfile: UserProfile;
  onUseCredits: () => boolean;
  onSaveHistory: (title: string, subtitle: string, contents: any) => Promise<void>;
}

export default function EmailWriter({ onBack, userProfile, onUseCredits, onSaveHistory }: EmailWriterProps) {
  const [recipient, setRecipient] = useState('');
  const [context, setContext] = useState('');
  const [tone, setTone] = useState<'professional' | 'warm' | 'assertive' | 'elegant' | 'persuasive'>('professional');

  const [isLoading, setIsLoading] = useState(false);
  const [draft, setDraft] = useState<EmailDraft | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  const handleDraftEmail = async () => {
    if (!context.trim()) {
      setErrorMessage('Please describe the context/purpose of your email.');
      return;
    }

    // Credits checking
    const allowed = onUseCredits();
    if (!allowed) return;

    setIsLoading(true);
    setErrorMessage(null);
    setDraft(null);
    setIsCopied(false);

    try {
      const response = await fetch('/api/ai/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          purpose: context.slice(0, 40) + '...',
          context,
          tone,
          recipient
        }),
      });

      if (!response.ok) throw new Error('Query request failed.');
      const data = await response.json();

      if (data.error) throw new Error(data.error);

      const generated: EmailDraft = {
        id: 'eml_' + Math.random().toString(36).substring(2, 9),
        subject: data.subject || 'Follow-up Email',
        body: data.body || '',
        tone,
        purpose: context,
        created_at: new Date().toISOString()
      };

      setDraft(generated);
      await onSaveHistory(
        `Email: ${generated.subject}`,
        `Draft generated to ${recipient || 'Contact'} (${tone})`,
        generated
      );
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Error formulating professional email draft.');
    } finally {
      setIsLoading(false);
    }
  };

  const copyEmail = () => {
    if (!draft) return;
    navigator.clipboard.writeText(`${draft.subject}\n\n${draft.body}`);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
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
        <h1 className="font-display font-semibold text-slate-800 dark:text-white text-md">AI Email Writer</h1>
        <div className="w-8"></div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {errorMessage && (
          <div className="p-3 text-sm text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-950/40 rounded-xl border border-red-200/40">
            {errorMessage}
          </div>
        )}

        <AnimatePresence mode="wait">
          {!draft ? (
            // Draft Setup State
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6 pb-20"
            >
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 space-y-4">
                <div className="flex items-center gap-1.5 font-display font-semibold text-sm text-slate-800 dark:text-white pb-1 border-b border-light">
                  <FileText size={16} className="text-emerald-500" />
                  Email context setup
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Recipient Name / Role</label>
                    <input
                      type="text"
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                      placeholder="e.g., HR Manager, Marketing Partners, Dr. Aris"
                      className="w-full text-sm px-3 py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Purpose & Dynamic Context *</label>
                    <textarea
                      value={context}
                      onChange={(e) => setContext(e.target.value)}
                      placeholder="e.g., Request a leave of absence for 4 days starting Tuesday for familial urgent reasons. Assure full alignment of handovers with Sarah before leaving..."
                      rows={4}
                      className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1.5">Corporate Tone Accent</label>
                    <div className="flex flex-wrap gap-1.5">
                      {(['professional', 'warm', 'assertive', 'elegant', 'persuasive'] as const).map((t) => (
                        <button
                          key={t}
                          onClick={() => setTone(t)}
                          className={`text-xs px-3 py-1.5 border rounded-lg font-medium capitalize transition-all cursor-pointer ${
                            tone === t
                              ? 'border-emerald-500 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400'
                              : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={handleDraftEmail}
                disabled={isLoading}
                className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-150 text-white rounded-xl font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow shadow-emerald-500/10 active:scale-98"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
                    Composing Professional Draft...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Synthesize Professional Email
                  </>
                )}
              </button>
            </motion.div>
          ) : (
            // Output Draft display State
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6 pb-20"
            >
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
                {/* Subject block */}
                <div className="border-b border-slate-100 dark:border-slate-850 pb-3">
                  <span className="text-[10px] uppercase text-slate-400 font-semibold tracking-wider">Subject Line</span>
                  <h3 className="font-display font-bold text-sm text-slate-800 dark:text-white mt-0.5">
                    {draft.subject}
                  </h3>
                </div>

                {/* Email Draft body */}
                <div>
                  <span className="text-[10px] uppercase text-slate-400 font-semibold tracking-wider block mb-2">Message Body</span>
                  <div className="whitespace-pre-wrap font-sans text-xs font-light text-slate-600 dark:text-slate-350 leading-relaxed bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-light/10">
                    {draft.body}
                  </div>
                </div>
              </div>

              {/* Utility action columns */}
              <div className="flex gap-2">
                <button
                  onClick={() => setDraft(null)}
                  className="flex-1 h-10 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-300 font-medium text-xs flex items-center justify-center gap-1 cursor-pointer transition-colors border border-slate-200/50 dark:border-slate-800"
                >
                  Draft Another
                </button>
                <button
                  onClick={copyEmail}
                  className="flex-1 h-10 bg-emerald-500 hover:bg-emerald-600 rounded-xl text-white font-medium text-xs flex items-center justify-center gap-1.5 cursor-pointer transition shadow"
                >
                  {isCopied ? (
                    <>
                      <Check size={14} /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy size={13} /> Copy to Clipboard
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
