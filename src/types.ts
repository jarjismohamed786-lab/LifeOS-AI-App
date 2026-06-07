/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  subscription_status: 'free' | 'premium';
  daily_ai_usage: number;
  last_usage_reset?: string;
  created_at: string;
}

export interface Resume {
  id: string;
  user_id: string;
  title: string;
  job_title: string;
  template_type: 'classic' | 'modern' | 'minimal' | 'creative';
  role_description?: string;
  target_company?: string;
  experience: {
    company: string;
    role: string;
    duration: string;
    description: string;
  }[];
  education: {
    school: string;
    degree: string;
    year: string;
  }[];
  skills: string[];
  optimized_sections?: {
    summary: string;
    bullet_points: string[];
    skills_suggestion: string[];
  };
  created_at: string;
}

export interface InterviewSession {
  id: string;
  role: string;
  type: 'technical' | 'hr';
  current_question_index: number;
  questions: string[];
  answers: string[];
  evaluations?: {
    score: number; // 0-100
    strengths: string[];
    weaknesses: string[];
    better_alternatives: string[];
  }[];
  status: 'ongoing' | 'completed';
  report?: {
    overall_score: number;
    communication_rating: string;
    technical_rating: string;
    summary: string;
    action_items: string[];
  };
  created_at: string;
}

export interface StudyMaterial {
  id: string;
  title: string;
  type: 'summary' | 'quiz' | 'flashcards';
  source_name: string;
  summary_content?: string;
  quiz_questions?: {
    question: string;
    options: string[];
    correct_index: number;
    explanation: string;
  }[];
  flashcards?: {
    front: string;
    back: string;
  }[];
  created_at: string;
}

export interface EmailDraft {
  id: string;
  subject: string;
  body: string;
  tone: string;
  purpose: string;
  created_at: string;
}

export interface EnglishSession {
  id: string;
  input_text: string;
  corrections: {
    original: string;
    corrected: string;
    explanation: string;
  }[];
  vocabulary_boosts: {
    word: string;
    definition: string;
    example: string;
  }[];
  created_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  category: 'work' | 'study' | 'personal' | 'career';
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  due_date: string;
  is_habit: boolean;
  habit_streak: number;
  last_completed_date?: string;
  created_at: string;
}

export interface LifeCoachSession {
  id: string;
  topic: string;
  focus_area: 'wellness' | 'career' | 'relationships' | 'productivity' | 'general';
  insight: string;
  mindful_perspective: string;
  recommended_habits: string[];
  inspirational_quote: string;
  created_at: string;
}

export interface HistoryItem {
  id: string;
  user_id: string;
  tool_type: 'resume' | 'interview' | 'study' | 'email' | 'english' | 'document' | 'lifecoach';
  title: string;
  subtitle: string;
  content: any; // Dynamic JSON body depending on the tool
  created_at: string;
}

export interface AIDailySuggestion {
  tagline: string;
  quote: string;
  focus: string;
  tasks_suggested: string[];
}
