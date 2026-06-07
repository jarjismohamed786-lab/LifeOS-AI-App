/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Task } from '../types';
import { Plus, Flame, Goal, Trash2, CalendarCheck, Zap, ToggleLeft, Sparkles, CheckSquare, Square, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface PlannerViewProps {
  tasksList: Task[];
  onAddTask: (title: string, category: 'work' | 'study' | 'personal' | 'career', priority: 'high' | 'medium' | 'low', isHabit: boolean) => Promise<void>;
  onToggleTask: (id: string) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
}

export default function PlannerView({ tasksList, onAddTask, onToggleTask, onDeleteTask }: PlannerViewProps) {
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] = useState<'work' | 'study' | 'personal' | 'career'>('work');
  const [taskPriority, setTaskPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [isHabit, setIsHabit] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Sorting priorities helpers
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const handleSubmitTask = async () => {
    if (!taskTitle.trim()) return;
    await onAddTask(taskTitle, taskCategory, taskPriority, isHabit);
    setTaskTitle('');
    setIsHabit(false);
    setIsFormOpen(false);
  };

  const habits = tasksList.filter(t => t.is_habit);
  const tasks = tasksList.filter(t => !t.is_habit);

  const filteredTasks = tasks.filter(t => {
    if (filterCategory === 'all') return true;
    return t.category === filterCategory;
  });

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50 dark:bg-slate-950 pb-20 font-sans select-none">
      {/* Header bar titles */}
      <div className="flex justify-between items-center">
        <div>
          <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest block font-mono">My Daily Trackers</span>
          <h2 className="font-display font-bold text-lg text-slate-800 dark:text-white mt-0.5">Productivity Planner</h2>
        </div>
        <button
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="p-2 bg-emerald-500 hover:bg-emerald-600 rounded-xl text-white transition-all cursor-pointer shadow-sm flex items-center gap-1 font-medium text-xs font-sans"
        >
          <Plus size={15} /> Entry Task
        </button>
      </div>

      {/* Slide down insertion form block */}
      <AnimatePresence>
        {isFormOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-2xl space-y-3 shadow-xs">
              <div>
                <label className="block text-[10px] font-medium text-slate-500 mb-1">Task Title *</label>
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g., Conduct behavioral STAR prep"
                  className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-medium text-slate-500 mb-1">Category</label>
                  <select
                    value={taskCategory}
                    onChange={(e: any) => setTaskCategory(e.target.value)}
                    className="w-full text-xs px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl text-slate-750 dark:text-white focus:outline-none capitalize"
                  >
                    <option value="work">Work</option>
                    <option value="study">Study</option>
                    <option value="personal">Personal</option>
                    <option value="career">Career</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-500 mb-1">Priority</label>
                  <select
                    value={taskPriority}
                    onChange={(e: any) => setTaskPriority(e.target.value)}
                    className="w-full text-xs px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl text-slate-750 dark:text-white focus:outline-none capitalize"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              {/* Habit tracking option toggles */}
              <div className="flex items-center justify-between py-1 bg-slate-50 dark:bg-slate-950 px-3 rounded-xl">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300">Register as Habit Tracker</span>
                  <span className="text-[9px] text-slate-400 block">Maintain a continuous streak factor daily!</span>
                </div>
                <input
                  type="checkbox"
                  checked={isHabit}
                  onChange={(e) => setIsHabit(e.target.checked)}
                  className="w-4 h-4 text-emerald-500 rounded border-slate-200"
                />
              </div>

              <button
                onClick={handleSubmitTask}
                disabled={!taskTitle.trim()}
                className="w-full h-9 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-xs transition-colors"
              >
                Add Objective Record
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Smart Habits streak loop */}
      {habits.length > 0 && (
        <div className="space-y-3 font-sans">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Flame size={12} className="text-orange-500 fill-orange-500" /> Continuous Habit Streaks
          </h3>

          <div className="grid grid-cols-1 gap-2">
            {habits.map((h) => (
              <div
                key={h.id}
                className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3.5 rounded-2xl flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => onToggleTask(h.id)}
                    className="text-slate-400 hover:text-emerald-500 transition-colors"
                  >
                    {h.completed ? (
                      <CheckSquare size={18} className="text-emerald-500" />
                    ) : (
                      <Square size={18} />
                    )}
                  </button>
                  <div>
                    <span className={`text-xs font-semibold block ${h.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-white'}`}>
                      {h.title}
                    </span>
                    <span className="text-[9px] text-slate-400 uppercase font-mono">{h.category}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5 text-xs text-orange-500 font-bold bg-orange-500/5 px-2.5 py-1 rounded-xl">
                    <Flame size={13} className="fill-orange-500" />
                    <span>{h.habit_streak}d</span>
                  </div>
                  <button onClick={() => onDeleteTask(h.id)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-850 rounded-lg text-slate-400 hover:text-red-500">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* General Work Tasks Checklist block */}
      <div className="space-y-3 font-sans">
        <div className="flex justify-between items-center border-b pb-2">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Goal size={12} className="text-emerald-500" /> Objectives Checklist
          </h3>
          <div className="flex gap-1.5">
            {(['all', 'work', 'study', 'career'] as const).map((catName) => (
              <button
                key={catName}
                onClick={() => setFilterCategory(catName)}
                className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${
                  filterCategory === catName
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-400'
                }`}
              >
                {catName}
              </button>
            ))}
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="text-center py-8 text-xs font-serif text-slate-400 italic">
            No agenda items documented here. Type above to add checklist objectives!
          </div>
        ) : (
          <div className="space-y-2">
            {filteredTasks.map((t) => (
              <div
                key={t.id}
                className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3.5 rounded-2xl flex items-center justify-between hover:shadow-xs transition"
              >
                <div className="flex items-center gap-3 truncate">
                  <button
                    onClick={() => onToggleTask(t.id)}
                    className="text-slate-400 hover:text-emerald-500 transition-colors shrink-0"
                  >
                    {t.completed ? (
                      <CheckSquare size={18} className="text-emerald-500" />
                    ) : (
                      <Square size={18} />
                    )}
                  </button>
                  <div className="truncate">
                    <span className={`text-xs font-semibold block truncate ${t.completed ? 'line-through text-slate-400' : 'text-slate-850 dark:text-white'}`}>
                      {t.title}
                    </span>
                    <div className="flex gap-2 text-[9px] font-mono select-none font-medium mt-0.5">
                      <span className="text-slate-400 capitalize">{t.category}</span>
                      <span>•</span>
                      <span className={`capitalize ${
                        t.priority === 'high' ? 'text-rose-500 font-semibold' :
                        t.priority === 'medium' ? 'text-amber-500' : 'text-slate-400'
                      }`}>{t.priority} priority</span>
                    </div>
                  </div>
                </div>

                <button onClick={() => onDeleteTask(t.id)} className="p-1 hover:bg-slate-550 dark:hover:bg-slate-855 rounded text-slate-400 hover:text-red-500 shrink-0 ml-1">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
