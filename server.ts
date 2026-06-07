/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

// Increase JSON size limit for receiving doc extractions
app.use(express.json({ limit: '15mb' }));

// Lazy initializer for Google Gen AI to prevent start crashes
let aiInstance: GoogleGenAI | null = null;

const getGeminiClient = (): GoogleGenAI => {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === 'MY_GEMINI_API_KEY' || key.trim() === '') {
      throw new Error('GEMINI_API_KEY is not configured. Please set it in the Secrets panel in AI Studio.');
    }
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
};

// --- API ENDPOINTS FOR CORE AI TOOLS ---

// Healthcheck
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// 1. Daily suggestions & Productivity planner suggestions API
app.post('/api/ai/daily-suggestions', async (req, res) => {
  try {
    const { fullName, careerField } = req.body;
    const ai = getGeminiClient();

    const prompt = `Generate a personalized daily inspiration and productivity focus session for a user named ${fullName || 'Aspirant'} who works or studies in the field of: ${careerField || 'General Career Progression'}.
Return a JSON object matching this schema:
{
  "tagline": "A single brief high-energy tagline",
  "quote": "A powerful quote by a famous professional or thinker fitting their field",
  "focus": "A core objective of 1-3 sentences that they should focus on practicing today to level up",
  "tasks_suggested": ["Task 1 - Specific action", "Task 2 - Specific action"]
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.7,
      }
    });

    const body = response.text ? JSON.parse(response.text) : {};
    res.json(body);
  } catch (error: any) {
    console.error('Error fetching daily suggestions:', error);
    res.status(500).json({ error: error.message || 'Failed to generate suggestions' });
  }
});

// 2. AI Resume Builder API - ATS Optimizer
app.post('/api/ai/resume', async (req, res) => {
  try {
    const { title, job_title, role_description, target_company, experience, education, skills } = req.body;
    const ai = getGeminiClient();

    const prompt = `You are an elite executive CV writer and ATS (Applicant Tracking System) optimizer.
Take this resume information and optimize it for a professional, outstanding presentation. If target company or job role description is provided, fine-tune the keywords specifically to beat ATS filters for that role at that company.

Role Title: ${job_title}
Target Company: ${target_company || 'Premium Companies'}
Role Description: ${role_description || 'General professional target'}
Current Skills: ${skills?.join(', ') || 'Various skills'}

Existing Work Experience:
${JSON.stringify(experience || [])}

Existing Education:
${JSON.stringify(education || [])}

Tasks:
1. Formulate a stellar, high-impact "summary" statement (3-4 sentences) optimized with premium keywords.
2. Formulate highly professional "experience" bullets for each company role. Turn weak, task-oriented descriptions into achievement-oriented action statements (with metrics where appropriate).
3. Identify 5-7 "skills_suggestion" that are highly critical to add to their profile to beat ATS for this role.

Return a JSON object conforming to this schema:
{
  "summary": "Full professional optimized summary paragraph",
  "experience": [
    {
      "company": "Company name",
      "role": "Optimized job title",
      "duration": "Duration/dates",
      "description": "Clean, list of bullet points starting with strong action verbs (use \\n to separate bullet lines)"
    }
  ],
  "skills_suggestion": ["Skill Name 1", "Skill Name 2", "Skill Name 3", "Skill Name 4", "Skill Name 5"]
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.3,
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed);
  } catch (error: any) {
    console.error('Error generating resume:', error);
    res.status(500).json({ error: error.message });
  }
});

// 3. AI Interview Coach API
app.post('/api/ai/interview', async (req, res) => {
  try {
    const { action, role, type, questions, answers, answerText } = req.body;
    const ai = getGeminiClient();

    if (action === 'start') {
      const prompt = `You are a Senior Interviewer conducting a mock interview.
Role: ${role || 'Software Engineer'}
Interview Style: ${type === 'technical' ? 'Technical, focus on problem-solving, concepts, optimization, system design architecture' : 'HR, focus on leadership, problem-solving, cultural fit, resolution, teamwork, behavioral STAR method'}

Generate exactly 5 distinct, high-yield interview questions for this specific role and type.
Return a JSON object:
{
  "questions": [
    "Question 1...",
    "Question 2...",
    "Question 3...",
    "Question 4...",
    "Question 5..."
  ]
}`;
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.6,
        }
      });
      res.json(JSON.parse(response.text || '{}'));
    } else if (action === 'evaluate' || action === 'report') {
      const current_question = questions[answers.length];
      
      const evalPrompt = `You are an elite Interview Coach evaluating a candidate's answer.
Question: "${current_question}"
Candidate's Answer: "${answerText}"
Interview Role: ${role}
Interview Category: ${type}

Perform a rigorous check. Provide constructive, encouraging, but highly professional feedback.
Return a JSON object conforming to:
{
  "score": 85, // Numeric score between 0 and 100
  "strengths": ["Strength bullet 1", "Strength bullet 2"],
  "weaknesses": ["Weakness or critical detail bullet 1", "Omission 2"],
  "better_alternatives": ["Detail how to structure a much more advanced response, utilizing the STAR method or professional technical standards"]
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: evalPrompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        }
      });
      const turnEval = JSON.parse(response.text || '{}');

      if (action === 'report') {
        const allQuestionsAnswers = questions.map((q: string, i: number) => {
          return `Q: ${q}\nA: ${i === answers.length ? answerText : (answers[i] || 'No answer')}`;
        }).join('\n\n');

        const reportPrompt = `Compile a full final Mock Interview Report for an interview for the role "${role}" (${type} interview).
Here are the questions and answered records of the entire interview session:
${allQuestionsAnswers}

Summarize overall communication skills, poise, depth of knowledge, and formulate an actionable development plan.
Return a JSON object matching this schema:
{
  "overall_score": 80, // Number 0-100 (Average of evaluation performance)
  "communication_rating": "A, B+, C, etc.",
  "technical_rating": "A+, B, etc.",
  "summary": "A detailed 3-4 sentence comprehensive rating evaluation of the candidate",
  "action_items": ["Actionable focus point 1", "Actionable focus point 2", "Actionable focus point 3"]
}`;
        const reportResponse = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: reportPrompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.4,
          }
        });
        const finalReport = JSON.parse(reportResponse.text || '{}');
        res.json({ evaluation: turnEval, report: finalReport });
      } else {
        res.json({ evaluation: turnEval });
      }
    }
  } catch (error: any) {
    console.error('Error coaching interview:', error);
    res.status(500).json({ error: error.message });
  }
});

// 4. AI Study Assistant API
app.post('/api/ai/study', async (req, res) => {
  try {
    const { taskType, textContent, topicTitle } = req.body;
    const ai = getGeminiClient();

    if (taskType === 'summary') {
      const prompt = `Summarize the following educational content or notes onto key, high-retention structural points.
Source Name/Topic: ${topicTitle || 'General Topic'}
Content:
${textContent}

Tasks:
1. Write a clear structured overview summary.
2. Highlight key formulas, insights, dates, or foundational theories using nice Markdown.
3. Formulate a 3-step actionable study plan or next logical concepts to study.

Return a JSON object conforming to:
{
  "summary_content": "# Summary Title\\n\\n### Key takeaways\\n* Takeaway 1\\n* Takeaway 2..."
}`;
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.3,
        }
      });
      res.json(JSON.parse(response.text || '{}'));
    } else if (taskType === 'quiz') {
      const prompt = `Create a high-quality educational multiple choice quiz based on this study content.
Topic: ${topicTitle || 'General Topic'}
Notes Content:
${textContent}

Generate exactly 5 challenging multiple choice questions that test conceptual understanding, speed learning, and application.
Return a JSON object conforming to:
{
  "quiz_questions": [
    {
      "question": "Clear interactive question text...",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct_index": 0, // 0-based index of the correct option
      "explanation": "Highly detailed educational explanation explaining why this answer is correct and why other choices are wrong."
    }
  ]
}`;
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.5,
        }
      });
      res.json(JSON.parse(response.text || '{}'));
    } else if (taskType === 'flashcards') {
      const prompt = `Create exactly 8 high-retention flashcards for active recall study based on this content.
Topic: ${topicTitle || 'General Topic'}
Notes Content:
${textContent}

Generate front-and-back pairs. Front must pose an active inquiry, formula, concept, or term. Back must give the precise, elegant answer or definition.
Return a JSON object conforming to:
{
  "flashcards": [
    {
      "front": "Active recall question/term",
      "back": "Precise clear answer"
    }
  ]
}`;
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.5,
        }
      });
      res.json(JSON.parse(response.text || '{}'));
    }
  } catch (error: any) {
    console.error('Error generating study aid:', error);
    res.status(500).json({ error: error.message });
  }
});

// 5. AI Email Writer API
app.post('/api/ai/email', async (req, res) => {
  try {
    const { purpose, context, tone, recipient } = req.body;
    const ai = getGeminiClient();

    const prompt = `Write a premium business/professional email of absolute caliber.
Recipient: ${recipient || 'Professional Contact'}
Core Purpose: ${purpose}
Context & Key details: ${context}
Professional Tone Chosen: ${tone || 'professional'} (e.g. professional, warm, assertive, elegant, persuasive)

Return a JSON object containing a perfect Subject Line and fully formatted, spacing-aware Mail Body.
Return JSON matching:
{
  "subject": "Clear, CTR-optimized direct email subject",
  "body": "Subject: ...\\n\\nDear ...,\\n\\nEmail body drafts...\\n\\nSincerely,\\n[User Name]"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.5,
      }
    });
    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Error drafting email:', error);
    res.status(500).json({ error: error.message });
  }
});

// 6. AI English Coach API
app.post('/api/ai/english', async (req, res) => {
  try {
    const { inputText } = req.body;
    const ai = getGeminiClient();

    const prompt = `You are an elite, modern English Language Coach who helps global professionals and students master elite English pronunciation, grammar, vocabulary, and communication impact.
Review the following user text (which they might have spoken or written):
"${inputText}"

Tasks:
1. Provide a "corrections" breakdown. Scan for grammatical, mechanical, style, or structure improvements.
2. Provide a "vocabulary_boosts" section showing 3 elevated words or idioms they could incorporate to sound incredibly native and professional.

Return a JSON object conforming exactly to:
{
  "corrections": [
    {
      "original": "segment of text that contextually has grammar issues",
      "corrected": "the exact fixed segment",
      "explanation": "A concise friendly explanation why this correction was made"
    }
  ],
  "vocabulary_boosts": [
    {
      "word": "Elevated Word/Idiom",
      "definition": "Simple definition",
      "example": "A professional example sentence utilising it"
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.5,
      }
    });
    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Error coaching english:', error);
    res.status(500).json({ error: error.message });
  }
});

// 7. AI Document Assistant (Extract points, Summary, Action items)
app.post('/api/ai/document', async (req, res) => {
  try {
    const { content, fileName } = req.body;
    const ai = getGeminiClient();

    const prompt = `Analyze this uploaded document/text data.
File Name: ${fileName || 'unnamed_document'}
Document Full Text Content:
${content}

Tasks:
1. Draft a concise 3-sentence summary of what this document is about.
2. Extract the absolute critical takeaways (5 distinct bullet keys).
3. Draft 3 immediate actionable next steps or "action items" derived from this document's contents.

Return a JSON object conforming to:
{
  "summary": "Concise high level text summary of the document",
  "keyPoints": [
    "Key point bullet 1",
    "Key point bullet 2",
    "Key point bullet 3",
    "Key point bullet 4",
    "Key point bullet 5"
  ],
  "actionItems": [
    "Action step 1",
    "Action step 2",
    "Action step 3"
  ]
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.3,
      }
    });
    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Error analyzing document:', error);
    res.status(500).json({ error: error.message });
  }
});

// 8. AI Life Coach & Wise Self-Reflector
app.post('/api/ai/lifecoach', async (req, res) => {
  try {
    const { topic, focusArea } = req.body;
    const ai = getGeminiClient();

    const prompt = `You are an elite, compassionate AI Life Coach, Wisdom Guide, and Cognitive Reflection Mentor. 
Your goal is to help the user reflect on their live challenge, idea, habit, or desire, and provide structured, compassionate, and highly actionable guidance suitable for a balanced and successful life.

Topic / Dilemma of the user:
"${topic}"

Focus Area Selected:
"${focusArea}" (wellness, career, relationships, productivity, or general)

Perform a comprehensive review of their thoughts/feelings and formulate an empowering perspective.
Return a JSON object conforming exactly to:
{
  "insight": "High-level guidance (2-3 sentences max) offering a warm, empathetic, and highly insightful reflection.",
  "mindful_perspective": "A somatic/mindful reflection suggestion (1-2 sentences) such as a breathing exercise, perspective shift, or journaling prompt.",
  "recommended_habits": [
    "Habit/Task name 1 - a 3-5 word brief actionable name that can be saved directly in a planner",
    "Habit/Task name 2 - a 3-5 word brief actionable name that can be saved directly in a planner"
  ],
  "inspirational_quote": "A deeply fitting inspirational quote matched to their current focus area."
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.6,
      }
    });
    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Error coaching life reflection:', error);
    res.status(500).json({ error: error.message });
  }
});


// Vite middleware integration for Express (Vite Dev Server and Production build static server)
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LifeOS AI fullstack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
