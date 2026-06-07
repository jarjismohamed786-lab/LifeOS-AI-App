/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createClient } from '@supabase/supabase-js';
import { UserProfile, Resume, InterviewSession, StudyMaterial, Task, HistoryItem } from './types';

const SUPABASE_URL = (import.meta as any).env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = (): boolean => {
  return SUPABASE_URL.trim() !== '' && SUPABASE_ANON_KEY.trim() !== '';
};

// Create real Supabase client object if configured, otherwise null
export const supabase = isSupabaseConfigured()
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// Fallback localStorage key constants
const KEYS = {
  PROFILE: 'ai_pocket_profile',
  RESUMES: 'ai_pocket_resumes',
  INTERVIEWS: 'ai_pocket_interviews',
  STUDY_MATERIALS: 'ai_pocket_study_materials',
  TASKS: 'ai_pocket_tasks',
  HISTORY: 'ai_pocket_history',
};

// Helper to load fallback objects from localStorage
const loadLocal = <T>(key: string, defaultValue: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : defaultValue;
  } catch (e) {
    console.error('Error loading local state for key:', key, e);
    return defaultValue;
  }
};

// Helper to save fallback objects to localStorage
const saveLocal = <T>(key: string, data: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error('Error saving local state for key:', key, e);
  }
};

export const dbService = {
  // --- AUTH SECTOR ---
  async signUp(email: string, fullName: string) {
    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: 'temporaryDefaultPassword123!', // Supabase auth requires standard format
        options: {
          data: {
            full_name: fullName,
          }
        }
      });
      if (error) throw error;
      
      // Auto-create profile in fire/supabase database
      if (data.user) {
        const profile: UserProfile = {
          id: data.user.id,
          email,
          full_name: fullName,
          subscription_status: 'free',
          daily_ai_usage: 0,
          created_at: new Date().toISOString(),
        };
        await this.updateProfile(profile);
        return profile;
      }
    }
    
    // Local fallback
    const id = 'user_' + Math.random().toString(36).substring(2, 9);
    const profile: UserProfile = {
      id,
      email,
      full_name: fullName,
      subscription_status: 'free',
      daily_ai_usage: 0,
      created_at: new Date().toISOString(),
    };
    saveLocal(KEYS.PROFILE, profile);
    return profile;
  },

  async signIn(email: string) {
    if (supabase) {
      // For standard setup preview, passwordless OTP or simple pass works
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: 'temporaryDefaultPassword123!',
      });
      if (error) throw error;
      if (data.user) {
        return await this.getProfile(data.user.id, email);
      }
    }

    // Local fallback
    const existing = loadLocal<UserProfile | null>(KEYS.PROFILE, null);
    if (existing && existing.email.toLowerCase() === email.toLowerCase()) {
      return existing;
    } else {
      // Auto register to make UX painless
      return await this.signUp(email, email.split('@')[0]);
    }
  },

  async signOut() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    // No-op for local, we just clear memory in client state
  },

  // --- PROFILE SECTOR ---
  async getProfile(userId: string, emailFallback?: string): Promise<UserProfile> {
    if (supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
        
      if (!error && data) {
        return data as UserProfile;
      }
    }

    // Local fallback
    const local = loadLocal<UserProfile | null>(KEYS.PROFILE, null);
    if (local && local.id === userId) {
      return local;
    }
    const defaultProfile: UserProfile = {
      id: userId,
      email: emailFallback || 'user@example.com',
      full_name: (emailFallback || 'User').split('@')[0],
      subscription_status: 'free',
      daily_ai_usage: 0,
      created_at: new Date().toISOString(),
    };
    saveLocal(KEYS.PROFILE, defaultProfile);
    return defaultProfile;
  },

  async updateProfile(profile: UserProfile): Promise<UserProfile> {
    if (supabase) {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: profile.id,
          email: profile.email,
          full_name: profile.full_name,
          subscription_status: profile.subscription_status,
          daily_ai_usage: profile.daily_ai_usage,
          last_usage_reset: profile.last_usage_reset,
        });
      if (error) console.error('Supabase profile saving failure:', error);
    }

    // Local fallback saving
    saveLocal(KEYS.PROFILE, profile);
    return profile;
  },

  // --- RESUME SECTOR ---
  async getResumes(userId: string): Promise<Resume[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from('resumes')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (!error && data) return data as Resume[];
    }
    return loadLocal<Resume[]>(KEYS.RESUMES, []);
  },

  async saveResume(resume: Resume): Promise<Resume> {
    if (supabase) {
      const { error } = await supabase
        .from('resumes')
        .upsert(resume);
      if (error) console.error('Supabase resume saving failure:', error);
    }
    const resumes = loadLocal<Resume[]>(KEYS.RESUMES, []);
    const idx = resumes.findIndex((r) => r.id === resume.id);
    if (idx >= 0) resumes[idx] = resume;
    else resumes.unshift(resume);
    saveLocal(KEYS.RESUMES, resumes);
    return resume;
  },

  async deleteResume(id: string): Promise<void> {
    if (supabase) {
      await supabase.from('resumes').delete().eq('id', id);
    }
    const resumes = loadLocal<Resume[]>(KEYS.RESUMES, []);
    const filtered = resumes.filter((r) => r.id !== id);
    saveLocal(KEYS.RESUMES, filtered);
  },

  // --- INTERVIEW COACH SECTOR ---
  async getInterviews(userId: string): Promise<InterviewSession[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from('interviews')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (!error && data) return data as InterviewSession[];
    }
    return loadLocal<InterviewSession[]>(KEYS.INTERVIEWS, []);
  },

  async saveInterview(interview: InterviewSession): Promise<InterviewSession> {
    const interviews = loadLocal<InterviewSession[]>(KEYS.INTERVIEWS, []);
    const idx = interviews.findIndex((i) => i.id === interview.id);
    if (idx >= 0) interviews[idx] = interview;
    else interviews.unshift(interview);
    saveLocal(KEYS.INTERVIEWS, interviews);
    
    // Log in overall history too if completed
    if (interview.status === 'completed' && interview.report) {
      await this.saveHistoryItem({
        id: 'hist_' + Math.random().toString(36).substring(2, 9),
        user_id: 'user',
        tool_type: 'interview',
        title: `Interview Report: ${interview.role}`,
        subtitle: `${interview.type.toUpperCase()} Mock Interview - Score ${interview.report.overall_score}%`,
        content: interview,
        created_at: new Date().toISOString()
      });
    }
    return interview;
  },

  // --- STUDY ASSISTANT SECTOR ---
  async getStudyMaterials(): Promise<StudyMaterial[]> {
    return loadLocal<StudyMaterial[]>(KEYS.STUDY_MATERIALS, []);
  },

  async saveStudyMaterial(material: StudyMaterial): Promise<StudyMaterial> {
    const list = loadLocal<StudyMaterial[]>(KEYS.STUDY_MATERIALS, []);
    list.unshift(material);
    saveLocal(KEYS.STUDY_MATERIALS, list);
    
    // Automatically log study item in general history
    await this.saveHistoryItem({
      id: 'hist_' + Math.random().toString(36).substring(2, 9),
      user_id: 'user',
      tool_type: 'study',
      title: `${material.title}`,
      subtitle: `Study ${material.type.toUpperCase()} - ${material.source_name}`,
      content: material,
      created_at: new Date().toISOString()
    });
    return material;
  },

  // --- TASKS PLANNER SECTOR ---
  async getTasks(userId: string): Promise<Task[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId)
        .order('due_date', { ascending: true });
      if (!error && data) return data as Task[];
    }
    return loadLocal<Task[]>(KEYS.TASKS, []);
  },

  async saveTask(task: Task): Promise<Task> {
    if (supabase) {
      await supabase.from('tasks').upsert(task);
    }
    const list = loadLocal<Task[]>(KEYS.TASKS, []);
    const idx = list.findIndex((t) => t.id === task.id);
    if (idx >= 0) list[idx] = task;
    else list.push(task);
    saveLocal(KEYS.TASKS, list);
    return task;
  },

  async deleteTask(id: string): Promise<void> {
    if (supabase) {
      await supabase.from('tasks').delete().eq('id', id);
    }
    const list = loadLocal<Task[]>(KEYS.TASKS, []);
    const filtered = list.filter((t) => t.id !== id);
    saveLocal(KEYS.TASKS, filtered);
  },

  // --- HISTORY LOG SECTOR ---
  async getHistory(userId: string): Promise<HistoryItem[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from('history')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (!error && data) return data as HistoryItem[];
    }
    return loadLocal<HistoryItem[]>(KEYS.HISTORY, []);
  },

  async saveHistoryItem(item: HistoryItem): Promise<HistoryItem> {
    if (supabase) {
      await supabase.from('history').insert(item);
    }
    const list = loadLocal<HistoryItem[]>(KEYS.HISTORY, []);
    list.unshift(item);
    saveLocal(KEYS.HISTORY, list);
    return item;
  },

  async clearHistory(userId: string): Promise<void> {
    if (supabase) {
      await supabase.from('history').delete().eq('user_id', userId);
    }
    saveLocal(KEYS.HISTORY, []);
  }
};
