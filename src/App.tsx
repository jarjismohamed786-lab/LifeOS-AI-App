/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { UserProfile, Task, HistoryItem } from './types';
import { dbService } from './dbService';

// Main views
import AuthView from './components/AuthView';
import HomeView from './components/HomeView';
import ToolsView from './components/ToolsView';
import PlannerView from './components/PlannerView';
import HistoryView from './components/HistoryView';
import ProfileView from './components/ProfileView';

// Sub tool screens
import ResumeBuilder from './components/tools/ResumeBuilder';
import InterviewCoach from './components/tools/InterviewCoach';
import StudyAssistant from './components/tools/StudyAssistant';
import EmailWriter from './components/tools/EmailWriter';
import EnglishCoach from './components/tools/EnglishCoach';
import DocumentAssistant from './components/tools/DocumentAssistant';
import LifeCoach from './components/tools/LifeCoach';

// Layout icons
import { Home, Sparkles, Goal, History as HistIcon, User, Moon, Sun, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  // Session states
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState(0); // 0: Home, 1: Tools, 2: Planner, 3: History, 4: Profile
  const [activeTool, setActiveTool] = useState<'resume' | 'interview' | 'study' | 'email' | 'english' | 'document' | 'lifecoach' | null>(null);

  // App metrics state
  const [tasksList, setTasksList] = useState<Task[]>([]);
  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);
  const [darkMode, setDarkMode] = useState(true);

  // Upgrade/Free Limit block alerts state
  const [showPaywallAlert, setShowPaywallAlert] = useState(false);

  // Load account on start or check localStorage session
  useEffect(() => {
    const checkSession = async () => {
      try {
        const cached = localStorage.getItem('ai_pocket_profile');
        if (cached) {
          const parsed = JSON.parse(cached);
          const fresh = await dbService.getProfile(parsed.id, parsed.email);
          setUserProfile(fresh);
          // Load app metrics
          await loadUserData(fresh.id);
        }
      } catch (e) {
        console.error('Session load fallback failed:', e);
      }
    };
    checkSession();
  }, []);

  const loadUserData = async (userId: string) => {
    try {
      const ts = await dbService.getTasks(userId);
      const hs = await dbService.getHistory(userId);
      setTasksList(ts);
      setHistoryList(hs);
    } catch (e) {
      console.error('Failed to load tasks and history lists:', e);
    }
  };

  // Auth Operations
  const handleSignIn = async (email: string) => {
    const profile = await dbService.signIn(email);
    setUserProfile(profile);
    await loadUserData(profile.id);
  };

  const handleSignUp = async (email: string, fullName: string) => {
    const profile = await dbService.signUp(email, fullName);
    setUserProfile(profile);
    await loadUserData(profile.id);
  };

  const handleSignOut = async () => {
    await dbService.signOut();
    setUserProfile(null);
    setActiveTool(null);
    setActiveTab(0);
  };

  const handleUpdateProfile = async (updated: UserProfile) => {
    const fresh = await dbService.updateProfile(updated);
    setUserProfile(fresh);
  };

  // Planner Operations
  const handleAddTask = async (
    title: string,
    category: 'work' | 'study' | 'personal' | 'career',
    priority: 'high' | 'medium' | 'low',
    isHabit: boolean
  ) => {
    if (!userProfile) return;
    const newTask: Task = {
      id: 'tsk_' + Math.random().toString(36).substring(2, 9),
      user_id: userProfile.id,
      title,
      category,
      priority,
      completed: false,
      is_habit: isHabit,
      habit_streak: isHabit ? 1 : 0,
      due_date: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };

    const saved = await dbService.saveTask(newTask);
    setTasksList(prev => [...prev, saved]);
  };

  const handleAddTaskFromAI = async (title: string, category: 'work' | 'study' | 'personal' | 'career') => {
    await handleAddTask(title, category, 'high', false);
  };

  const handleToggleTask = async (id: string) => {
    if (!userProfile) return;
    const taskIndex = tasksList.findIndex(t => t.id === id);
    if (taskIndex === -1) return;

    const target = tasksList[taskIndex];
    let nextStreak = target.habit_streak;

    if (target.is_habit && !target.completed) {
      // Incremental habit streak accumulation
      nextStreak += 1;
    }

    const updatedTask: Task = {
      ...target,
      completed: !target.completed,
      habit_streak: nextStreak,
      last_completed_date: new Date().toISOString(),
    };

    const saved = await dbService.saveTask(updatedTask);
    const nextList = [...tasksList];
    nextList[taskIndex] = saved;
    setTasksList(nextList);
  };

  const handleDeleteTask = async (id: string) => {
    await dbService.deleteTask(id);
    setTasksList(prev => prev.filter(t => t.id !== id));
  };

  // Unified History Logging
  const handleSaveHistoryItem = async (title: string, subtitle: string, contents: any) => {
    if (!userProfile) return;
    const newItem: HistoryItem = {
      id: 'hist_' + Math.random().toString(36).substring(2, 9),
      user_id: userProfile.id,
      tool_type: activeTool || 'resume',
      title,
      subtitle,
      content: contents,
      created_at: new Date().toISOString(),
    };

    const saved = await dbService.saveHistoryItem(newItem);
    setHistoryList(prev => [saved, ...prev]);
  };

  const handleClearHistory = async () => {
    if (!userProfile) return;
    await dbService.clearHistory(userProfile.id);
    setHistoryList([]);
  };

  // Spend credit / usage tracker paywall Interceptor
  const handleUseCredits = (): boolean => {
    if (!userProfile) return false;
    
    // Premium tier bypasses limits
    if (userProfile.subscription_status === 'premium') {
      return true;
    }

    // Limit check: Free plan capped at 5
    if (userProfile.daily_ai_usage >= 5) {
      setShowPaywallAlert(true);
      return false;
    }

    // Increment standard usage
    const nextProfile: UserProfile = {
      ...userProfile,
      daily_ai_usage: userProfile.daily_ai_usage + 1,
    };
    handleUpdateProfile(nextProfile);
    return true;
  };

  // Nav layout helper
  const navigateTab = (index: number) => {
    setActiveTool(null);
    setActiveTab(index);
  };

  return (
    <div className={`min-h-screen flex items-center justify-center font-sans transition-colors ${darkMode ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-900'}`}>
      
      {/* Premium Desktop Device Frame mockup shell helper */}
      <div className="w-full max-w-md h-[840px] md:h-[780px] bg-white dark:bg-slate-950 md:rounded-[40px] md:shadow-2xl md:border-[10px] md:border-slate-850 dark:md:border-slate-800 flex flex-col relative overflow-hidden transition-all uppercase-none select-none">
        
        {/* Mock Bezel Speaker & Front Camera notch */}
        <div className="hidden md:flex absolute top-0 left-1/2 -translate-x-1/2 w-40 h-6 bg-slate-850 dark:bg-slate-800 rounded-b-2xl z-50 items-center justify-center gap-1.5 p-1 select-none pointer-events-none">
          <div className="w-2 h-2 rounded-full bg-slate-700/60 shrink-0"></div>
          <div className="w-16 h-1 bg-slate-700/60 rounded-full shrink-0"></div>
        </div>

        {/* Dynamic header row holding light/dark triggers */}
        <div className="flex justify-between items-center px-6 pt-6 pb-2 shrink-0 select-none z-10 bg-slate-50 dark:bg-slate-950 border-b border-light/5">
          <div className="flex items-center gap-1">
            <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-500 font-bold">LifeOS AI</span>
            <span className="text-[10px] font-mono font-medium text-slate-400">v1.2</span>
          </div>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-1.5 hover:bg-slate-205 dark:hover:bg-slate-900 rounded-xl text-slate-400 dark:text-slate-500 hover:text-emerald-500 transition-colors cursor-pointer"
          >
            {darkMode ? <Sun size={13} className="text-amber-500" /> : <Moon size={13} />}
          </button>
        </div>

        {/* Content canvas display slot */}
        <div className="flex-1 overflow-hidden relative">
          <AnimatePresence mode="wait">
            {!userProfile ? (
              <motion.div
                key="auth"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-40"
              >
                <AuthView onSignIn={handleSignIn} onSignUp={handleSignUp} />
              </motion.div>
            ) : activeTool ? (
              // Active interactive sub-tool pages overlay
              <motion.div
                key={activeTool}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-30"
              >
                {activeTool === 'resume' && (
                  <ResumeBuilder
                    onBack={() => setActiveTool(null)}
                    userProfile={userProfile}
                    onUseCredits={handleUseCredits}
                    onSaveHistory={handleSaveHistoryItem}
                  />
                )}
                {activeTool === 'interview' && (
                  <InterviewCoach
                    onBack={() => setActiveTool(null)}
                    userProfile={userProfile}
                    onUseCredits={handleUseCredits}
                    onSaveHistory={handleSaveHistoryItem}
                  />
                )}
                {activeTool === 'study' && (
                  <StudyAssistant
                    onBack={() => setActiveTool(null)}
                    userProfile={userProfile}
                    onUseCredits={handleUseCredits}
                    onSaveHistory={handleSaveHistoryItem}
                  />
                )}
                {activeTool === 'email' && (
                  <EmailWriter
                    onBack={() => setActiveTool(null)}
                    userProfile={userProfile}
                    onUseCredits={handleUseCredits}
                    onSaveHistory={handleSaveHistoryItem}
                  />
                )}
                {activeTool === 'english' && (
                  <EnglishCoach
                    onBack={() => setActiveTool(null)}
                    userProfile={userProfile}
                    onUseCredits={handleUseCredits}
                    onSaveHistory={handleSaveHistoryItem}
                  />
                )}
                {activeTool === 'document' && (
                  <DocumentAssistant
                    onBack={() => setActiveTool(null)}
                    userProfile={userProfile}
                    onUseCredits={handleUseCredits}
                    onSaveHistory={handleSaveHistoryItem}
                  />
                )}
                {activeTool === 'lifecoach' && (
                  <LifeCoach
                    onBack={() => setActiveTool(null)}
                    userProfile={userProfile}
                    onUseCredits={handleUseCredits}
                    onSaveHistory={handleSaveHistoryItem}
                    onAddTask={handleAddTask}
                  />
                )}
              </motion.div>
            ) : (
              // Unified Tab layout panels loader
              <motion.div
                key="main-tabs"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col h-full overflow-hidden"
              >
                <div className="flex-1 overflow-hidden flex flex-col">
                  {activeTab === 0 && (
                    <HomeView
                      userProfile={userProfile}
                      recentHistory={historyList}
                      activeTasks={tasksList}
                      onLaunchTool={setActiveTool}
                      onAddTaskFromAI={handleAddTaskFromAI}
                      onNavigateTab={navigateTab}
                    />
                  )}
                  {activeTab === 1 && <ToolsView onLaunchTool={setActiveTool} />}
                  {activeTab === 2 && (
                    <PlannerView
                      tasksList={tasksList}
                      onAddTask={handleAddTask}
                      onToggleTask={handleToggleTask}
                      onDeleteTask={handleDeleteTask}
                    />
                  )}
                  {activeTab === 3 && (
                    <HistoryView historyList={historyList} onClearHistory={handleClearHistory} />
                  )}
                  {activeTab === 4 && (
                    <ProfileView
                      userProfile={userProfile}
                      onUpdateProfile={handleUpdateProfile}
                      onSignOut={handleSignOut}
                    />
                  )}
                </div>

                {/* Bottom navigation tab row bar */}
                <div className="h-16 border-t border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 flex justify-around items-center shrink-0 px-2 select-none select-none z-10">
                  <button
                    onClick={() => navigateTab(0)}
                    className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                      activeTab === 0 ? 'text-emerald-500' : 'text-slate-400 dark:text-slate-500 hover:text-emerald-500'
                    }`}
                  >
                    <Home size={16} />
                    <span className="text-[9px] uppercase font-bold tracking-wider">Home</span>
                  </button>

                  <button
                    onClick={() => navigateTab(1)}
                    className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                      activeTab === 1 ? 'text-emerald-500' : 'text-slate-400 dark:text-slate-500 hover:text-emerald-500'
                    }`}
                  >
                    <Sparkles size={16} />
                    <span className="text-[9px] uppercase font-bold tracking-wider">AI Tools</span>
                  </button>

                  <button
                    onClick={() => navigateTab(2)}
                    className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                      activeTab === 2 ? 'text-emerald-500' : 'text-slate-400 dark:text-slate-500 hover:text-emerald-500'
                    }`}
                  >
                    <Goal size={16} />
                    <span className="text-[9px] uppercase font-bold tracking-wider">Planner</span>
                  </button>

                  <button
                    onClick={() => navigateTab(3)}
                    className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                      activeTab === 3 ? 'text-emerald-500' : 'text-slate-400 dark:text-slate-500 hover:text-emerald-500'
                    }`}
                  >
                    <HistIcon size={16} />
                    <span className="text-[9px] uppercase font-bold tracking-wider">Logs</span>
                  </button>

                  <button
                    onClick={() => navigateTab(4)}
                    className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                      activeTab === 4 ? 'text-emerald-500' : 'text-slate-400 dark:text-slate-500 hover:text-emerald-500'
                    }`}
                  >
                    <User size={16} />
                    <span className="text-[9px] uppercase font-bold tracking-wider">Profile</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Global Paywall popup block limits modal */}
        <AnimatePresence>
          {showPaywallAlert && (
            <div className="fixed inset-0 bg-black/45 dark:bg-black/60 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 w-full max-w-sm space-y-4 text-center shadow-lg font-sans"
              >
                <div className="w-12 h-12 bg-rose-500/10 rounded-full flex items-center justify-center text-rose-500 mx-auto">
                  <AlertCircle size={22} />
                </div>
                
                <div className="space-y-1">
                  <h3 className="font-display font-bold text-sm text-slate-850 dark:text-white capitalize">
                    Daily AI Limit Exceeded
                  </h3>
                  <p className="text-xs text-slate-400 font-light leading-relaxed">
                    You have spent your 5 free AI queries. To continue building resumes, Mock evaluations, and auditing documents, unlock unlimited Premium pricing details.
                  </p>
                </div>

                <div className="flex gap-2 font-sans pt-1">
                  <button
                    onClick={() => setShowPaywallAlert(false)}
                    className="flex-1 h-9 bg-slate-100 dark:bg-slate-950 text-slate-500 rounded-xl cursor-pointer text-xs font-semibold"
                  >
                    Dismiss
                  </button>
                  <button
                    onClick={() => {
                      setShowPaywallAlert(false);
                      navigateTab(4); // Land on Profile billing section
                    }}
                    className="flex-1 h-9 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl cursor-pointer text-xs font-bold transition shadow"
                  >
                    Go Premium Unlimited
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
