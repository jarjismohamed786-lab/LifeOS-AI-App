/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Play, Square, Volume2, VolumeX, Sparkles, Award, RotateCcw, Heart } from 'lucide-react';

interface BreathingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCompleteSession?: (minutes: number) => void;
}

type BreathStep = 'inhale' | 'hold-full' | 'exhale' | 'hold-empty';

const STEP_INFO = {
  'inhale': {
    title: 'Inhale Deeply',
    desc: 'Fill your lungs with positive energy',
    color: 'from-emerald-400 to-teal-500 shadow-emerald-500/30',
    scale: 1.8,
  },
  'hold-full': {
    title: 'Hold Breath',
    desc: 'Feel the balance and stillness within',
    color: 'from-amber-400 to-yellow-500 shadow-amber-500/30',
    scale: 1.85,
  },
  'exhale': {
    title: 'Exhale Slowly',
    desc: 'Release all stress and tension out',
    color: 'from-sky-400 to-indigo-500 shadow-sky-500/30',
    scale: 1.0,
  },
  'hold-empty': {
    title: 'Rest & Empty',
    desc: 'Appreciate the infinite present moment',
    color: 'from-indigo-400 to-purple-500 shadow-indigo-500/30',
    scale: 1.0,
  },
};

export default function BreathingModal({ isOpen, onClose, onCompleteSession }: BreathingModalProps) {
  const [isActive, setIsActive] = useState(false);
  const [step, setStep] = useState<BreathStep>('inhale');
  const [timeRemaining, setTimeRemaining] = useState(4); // 4 seconds per box breathing block
  const [rounds, setRounds] = useState(0);
  const [sessionMinutes, setSessionMinutes] = useState(2); // 2, 5, 10
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [completed, setCompleted] = useState(false);

  // Web Audio Context references
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);

  // Initialize and handle sound adjustments
  const startSynthNode = () => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        audioCtxRef.current = new AudioContextClass();
      }

      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      // Create warm low frequency synth
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(130, ctx.currentTime); // C3 Warm Tone

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(300, ctx.currentTime);

      gain.gain.setValueAtTime(0, ctx.currentTime);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start();

      oscRef.current = osc;
      gainRef.current = gain;
      filterRef.current = filter;
    } catch (err) {
      console.warn('Audio Context is blocked/not supported:', err);
    }
  };

  const stopSynthNode = () => {
    try {
      if (oscRef.current) {
        oscRef.current.stop();
        oscRef.current.disconnect();
        oscRef.current = null;
      }
      if (gainRef.current) {
        gainRef.current.disconnect();
        gainRef.current = null;
      }
      if (filterRef.current) {
        filterRef.current.disconnect();
        filterRef.current = null;
      }
    } catch (e) {
      console.warn(e);
    }
  };

  // Adjust synthesizer gain & frequency smoothly to match the lungs expansion
  const updateSynthSomaticFeedback = (currentStep: BreathStep, remaining: number) => {
    if (!soundEnabled || !gainRef.current || !audioCtxRef.current || !oscRef.current) return;
    
    const ctx = audioCtxRef.current;
    const now = ctx.currentTime;
    
    // Smooth transition time of 1 second
    if (currentStep === 'inhale') {
      const expansionRatio = (4 - remaining) / 4; // 0 to 1
      gainRef.current.gain.linearRampToValueAtTime(0.08 + (expansionRatio * 0.12), now + 0.9);
      oscRef.current.frequency.exponentialRampToValueAtTime(130 + (expansionRatio * 50), now + 0.9);
    } else if (currentStep === 'hold-full') {
      gainRef.current.gain.linearRampToValueAtTime(0.20, now + 0.5);
      oscRef.current.frequency.setValueAtTime(180, now);
    } else if (currentStep === 'exhale') {
      const collapseRatio = remaining / 4; // 1 to 0
      gainRef.current.gain.linearRampToValueAtTime(0.02 + (collapseRatio * 0.18), now + 0.9);
      oscRef.current.frequency.exponentialRampToValueAtTime(110 + (collapseRatio * 70), now + 0.9);
    } else if (currentStep === 'hold-empty') {
      gainRef.current.gain.linearRampToValueAtTime(0.015, now + 0.5);
      oscRef.current.frequency.setValueAtTime(110, now);
    }
  };

  // Sound switch dynamic handler
  useEffect(() => {
    if (soundEnabled && isActive && !completed) {
      startSynthNode();
    } else {
      stopSynthNode();
    }
    return () => stopSynthNode();
  }, [soundEnabled, isActive, completed]);

  // Main timer ticking mechanism
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    
    if (isActive && !completed) {
      interval = setInterval(() => {
        setSecondsElapsed((prev) => {
          const nextVal = prev + 1;
          const totalSecondsLimit = sessionMinutes * 60;
          if (nextVal >= totalSecondsLimit) {
            setCompleted(true);
            setIsActive(false);
            if (onCompleteSession) onCompleteSession(sessionMinutes);
          }
          return nextVal;
        });

        setTimeRemaining((prev) => {
          const nextVal = prev - 1;
          if (nextVal <= 0) {
            // Box Breathing stage transition
            setStep((currentStep) => {
              let nextStep: BreathStep = 'inhale';
              if (currentStep === 'inhale') {
                nextStep = 'hold-full';
              } else if (currentStep === 'hold-full') {
                nextStep = 'exhale';
              } else if (currentStep === 'exhale') {
                nextStep = 'hold-empty';
              } else if (currentStep === 'hold-empty') {
                nextStep = 'inhale';
                setRounds((r) => r + 1);
              }
              updateSynthSomaticFeedback(nextStep, 4);
              return nextStep;
            });
            return 4; // Reset to 4s
          } else {
            // Keep ticking within the same step
            setStep((currentStep) => {
              updateSynthSomaticFeedback(currentStep, nextVal);
              return currentStep;
            });
            return nextVal;
          }
        });
      }, 1000);
    } else {
      stopSynthNode();
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, sessionMinutes, completed, soundEnabled]);

  const handleStart = () => {
    setCompleted(false);
    setIsActive(true);
    setTimeRemaining(4);
    setStep('inhale');
    setRounds(0);
    setSecondsElapsed(0);
    if (soundEnabled) {
      startSynthNode();
    }
  };

  const handleStop = () => {
    setIsActive(false);
    stopSynthNode();
  };

  const handleReset = () => {
    setIsActive(false);
    setCompleted(false);
    setTimeRemaining(4);
    setStep('inhale');
    setRounds(0);
    setSecondsElapsed(0);
    stopSynthNode();
  };

  const handleClose = () => {
    stopSynthNode();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-slate-950 border border-slate-800 text-white rounded-[32px] w-full max-w-sm overflow-hidden flex flex-col h-[650px] relative shadow-2xl shadow-emerald-950/20"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-white/5 shrink-0">
            <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-mono tracking-widest font-bold uppercase">
              <Heart size={14} className="animate-pulse text-emerald-400 fill-emerald-400/25" />
              Somatic Mindful Hub
            </span>
            <button
              onClick={handleClose}
              className="p-1.5 hover:bg-white/5 rounded-full text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          {/* Canvas View */}
          <div className="flex-1 overflow-y-auto p-6 flex flex-col justify-between items-center text-center">
            {completed ? (
              // Success / Completed Screen
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6 my-auto py-4"
              >
                <div className="w-16 h-16 bg-gradient-to-tr from-emerald-500 to-teal-400 rounded-full flex items-center justify-center text-white mx-auto shadow-lg shadow-emerald-500/20">
                  <Award size={28} />
                </div>
                
                <div className="space-y-2">
                  <h3 className="font-display font-bold text-lg text-white">Focus Alignment Anchored</h3>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                    Splendid! You successfully finalized a <span className="text-emerald-400 font-bold">{sessionMinutes}-minute</span> Box Breathing exercise, tracking <span className="text-emerald-400 font-bold">{rounds} rounds</span>.
                  </p>
                </div>

                <div className="text-xs p-3 bg-emerald-500/10 border border-emerald-500/15 rounded-2xl text-emerald-400 flex items-center justify-center gap-1">
                  <Sparkles size={13} />
                  A permanent record is stored in your Life Planner
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleReset}
                    className="flex-1 h-10 border border-slate-800 hover:bg-white/5 text-slate-300 rounded-xl font-semibold text-xs cursor-pointer transition flex items-center justify-center gap-1"
                  >
                    <RotateCcw size={12} /> Align Again
                  </button>
                  <button
                    onClick={handleClose}
                    className="flex-1 h-10 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold text-xs cursor-pointer transition"
                  >
                    Return Home
                  </button>
                </div>
              </motion.div>
            ) : (
              // Active / Settings Screen
              <>
                {/* Configuration setup before active */}
                {!isActive && secondsElapsed === 0 ? (
                  <div className="w-full space-y-4">
                    <p className="text-xs text-slate-400 leading-relaxed max-w-[280px] mx-auto">
                      Calm your autonomic nervous system, decrease cognitive cortisol, and regain deep situational awareness using elite tactical box breathing.
                    </p>

                    <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 text-left space-y-3">
                      <span className="text-[9px] uppercase font-bold tracking-widest text-slate-500">Select Practice Duration</span>
                      <div className="grid grid-cols-3 gap-2">
                        {[1, 2, 5].map((m) => (
                          <button
                            key={m}
                            onClick={() => setSessionMinutes(m)}
                            className={`py-2 text-xs font-semibold rounded-xl border transition cursor-pointer ${
                              sessionMinutes === m
                                ? 'bg-emerald-500 border-emerald-500 text-white shadow-xs'
                                : 'bg-slate-900 border-white/5 text-slate-400'
                            }`}
                          >
                            {m} Min
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-3.5 bg-white/[0.02] border border-white/5 rounded-2xl text-left">
                      <div>
                        <span className="text-xs font-semibold block">Somatic Audio Hum</span>
                        <span className="text-[9px] text-slate-550 block">Synthesizes ambient tibetan bowl vibrations</span>
                      </div>
                      <button
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className={`p-2 rounded-xl transition cursor-pointer ${
                          soundEnabled ? 'bg-emerald-500 text-white' : 'bg-slate-900 text-slate-500'
                        }`}
                      >
                        {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                      </button>
                    </div>
                  </div>
                ) : (
                  // Active Breathing Visual Core Card
                  <div className="w-full flex-1 flex flex-col justify-center items-center py-6">
                    {/* Circle breathing animation container */}
                    <div className="relative w-48 h-48 flex items-center justify-center">
                      
                      {/* CSS ripple ring background */}
                      <AnimatePresence>
                        {isActive && (
                          <motion.div
                            key={step}
                            initial={{ scale: 0.9, opacity: 0.5 }}
                            animate={{ 
                              scale: STEP_INFO[step].scale * 1.05,
                              opacity: [0.15, 0.45, 0.15],
                            }}
                            transition={{
                              duration: 4,
                              ease: 'easeInOut',
                              repeat: Infinity,
                            }}
                            className="absolute inset-0 rounded-full bg-gradient-to-tr from-emerald-500/10 to-teal-500/5 blur-xl pointer-events-none"
                          />
                        )}
                      </AnimatePresence>

                      {/* Main elegant pulsating circle */}
                      <motion.div
                        animate={{
                          scale: STEP_INFO[step].scale,
                        }}
                        transition={{
                          duration: 4,
                          ease: 'easeInOut',
                        }}
                        className={`w-28 h-28 rounded-full bg-gradient-to-tr ${STEP_INFO[step].color} shadow-lg flex flex-col items-center justify-center text-white relative z-10 transition-colors duration-1000`}
                      >
                        <span className="text-2xl font-display font-extrabold">{timeRemaining}</span>
                        <span className="text-[9px] uppercase font-mono tracking-widest text-white/70">seconds</span>
                      </motion.div>
                    </div>

                    <div className="space-y-1.5 mt-8 max-w-[240px] h-16">
                      <h4 className="font-display font-bold text-md text-white tracking-tight">
                        {STEP_INFO[step].title}
                      </h4>
                      <p className="text-xs font-light text-slate-400 leading-relaxed font-sans">
                        {STEP_INFO[step].desc}
                      </p>
                    </div>

                    {/* Dashboard Progress bar */}
                    <div className="w-full max-w-[180px] bg-white/5 h-1 rounded-full mt-6 overflow-hidden">
                      <div
                        style={{ width: `${(secondsElapsed / (sessionMinutes * 60)) * 100}%` }}
                        className="bg-emerald-500 h-full rounded-full transition-all duration-1000"
                      />
                    </div>
                    <span className="text-[9px] text-slate-500 font-mono mt-2 uppercase tracking-wide">
                      Time Elapsed: {Math.floor(secondsElapsed / 60)}:{(secondsElapsed % 60).toString().padStart(2, '0')} / {sessionMinutes}:00
                    </span>
                  </div>
                )}

                {/* Primary CTA Toggles footer */}
                <div className="w-full shrink-0 pt-4">
                  {!isActive && secondsElapsed === 0 ? (
                    <button
                      onClick={handleStart}
                      className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 font-bold text-xs rounded-2xl flex items-center justify-center gap-1.5 cursor-pointer shadow hover:shadow-md transition"
                    >
                      <Play size={13} fill="currentColor" /> Let's Align My Mind
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={handleReset}
                        className="flex-1 h-10 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl font-semibold text-xs cursor-pointer transition flex items-center justify-center gap-1"
                      >
                        <RotateCcw size={12} /> Reset
                      </button>
                      <button
                        onClick={isActive ? handleStop : handleStart}
                        className={`flex-1 h-10 font-bold text-xs rounded-xl cursor-pointer transition flex items-center justify-center gap-1.5 ${
                          isActive
                            ? 'bg-rose-500 hover:bg-rose-600 text-white'
                            : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                        }`}
                      >
                        {isActive ? (
                          <>
                            <Square size={11} fill="currentColor" /> Pause Session
                          </>
                        ) : (
                          <>
                            <Play size={11} fill="currentColor" /> Resume Session
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
