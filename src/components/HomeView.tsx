/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { UserProfile, HistoryItem, AIDailySuggestion, Task } from '../types';
import { Search, Sparkles, BookOpen, FileText, Send, MessageSquare, History, User, Goal, CalendarClock, ChevronRight, Briefcase, Zap, Trophy, ClipboardCheck, Heart } from 'lucide-react';
import { motion } from 'motion/react';
import BreathingModal from './BreathingModal';

interface HomeViewProps {
  userProfile: UserProfile;
  recentHistory: HistoryItem[];
  activeTasks: Task[];
  onLaunchTool: (toolName: 'resume' | 'interview' | 'study' | 'email' | 'english' | 'document' | 'lifecoach') => void;
  onAddTaskFromAI: (title: string, category: 'work' | 'study' | 'personal' | 'career') => void;
  onNavigateTab: (tabIdx: number) => void;
  onRefreshSuggestions?: () => void;
}

export default function HomeView({
  userProfile,
  recentHistory,
  activeTasks,
  onLaunchTool,
  onAddTaskFromAI,
  onNavigateTab,
}: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [aiSuggestion, setAiSuggestion] = useState<AIDailySuggestion | null>(null);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [addedTasks, setAddedTasks] = useState<Record<string, boolean>>({});
  const [isBreathingOpen, setIsBreathingOpen] = useState(false);

  useEffect(() => {
    // Fetch personalized daily suggestion from backend API
    const loadSuggestions = async () => {
      setLoadingSuggestions(true);
      try {
        const response = await fetch('/api/ai/daily-suggestions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: userProfile.full_name,
            careerField: userProfile.subscription_status === 'premium' ? 'Advanced Careers & Leadership' : 'General Professional Growth'
          })
        });
        if (response.ok) {
          const data = await response.json();
          setAiSuggestion(data);
        } else {
          throw new Error('Suggestions fetch failed');
        }
      } catch (err) {
        console.warn('Daily suggestions fallback used:', err);
        // Clean fallback defaults
        setAiSuggestion({
          tagline: 'Unlock Massive Productivity Potential',
          quote: 'The secret of getting ahead is getting started. — Mark Twain',
          focus: 'Carve out exactly 15 minutes today to practice elevator pitches and core HR communication models.',
          tasks_suggested: [
            'Simulate an HR Mock Interview session',
            'Optimize your primary ATS resume keywords'
          ]
        });
      } finally {
        setLoadingSuggestions(false);
      }
    };

    loadSuggestions();
  }, [userProfile]);

  const TOOLS = [
    { id: 'lifecoach' as const, name: 'AI Life Coach', desc: 'Reflect and design habits', icon: <Heart className="text-emerald-500" /> },
    { id: 'resume' as const, name: 'AI Resume Builder', desc: 'ATS Keyword Optimizer', icon: <FileText className="text-emerald-500" /> },
    { id: 'interview' as const, name: 'Interview Coach', desc: 'Interactive HR & Coding', icon: <MessageSquare className="text-emerald-500" /> },
    { id: 'study' as const, name: 'Study Assistant', desc: 'Summarizer, flashcards & quiz', icon: <BookOpen className="text-emerald-500" /> },
    { id: 'email' as const, name: 'AI Email Writer', desc: 'Craft professional communication', icon: <Send className="text-emerald-500" /> },
    { id: 'english' as const, name: 'English Coach', desc: 'Grammar review & accent training', icon: <GraduateIcon /> },
    { id: 'document' as const, name: 'Document Assistant', desc: 'Audit PDFs & extraction logs', icon: <Briefcase className="text-emerald-500" /> },
  ];

  const filteredTools = TOOLS.filter(t => 
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddSuggestedTask = (taskText: string) => {
    if (addedTasks[taskText]) return;
    onAddTaskFromAI(taskText, 'career');
    setAddedTasks(prev => ({ ...prev, [taskText]: true }));
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50 dark:bg-slate-950 pb-20 font-sans select-none">
      {/* Dynamic personalised Greeting Banner */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest block font-mono">Mobile Workspace</span>
          <h1 className="font-display font-bold text-lg text-slate-800 dark:text-white mt-0.5">
            Hi, {userProfile.full_name || 'Aspirant'} 👋
          </h1>
        </div>
        <div 
          onClick={() => onNavigateTab(4)}
          className="w-10 h-10 border dark:border-slate-800 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors shadow-xs hover:border-emerald-500 shrink-0 cursor-pointer"
        >
          <User size={18} />
        </div>
      </div>

      {/* Modern Compact Search bar */}
      <div className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search AI features and tool systems..."
          className="w-full text-xs font-light pl-9 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white rounded-2xl shadow-xs focus:ring-1 focus:ring-emerald-500/30"
        />
        <Search size={14} className="text-slate-400 absolute left-3.5 top-3.5" />
      </div>

      {/* Credit limits widget */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3.5 rounded-2xl flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-orange-500/5 dark:bg-orange-950/20 flex items-center justify-center text-orange-500 shrink-0">
            <Zap size={15} />
          </div>
          <div>
            <span className="text-[10px] font-mono text-slate-400">Available Daily AI Requests</span>
            <p className="text-xs font-semibold text-slate-800 dark:text-white mt-0.5 capitalize">
              {userProfile.subscription_status === 'premium' ? 'Unlimited Premium Plan' : `${5 - userProfile.daily_ai_usage} of 5 free edits remaining`}
            </p>
          </div>
        </div>
        {userProfile.subscription_status === 'free' && (
          <button 
            onClick={() => onNavigateTab(4)}
            className="text-[10px] font-medium font-sans px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg cursor-pointer transition shadow hover:shadow-md"
          >
            Go Elite
          </button>
        )}
      </div>

      {/* Somatic Breathing Mindful Card */}
      <div className="bg-slate-50 dark:bg-slate-900/40 border border-emerald-500/15 p-4 rounded-3xl flex items-center justify-between shadow-xs relative overflow-hidden group">
        <div className="absolute -right-6 -bottom-6 w-20 h-20 bg-emerald-500/5 dark:bg-emerald-500/10 rounded-full blur-xl group-hover:scale-150 transition-transform duration-500" />
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-500 shrink-0 relative">
            <Heart size={16} className="fill-emerald-500/25 animate-pulse text-emerald-500" />
          </div>
          <div>
            <span className="text-[8px] font-mono font-bold text-emerald-500 dark:text-emerald-400 uppercase tracking-widest block">Wellness Somatics</span>
            <h3 className="font-display font-bold text-xs text-slate-805 dark:text-white mt-0.5">Mindful Box Breathing</h3>
            <p className="text-[10px] text-slate-400 font-light">Reduce daily cortisol in exactly 1-5 minutes</p>
          </div>
        </div>
        <button
          onClick={() => setIsBreathingOpen(true)}
          className="px-3 h-8.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-[10px] font-bold cursor-pointer transition shadow hover:shadow-md flex items-center gap-1.5 shrink-0 relative z-10"
        >
          <Sparkles size={11} /> Start Alignment
        </button>
      </div>

      {/* Daily Suggestions Card (Gemini AI feedback loop) */}
      <div className="bg-gradient-to-br from-slate-900 to-emerald-950 border border-emerald-500/10 text-white p-5 rounded-3xl relative overflow-hidden shadow-md">
        <div className="absolute top-2 right-2 p-1.5 bg-white/5 rounded-full text-emerald-400">
          <Sparkles size={14} className="animate-pulse" />
        </div>

        {loadingSuggestions || !aiSuggestion ? (
          <div className="py-6 flex flex-col items-center justify-center space-y-2">
            <div className="w-5 h-5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-[10px] text-slate-400">AI Daily Alignment loading...</span>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1">
              <span className="text-[9px] text-emerald-400 font-mono font-medium uppercase tracking-widest">Daily Suggestion Insight</span>
              <h3 className="font-display font-medium text-xs leading-normal">"{aiSuggestion.tagline}"</h3>
              <p className="text-[10px] text-slate-400 font-serif italic mt-1 font-light">
                {aiSuggestion.quote}
              </p>
            </div>

            <div className="border-t border-white/5 pt-3 space-y-2">
              <span className="text-[9px] text-zinc-400 uppercase font-bold">Focus objective of the day</span>
              <p className="text-[11px] text-slate-300 font-light leading-normal">
                {aiSuggestion.focus}
              </p>
            </div>

            {/* Suggested Planner Add-on Actions */}
            <div className="border-t border-white/5 pt-3 space-y-2">
              <span className="text-[9px] text-zinc-405 uppercase font-bold block">Integrate suggestions with Planner:</span>
              <div className="space-y-1.5">
                {aiSuggestion.tasks_suggested?.map((itemText, i) => (
                  <button
                    key={i}
                    onClick={() => handleAddSuggestedTask(itemText)}
                    className="w-full flex items-center justify-between text-left px-2.5 py-1.5 bg-white/5 hover:bg-white/10 rounded-xl transition text-[10px] cursor-pointer"
                  >
                    <span className="truncate">{itemText}</span>
                    {addedTasks[itemText] ? (
                      <span className="text-emerald-400 font-medium">Added ✓</span>
                    ) : (
                      <span className="text-zinc-400 shrink-0 select-none">Add +</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* AI Tool Grid Launchers */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="font-display font-bold text-sm text-slate-800 dark:text-white">AI Tools</h2>
          <button onClick={() => onNavigateTab(1)} className="text-xs font-medium text-emerald-500 hover:text-emerald-600 flex items-center gap-0.5">
            View All <ChevronRight size={12} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 pb-4">
          {filteredTools.slice(0, 4).map((tool) => (
            <div
              key={tool.id}
              onClick={() => onLaunchTool(tool.id)}
              className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3.5 rounded-2xl flex flex-col justify-between h-28 hover:border-emerald-500 transition-colors cursor-pointer shadow-xs active:scale-97"
            >
              <div className="w-7 h-7 bg-emerald-500/5 hover:bg-emerald-500/10 rounded-xl flex items-center justify-center shrink-0">
                {tool.icon}
              </div>
              <div>
                <h4 className="font-display font-semibold text-[11px] text-slate-800 dark:text-white">
                  {tool.name}
                </h4>
                <p className="text-[9px] text-slate-400 font-light truncate mt-0.5">
                  {tool.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent history activity timeline logs */}
      {recentHistory.length > 0 && (
        <div className="space-y-3 pb-8 font-sans">
          <div className="flex justify-between items-center">
            <h2 className="font-display font-bold text-sm text-slate-800 dark:text-white">Recent AI Operations</h2>
            <button onClick={() => onNavigateTab(3)} className="text-xs font-medium text-emerald-500 hover:text-emerald-600 flex items-center gap-0.5">
              History <ChevronRight size={12} />
            </button>
          </div>

          <div className="space-y-2">
            {recentHistory.slice(0, 2).map((item) => (
              <div
                key={item.id}
                onClick={() => onNavigateTab(3)}
                className="w-full flex items-center justify-between p-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl cursor-pointer"
              >
                <div className="flex gap-2.5 items-center truncate">
                  <div className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-850 flex items-center justify-center text-emerald-500 shrink-0">
                    <History size={12} />
                  </div>
                  <div className="truncate">
                    <h4 className="text-xs font-semibold text-slate-850 dark:text-white truncate">{item.title}</h4>
                    <span className="text-[9px] text-slate-400 block mt-0.5">{item.subtitle}</span>
                  </div>
                </div>
                <ChevronRight size={12} className="text-slate-400" />
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Somatic Breathing Modal Portal overlay */}
      <BreathingModal
        isOpen={isBreathingOpen}
        onClose={() => setIsBreathingOpen(false)}
        onCompleteSession={(minutes) => {
          onAddTaskFromAI(`Balance: Completed ${minutes}m Tactical Box Breathing Alignment`, 'personal');
          setIsBreathingOpen(false);
        }}
      />
    </div>
  );
}

function GraduateIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500">
      <path d="M21.42 10.922a1 1 0 0 1-.019 1.838L12.83 16.18a2 2 0 0 1-1.66 0L2.6 12.76a1 1 0 0 1 0-1.838l8.57-3.418a2 2 0 0 1 1.66 0z" />
      <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5" />
    </svg>
  );
}
