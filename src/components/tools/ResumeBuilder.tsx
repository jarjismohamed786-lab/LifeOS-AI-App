/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { UserProfile, Resume } from '../../types';
import { FileText, Plus, Trash2, ArrowLeft, Download, RotateCcw, Sparkles, Check, FileCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ResumeBuilderProps {
  onBack: () => void;
  userProfile: UserProfile;
  onUseCredits: () => boolean;
  onSaveHistory: (title: string, subtitle: string, contents: any) => Promise<void>;
}

export default function ResumeBuilder({ onBack, userProfile, onUseCredits, onSaveHistory }: ResumeBuilderProps) {
  const [jobTitle, setJobTitle] = useState('');
  const [targetCompany, setTargetCompany] = useState('');
  const [targetDescription, setTargetDescription] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [currentSkill, setCurrentSkill] = useState('');
  
  const [experience, setExperience] = useState<any[]>([
    { company: '', role: '', duration: '', description: '' }
  ]);
  const [education, setEducation] = useState<any[]>([
    { school: '', degree: '', year: '' }
  ]);

  const [isLoading, setIsLoading] = useState(false);
  const [optimizedResume, setOptimizedResume] = useState<any | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<'classic' | 'modern' | 'minimal' | 'creative'>('modern');
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const addExperience = () => {
    setExperience([...experience, { company: '', role: '', duration: '', description: '' }]);
  };

  const removeExperience = (index: number) => {
    const next = [...experience];
    next.splice(index, 1);
    setExperience(next);
  };

  const updateExperience = (index: number, field: string, value: string) => {
    const next = [...experience];
    next[index][field] = value;
    setExperience(next);
  };

  const addEducation = () => {
    setEducation([...education, { school: '', degree: '', year: '' }]);
  };

  const removeEducation = (index: number) => {
    const next = [...education];
    next.splice(index, 1);
    setEducation(next);
  };

  const updateEducation = (index: number, field: string, value: string) => {
    const next = [...education];
    next[index][field] = value;
    setEducation(next);
  };

  const addSkill = () => {
    if (currentSkill.trim() && !skills.includes(currentSkill.trim())) {
      setSkills([...skills, currentSkill.trim()]);
      setCurrentSkill('');
    }
  };

  const removeSkill = (index: number) => {
    setSkills(skills.filter((_, i) => i !== index));
  };

  const handleOptimize = async () => {
    if (!jobTitle.trim()) {
      setInfoMessage('Please provide at least a Target Job Title.');
      return;
    }

    // Check usage credit limits
    const allowed = onUseCredits();
    if (!allowed) return;

    setIsLoading(true);
    setInfoMessage(null);

    try {
      const response = await fetch('/api/ai/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_title: jobTitle,
          target_company: targetCompany,
          role_description: targetDescription,
          experience: experience.filter(e => e.company || e.role),
          education: education.filter(e => e.school || e.degree),
          skills: skills,
        }),
      });

      if (!response.ok) {
        throw new Error('Server responded with an error during resume optimization.');
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }

      setOptimizedResume(data);
      await onSaveHistory(
        `Optimized Resume: ${jobTitle}`,
        `ATS Optimizer for ${targetCompany || 'General Role'}`,
        { form: { jobTitle, targetCompany, targetDescription, experience, education, skills }, optimized: data }
      );
    } catch (err: any) {
      console.error(err);
      setInfoMessage(err.message || 'Error communicating with server.');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!optimizedResume) return;
    const textLines = [
      `ROLE: ${jobTitle}`,
      `SUMMARY: ${optimizedResume.summary}`,
      `\nEXPERIENCE:\n` + optimizedResume.experience.map((e: any) => 
        `- ${e.role} at ${e.company} (${e.duration})\n${e.description}`
      ).join('\n\n'),
      `\nRECOMMENDED ATS KEYWORDS SUGGESTED:\n` + optimizedResume.skills_suggestion.join(', ')
    ].join('\n');

    navigator.clipboard.writeText(textLines);
    alert('Resume content copied to clipboard! Paste it into your preferred text editor.');
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 font-sans">
      {/* Header bar */}
      <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 shrink-0">
        <button 
          onClick={onBack}
          className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-display font-semibold text-slate-800 dark:text-white text-md">AI Resume ATS Builder</h1>
        <div className="w-8"></div> {/* Spacer */}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {infoMessage && (
          <div className="p-3 text-sm text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/40 rounded-xl border border-amber-200/40">
            {infoMessage}
          </div>
        )}

        <AnimatePresence mode="wait">
          {!optimizedResume ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6 pb-20"
            >
              {/* Target Metadata Block */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 space-y-4">
                <h2 className="font-display font-medium text-sm text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <Sparkles size={16} className="text-emerald-500" />
                  Target Job Metrics
                </h2>
                
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Target Job Title *</label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g., Senior Frontend Architect, Financial Analyst"
                    className="w-full text-sm px-3 py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Target Company (Optional)</label>
                    <input
                      type="text"
                      value={targetCompany}
                      onChange={(e) => setTargetCompany(e.target.value)}
                      placeholder="e.g., Google, Goldman Sachs"
                      className="w-full text-sm px-3 py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Key Skills (Add tag)</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={currentSkill}
                        onChange={(e) => setCurrentSkill(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addSkill()}
                        placeholder="React, CSS..."
                        className="w-full text-sm px-3 py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white"
                      />
                      <button onClick={addSkill} className="p-2 bg-emerald-500 hover:bg-emerald-600 rounded-xl text-white transition-colors">
                        <Plus size={16} />
                      </button>
                    </div>
                  </div>
                </div>

                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {skills.map((skill, index) => (
                      <span key={index} className="flex items-center gap-1 text-xs px-2 py-1 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-lg">
                        {skill}
                        <button onClick={() => removeSkill(index)} className="hover:text-red-500">
                          &times;
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Job Description or ATS Target Keywords (Optional)</label>
                  <textarea
                    value={targetDescription}
                    onChange={(e) => setTargetDescription(e.target.value)}
                    placeholder="Paste the target job outline, requirements, or focus summary to align optimization precisely..."
                    rows={2}
                    className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white resize-none"
                  />
                </div>
              </div>

              {/* Work Experience Form Block */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-medium text-sm text-slate-800 dark:text-slate-200">Work History</h3>
                  <button onClick={addExperience} className="flex items-center gap-1 text-xs text-emerald-500 font-medium hover:text-emerald-600">
                    <Plus size={14} /> Add Role
                  </button>
                </div>

                {experience.map((exp, idx) => (
                  <div key={idx} className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 space-y-3 relative group">
                    {experience.length > 1 && (
                      <button
                        onClick={() => removeExperience(idx)}
                        className="absolute top-4 right-4 text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-medium text-slate-500 mb-1">Company/Entity</label>
                        <input
                          type="text"
                          value={exp.company}
                          onChange={(e) => updateExperience(idx, 'company', e.target.value)}
                          placeholder="e.g., TechCorp"
                          className="w-full text-xs px-3 py-1.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-slate-500 mb-1">Duration / Dates</label>
                        <input
                          type="text"
                          value={exp.duration}
                          onChange={(e) => updateExperience(idx, 'duration', e.target.value)}
                          placeholder="Jan 2023 - Present"
                          className="w-full text-xs px-3 py-1.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 mb-1">Job Title/Role</label>
                      <input
                        type="text"
                        value={exp.role}
                        onChange={(e) => updateExperience(idx, 'role', e.target.value)}
                        placeholder="e.g., Frontend Specialist"
                        className="w-full text-xs px-3 py-1.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 mb-1">Role Description / Tasks (AI will polish these)</label>
                      <textarea
                        value={exp.description}
                        onChange={(e) => updateExperience(idx, 'description', e.target.value)}
                        placeholder="e.g., Managed the dashboard build. Solved bugs. Decreased load time. Supervised juniors."
                        rows={2}
                        className="w-full text-xs px-3 py-1.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white resize-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Education Form Block */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-medium text-sm text-slate-800 dark:text-slate-200">Education Background</h3>
                  <button onClick={addEducation} className="flex items-center gap-1 text-xs text-emerald-500 font-medium hover:text-emerald-600">
                    <Plus size={14} /> Add Education
                  </button>
                </div>

                {education.map((edu, idx) => (
                  <div key={idx} className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 space-y-3 relative">
                    {education.length > 1 && (
                      <button
                        onClick={() => removeEducation(idx)}
                        className="absolute top-4 right-4 text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-medium text-slate-500 mb-1">School/University</label>
                        <input
                          type="text"
                          value={edu.school}
                          onChange={(e) => updateEducation(idx, 'school', e.target.value)}
                          placeholder="e.g., Stanford University"
                          className="w-full text-xs px-3 py-1.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-slate-500 mb-1">Year Graduated / Active</label>
                        <input
                          type="text"
                          value={edu.year}
                          onChange={(e) => updateEducation(idx, 'year', e.target.value)}
                          placeholder="e.g., 2024"
                          className="w-full text-xs px-3 py-1.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 mb-1">Degree/Major</label>
                      <input
                        type="text"
                        value={edu.degree}
                        onChange={(e) => updateEducation(idx, 'degree', e.target.value)}
                        placeholder="e.g., B.S. Cognitive Science"
                        className="w-full text-xs px-3 py-1.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* CTA Form Button */}
              <button
                onClick={handleOptimize}
                disabled={isLoading}
                className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-150 text-white rounded-xl font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md active:scale-98"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
                    Supercharging ATS Algorithms...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Optimize with ATS AI
                  </>
                )}
              </button>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6 pb-20"
            >
              {/* ATS AI Keywords suggestion Panel */}
              <div className="bg-emerald-500/10 dark:bg-emerald-950/20 rounded-2xl p-4 border border-emerald-500/20">
                <div className="flex items-center gap-2 mb-2 text-emerald-600 dark:text-emerald-400">
                  <FileCheck size={18} />
                  <span className="font-display font-semibold text-sm">ATS Optimization Complete</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed mb-3">
                  Our algorithm has enhanced action verbs, highlighted KPI results, and formatted structure parameters.
                </p>
                <div className="space-y-1">
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest block">Critical Keywords Added</span>
                  <div className="flex flex-wrap gap-1">
                    {optimizedResume.skills_suggestion?.map((tag: string, index: number) => (
                      <span key={index} className="text-xs font-mono px-2 py-0.5 bg-white dark:bg-slate-900 border border-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Template Style Selector */}
              <div className="flex items-center gap-2 justify-between">
                <span className="text-xs text-slate-500">Pick Layout Template:</span>
                <div className="flex gap-1.5">
                  {(['modern', 'classic', 'minimal', 'creative'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setSelectedTemplate(t)}
                      className={`text-xs px-2.5 py-1 rounded-lg border font-medium capitalize transition-all cursor-pointer ${
                        selectedTemplate === t
                          ? 'border-emerald-500 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400'
                          : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Visual Generated Resume Preview Canvas */}
              <div 
                id="printable-resume-preview" 
                className={`bg-white text-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 transition-all shadow-sm ${
                  selectedTemplate === 'classic' ? 'font-serif border-t-4 border-t-slate-800' :
                  selectedTemplate === 'minimal' ? 'font-sans text-xs bg-slate-50 border-0' :
                  selectedTemplate === 'creative' ? 'font-sans border-l-4 border-l-emerald-500' : 'font-sans'
                }`}
              >
                {/* Header info */}
                <div className={`space-y-1 mb-4 ${selectedTemplate === 'classic' ? 'text-center border-b pb-3' : ''}`}>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    {userProfile.full_name}
                  </h1>
                  <h2 className="text-sm font-semibold text-emerald-600 tracking-wide uppercase">
                    {jobTitle}
                  </h2>
                  <div className="text-[10px] text-slate-500 flex gap-2">
                    <span>{userProfile.email}</span>
                    <span>•</span>
                    <span>Remote / Location Standard</span>
                  </div>
                </div>

                {/* Profile Summary */}
                <div className="mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Executive Summary</h3>
                  <p className="text-xs text-slate-700 leading-relaxed font-light">
                    {optimizedResume.summary}
                  </p>
                </div>

                {/* Experience optimized */}
                <div className="mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Professional Experience</h3>
                  <div className="space-y-3">
                    {optimizedResume.experience?.map((exp: any, i: number) => (
                      <div key={i} className="space-y-1">
                        <div className="flex items-baseline justify-between">
                          <h4 className="text-xs font-semibold text-slate-800">{exp.role}</h4>
                          <span className="text-[10px] text-slate-500">{exp.duration}</span>
                        </div>
                        <span className="text-[10px] italic text-emerald-600/80 block">{exp.company}</span>
                        <ul className="list-disc list-outside pl-4 text-slate-600 text-xs font-light space-y-0.5">
                          {exp.description.split('\n').map((line: string, j: number) => {
                            const trimmed = line.replace(/^[-\s*•]+/, '');
                            return trimmed ? <li key={j}>{trimmed}</li> : null;
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Education Section */}
                <div className="mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Education History</h3>
                  <div className="space-y-1.5">
                    {education.map((edu, i) => (
                      edu.school && (
                        <div key={i} className="flex justify-between items-baseline text-xs text-slate-750">
                          <div>
                            <span className="font-semibold text-slate-800">{edu.degree}</span>
                            <span className="text-[10px] italic text-slate-500"> — {edu.school}</span>
                          </div>
                          <span className="text-[10px] text-slate-500">{edu.year}</span>
                        </div>
                      )
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Buttons Row */}
              <div className="flex gap-2">
                <button
                  onClick={() => setOptimizedResume(null)}
                  className="flex-1 h-10 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-300 font-medium text-xs flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200/50 dark:border-slate-800 transition-colors"
                >
                  <RotateCcw size={14} /> Back to Edit
                </button>
                <button
                  onClick={copyToClipboard}
                  className="flex-1 h-10 bg-emerald-500 hover:bg-emerald-600 rounded-xl text-white font-medium text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow"
                >
                  <Download size={14} /> Export Text
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
