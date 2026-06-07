/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FileText, MessageSquare, BookOpen, Send, Sparkles, Briefcase, ChevronRight, Heart } from 'lucide-react';

interface ToolsViewProps {
  onLaunchTool: (toolName: 'resume' | 'interview' | 'study' | 'email' | 'english' | 'document' | 'lifecoach') => void;
}

export default function ToolsView({ onLaunchTool }: ToolsViewProps) {
  const CATEGORIES = [
    {
      group: 'Life Balance & Alignment',
      items: [
        {
          id: 'lifecoach' as const,
          name: 'AI Life Coach & Reflector',
          desc: 'Reflect on personal dilemmas, somatic mindfulness, and convert healthy goals directly to active habits.',
          metric: 'Daily Wisdom',
          icon: <Heart className="text-emerald-500 shrink-0" />
        }
      ]
    },
    {
      group: 'Career & Growth Accelerator',
      items: [
        {
          id: 'resume' as const,
          name: 'AI Resume Builder',
          desc: 'Draft ATS-friendly resumes optimized globally and fine-tuned for customized company roles.',
          metric: 'ATS Booster',
          icon: <FileText className="text-emerald-500" />
        },
        {
          id: 'interview' as const,
          name: 'AI Interview Coach',
          desc: 'Simulate comprehensive technical and behavioral HR interviews with constructive response scores.',
          metric: 'Mock Audio Feedback',
          icon: <MessageSquare className="text-emerald-500" />
        }
      ]
    },
    {
      group: 'Workspace & Documents',
      items: [
        {
          id: 'document' as const,
          name: 'AI Document Auditor',
          desc: 'Audit corporate documents and parse PDF files for takeaways and checkboxes check action-items.',
          metric: 'Takeaway Scanner',
          icon: <Briefcase className="text-emerald-500" />
        },
        {
          id: 'email' as const,
          name: 'AI Email Compositor',
          desc: 'Author beautiful business-ready followups, proposals, or leave request drafts matching corporate tones.',
          metric: 'Email Drafting',
          icon: <Send className="text-emerald-500" />
        }
      ]
    },
    {
      group: 'Rapid Academic Learning',
      items: [
        {
          id: 'study' as const,
          name: 'AI Study Assistant',
          desc: 'Summarize text notes, formulate interactive challenges quizzes, and compile double-sided study layouts.',
          metric: 'Keycards & Challenge',
          icon: <BookOpen className="text-emerald-500" />
        },
        {
          id: 'english' as const,
          name: 'AI English Trainer',
          desc: 'Refine written sentences, explain grammar correction details, and unlock premium corporate dialogues.',
          metric: 'Grammar Trainer',
          icon: <GraduateIcon />
        }
      ]
    }
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50 dark:bg-slate-950 pb-20 font-sans select-none">
      {/* Tab Header title */}
      <div>
        <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest block font-mono">Dynamic Operations</span>
        <h2 className="font-display font-bold text-lg text-slate-800 dark:text-white mt-0.5">Integrations & Tools</h2>
      </div>

      <p className="text-xs text-slate-505 leading-relaxed font-light mt-1">
        All tools are securely proxied server-side via Gemini API cores to guarantee safety and professional performance.
      </p>

      {/* Categorized blocks list */}
      <div className="space-y-6">
        {CATEGORIES.map((cat, groupIdx) => (
          <div key={groupIdx} className="space-y-3">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {cat.group}
            </h3>
            
            <div className="space-y-3">
              {cat.items.map((tool) => (
                <div
                  key={tool.id}
                  onClick={() => onLaunchTool(tool.id)}
                  className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 flex gap-4 items-center justify-between hover:border-emerald-500 transition-colors cursor-pointer shadow-xs active:scale-99"
                >
                  <div className="flex gap-3 items-center truncate">
                    <div className="w-10 h-10 bg-emerald-500/5 hover:bg-emerald-500/10 rounded-2xl flex items-center justify-center shrink-0">
                      {tool.icon}
                    </div>
                    <div className="truncate space-y-0.5">
                      <h4 className="font-display font-semibold text-xs text-slate-800 dark:text-white">
                        {tool.name}
                      </h4>
                      <p className="text-[10px] text-slate-450 font-light truncate max-w-xs leading-normal">
                        {tool.desc}
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-slate-400 shrink-0 ml-1" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function GraduateIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500">
      <path d="M21.42 10.922a1 1 0 0 1-.019 1.838L12.83 16.18a2 2 0 0 1-1.66 0L2.6 12.76a1 1 0 0 1 0-1.838l8.57-3.418a2 2 0 0 1 1.66 0z" />
      <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5" />
    </svg>
  );
}
