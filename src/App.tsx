/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  Mic, 
  Play, 
  RotateCcw, 
  Plus, 
  X, 
  ChevronRight, 
  TrendingUp, 
  Award, 
  Volume2,
  AlertCircle,
  Loader2,
  Settings,
  Target,
  Zap,
  Lightbulb,
  FileText,
  Activity,
  MessageSquare,
  Download,
  ChevronDown,
  ChevronUp,
  Pause
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.esm.js';

// Initialize Gemini
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

type SessionState = 'IDLE' | 'GENERATING_TOPIC' | 'PREPARING' | 'RECORDING' | 'ANALYZING' | 'FINISHED';
type Difficulty = 'Easy' | 'Medium' | 'Hard';

interface Feedback {
  overallScore: number;
  transcript: string;
  fillerWordsUsed: string[];
  fillerTimestamps?: { start: number; end: number; word: string }[];
  content: {
    analysis: string;
    examples: string[];
  };
  delivery: {
    analysis: string;
    fillerPercentage: number;
    paceAnalysis: string;
  };
  pronunciation: {
    score: number;
    mispronounced: { word: string; correct: string; feedback: string }[];
  };
  paceData: { time: number; pace: number }[];
  improvements: {
    content: string[];
    delivery: string[];
    pronunciation: string[];
  };
  overall: string;
  summary: {
    mainPoints: string[];
    overallMessage: string;
  };
}

const HighlightedTranscript = ({ text, fillers }: { text: string, fillers: string[] }) => {
  if (!text) return null;
  if (!fillers || fillers.length === 0) return <p className="text-sm leading-relaxed text-zinc-700">{text}</p>;
  
  const escapedFillers = fillers.map(f => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`\\b(${escapedFillers.join('|')})\\b`, 'gi');
  
  const parts = text.split(regex);
  
  return (
    <p className="text-sm leading-relaxed text-zinc-700">
      {parts.map((part, i) => {
        if (fillers.some(f => f.toLowerCase() === part.toLowerCase())) {
          return <span key={i} className="bg-red-100 text-red-700 font-medium px-1 rounded mx-[2px]">{part}</span>;
        }
        return <span key={i}>{part}</span>;
      })}
    </p>
  );
};

const WaveformPlayer = ({ audioUrl, fillerTimestamps }: { audioUrl: string, fillerTimestamps?: { start: number; end: number; word: string }[] }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!containerRef.current || !audioUrl) return;

    wavesurferRef.current = WaveSurfer.create({
      container: containerRef.current,
      waveColor: '#e4e4e7', // zinc-200
      progressColor: '#18181b', // zinc-900
      cursorColor: '#ef4444', // red-500
      barWidth: 2,
      barGap: 3,
      barRadius: 2,
      height: 60,
      url: audioUrl,
    });

    const wsRegions = wavesurferRef.current.registerPlugin(RegionsPlugin.create());

    wavesurferRef.current.on('decode', () => {
      if (fillerTimestamps && fillerTimestamps.length > 0) {
        fillerTimestamps.forEach((filler) => {
          wsRegions.addRegion({
            start: filler.start,
            end: filler.end,
            content: filler.word,
            color: 'rgba(239, 68, 68, 0.2)', // red-500 with opacity
            drag: false,
            resize: false,
          });
        });
      }
    });

    wavesurferRef.current.on('play', () => setIsPlaying(true));
    wavesurferRef.current.on('pause', () => setIsPlaying(false));
    wavesurferRef.current.on('finish', () => setIsPlaying(false));

    return () => {
      wavesurferRef.current?.destroy();
    };
  }, [audioUrl, fillerTimestamps]);

  const togglePlay = () => {
    wavesurferRef.current?.playPause();
  };

  return (
    <div className="flex items-center gap-4 w-full">
      <button 
        onClick={togglePlay}
        className="w-12 h-12 rounded-full bg-zinc-900 text-white flex items-center justify-center shrink-0 hover:bg-zinc-800 transition-colors shadow-sm"
      >
        {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-1" />}
      </button>
      <div ref={containerRef} className="flex-1" />
    </div>
  );
};

const CollapsibleSection = ({ title, items }: { title: string, items: string[] }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!items || items.length === 0) return null;

  return (
    <div className="border border-white/10 rounded-2xl overflow-hidden">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 transition-colors text-left"
      >
        <span className="text-sm font-bold text-white/90">{title}</span>
        {isOpen ? <ChevronUp size={16} className="text-white/50" /> : <ChevronDown size={16} className="text-white/50" />}
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 bg-black/20">
              <ul className="space-y-3">
                {items.map((item, i) => (
                  <li key={i} className="flex gap-3 items-start">
                    <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold shrink-0 text-white/70 mt-0.5">
                      {i + 1}
                    </div>
                    <span className="text-sm leading-relaxed text-white/80">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function App() {
  // Configuration State
  const [tags, setTags] = useState<string[]>(['technology', 'society']);
  const [tagInput, setTagInput] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [targetPace, setTargetPace] = useState<number>(130);
  
  // Session State
  const [sessionState, setSessionState] = useState<SessionState>('IDLE');
  const [currentTopic, setCurrentTopic] = useState<string | null>(null);
  const [timer, setTimer] = useState(0);
  const [liveNudge, setLiveNudge] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Handle Tags
  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim().toLowerCase())) {
      setTags([...tags, tagInput.trim().toLowerCase()]);
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  // Generate Topic & Start
  const generateTopicAndStart = async () => {
    setSessionState('GENERATING_TOPIC');
    setError(null);
    
    try {
      const tagContext = tags.length > 0
        ? `The prompt MUST be strictly related to one or a combination of these tags: ${tags.join(', ')}.`
        : `The prompt should be completely random and unexpected.`;

      const prompt = `Generate a highly engaging impromptu speaking prompt of ${difficulty} difficulty.
      ${tagContext}
      Use diverse linguistic structures (e.g., a controversial debate motion, a bizarre hypothetical scenario, a deep philosophical question, a "this or that" choice, or a roleplay scenario).
      Make it thought-provoking, contextually aware, and creative. Provide deeper insights, especially for advanced difficulty levels.
      CRITICAL: The prompt MUST be between 140 and 155 characters in length. Do not exceed 160 characters.
      Return ONLY the prompt text, nothing else.`;
      
      const result = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt
      });
      
      const generated = result.text?.trim() || "Discuss the impact of modern technology on society.";
      setCurrentTopic(generated);
      
      // Request mic permissions
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      
      setSessionState('PREPARING');
      setTimer(10);
      setFeedback(null);
      setLiveNudge(null);
    } catch (err) {
      console.error(err);
      setError("Failed to generate topic or access microphone. Please ensure microphone permissions are granted.");
      setSessionState('IDLE');
    }
  };

  // Timer logic
  useEffect(() => {
    if (sessionState === 'PREPARING') {
      if (timer > 0) {
        timerIntervalRef.current = setTimeout(() => setTimer(timer - 1), 1000);
      } else {
        startRecording();
      }
    } else if (sessionState === 'RECORDING') {
      if (timer > 0) {
        timerIntervalRef.current = setTimeout(() => setTimer(timer - 1), 1000);
        
        // Live Nudging for Easy Mode
        if (difficulty === 'Easy' && (timer === 45 || timer === 30 || timer === 15)) {
          generateNudge();
        }
      } else {
        stopRecording();
      }
    }
    return () => {
      if (timerIntervalRef.current) clearTimeout(timerIntervalRef.current);
    };
  }, [timer, sessionState, difficulty]);

  const startRecording = () => {
    setSessionState('RECORDING');
    setTimer(60);
    audioChunksRef.current = [];
    
    // Use a timeslice of 1000ms so chunks are available for live nudging
    mediaRecorderRef.current!.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunksRef.current.push(event.data);
      }
    };
    
    mediaRecorderRef.current!.start(1000);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
        analyzeSpeech(audioBlob);
      };
      mediaRecorderRef.current.stop();
      setSessionState('ANALYZING');
      
      // Stop all tracks to release microphone
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const generateNudge = async () => {
    if (audioChunksRef.current.length === 0) return;
    try {
      const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        const result = await genAI.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: [
            {
              parts: [
                { text: `The user is giving a 1-minute impromptu speech on the topic: "${currentTopic}". Based on the audio so far, provide a very brief 2-5 word hint or idea of what they should talk about next to keep the speech flowing. Return ONLY the short hint text.` },
                { inlineData: { mimeType: "audio/webm", data: base64Audio } }
              ]
            }
          ]
        });
        setLiveNudge(result.text?.trim() || null);
      };
    } catch (err) {
      console.error("Nudge generation failed", err);
    }
  };

  const analyzeSpeech = async (blob: Blob) => {
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        
        const model = "gemini-3-flash-preview";
        const prompt = `
          You are an expert impromptu speaking coach. I have just finished a 1-minute speech on the topic: "${currentTopic}".
          My target speaking pace was ${targetPace} words per minute.
          Analyze the provided audio of my speech and provide detailed, nuanced, contextually aware, and highly personalized feedback. Provide deeper insights into the arguments and ideas presented, especially considering the complexity of the topic.
          
          Return the feedback in JSON format with the following structure:
          {
            "overallScore": 85,
            "transcript": "The full exact text of what was said.",
            "fillerWordsUsed": ["um", "uh", "like"],
            "fillerTimestamps": [{"start": 1.5, "end": 2.0, "word": "um"}],
            "content": {
              "analysis": "A deep dive into the arguments and ideas presented. Be specific.",
              "examples": ["Specific examples of where the argument could be strengthened", "Specific examples of strong points made"]
            },
            "delivery": {
              "analysis": "Nuanced analysis of pace, tone, clarity, and energy.",
              "fillerPercentage": 12.5,
              "paceAnalysis": "Detailed feedback on speaking speed compared to the target of ${targetPace} WPM."
            },
            "pronunciation": {
              "score": 85,
              "mispronounced": [{"word": "example", "correct": "ex-am-ple", "feedback": "You swallowed the middle syllable."}]
            },
            "paceData": [
              {"time": 0, "pace": 120},
              {"time": 10, "pace": 140},
              {"time": 20, "pace": 130},
              {"time": 30, "pace": 160},
              {"time": 40, "pace": 150},
              {"time": 50, "pace": 145},
              {"time": 60, "pace": 140}
            ],
            "improvements": {
              "content": ["Specific actionable tip for content"],
              "delivery": ["Specific actionable tip for delivery"],
              "pronunciation": ["Specific actionable tip for pronunciation"]
            },
            "overall": "A summary of the performance with a motivational tone.",
            "summary": {
              "mainPoints": ["Point 1", "Point 2"],
              "overallMessage": "The core message of the speech"
            }
          }
          
          Ensure the paceData contains about 7-10 data points representing words per minute (WPM) at different intervals of the 1-minute speech.
        `;

        const result = await genAI.models.generateContent({
          model,
          contents: [
            {
              parts: [
                { text: prompt },
                { inlineData: { mimeType: "audio/webm", data: base64Audio } }
              ]
            }
          ],
          config: {
            responseMimeType: "application/json"
          }
        });

        const cleanText = result.text?.replace(/```json\n?|\n?```/g, '').trim() || '{}';
        const feedbackData = JSON.parse(cleanText);
        setFeedback(feedbackData);
        setSessionState('FINISHED');
      };
    } catch (err) {
      console.error(err);
      setError("Failed to analyze speech. Please try again.");
      setSessionState('IDLE');
    }
  };

  const resetSession = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.stream) {
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl(null);
    setSessionState('IDLE');
    setCurrentTopic(null);
    setFeedback(null);
    setError(null);
    setLiveNudge(null);
  };

  const downloadAudio = () => {
    if (!audioUrl) return;
    const a = document.createElement('a');
    a.href = audioUrl;
    a.download = `minute-speech-${new Date().getTime()}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-zinc-900 rounded-xl flex items-center justify-center shadow-sm">
                <span className="text-white font-black text-xl tracking-tighter">MS</span>
              </div>
              <h1 className="text-4xl font-black tracking-tight text-zinc-900">Minute Speech</h1>
            </div>
            <p className="text-zinc-500 text-lg font-medium">Dynamic topics. Real-time nudges. Deep analysis.</p>
          </div>
        </header>

        <main className="space-y-8">
          {/* Top Horizontal Configuration */}
          <section className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-200">
            <div className="flex items-center gap-2 pb-4 mb-4 border-b border-zinc-100">
              <Settings size={18} className="text-zinc-900" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900">Session Config</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Tags Input */}
              <div className="space-y-4">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Topic Tags</label>
                <div className="flex gap-2">
                  <input 
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addTag()}
                    placeholder="e.g., climate, AI, school"
                    className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-zinc-900 transition-colors"
                  />
                  <button 
                    onClick={addTag}
                    className="bg-zinc-900 text-white px-3 rounded-xl hover:bg-zinc-800 transition-colors"
                  >
                    <Plus size={18} />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  {tags.map(tag => (
                    <span key={tag} className="bg-zinc-100 text-zinc-700 px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1">
                      {tag}
                      <X size={12} className="cursor-pointer hover:text-red-500 transition-colors" onClick={() => removeTag(tag)} />
                    </span>
                  ))}
                  {tags.length > 0 && (
                    <button onClick={() => setTags([])} className="text-[10px] font-bold text-zinc-500 hover:text-zinc-900 uppercase tracking-wider ml-1">Clear All</button>
                  )}
                  {tags.length === 0 && <span className="text-xs text-zinc-400 italic">No tags. Topic will be completely random!</span>}
                </div>
              </div>

              {/* Difficulty */}
              <div className="space-y-4">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Difficulty</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map(level => (
                    <button
                      key={level}
                      onClick={() => setDifficulty(level)}
                      className={`py-2 rounded-xl text-xs font-bold transition-all ${
                        difficulty === level 
                          ? 'bg-zinc-900 text-white shadow-md' 
                          : 'bg-zinc-50 text-zinc-500 hover:bg-zinc-200 border border-zinc-200'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
                {difficulty === 'Easy' && (
                  <p className="text-[10px] text-zinc-500 flex items-center gap-1">
                    <Lightbulb size={10} className="text-amber-500" /> Easy mode includes live AI nudges while speaking.
                  </p>
                )}
              </div>

              {/* Target Pace */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Target Pace</label>
                  <span className="text-xs font-bold bg-zinc-100 px-2 py-1 rounded-md">{targetPace} WPM</span>
                </div>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <button onClick={() => setTargetPace(110)} className={`py-1.5 text-[10px] rounded-lg font-bold transition-all ${targetPace === 110 ? 'bg-zinc-900 text-white' : 'bg-zinc-50 text-zinc-500 hover:bg-zinc-200 border border-zinc-200'}`}>Formal</button>
                  <button onClick={() => setTargetPace(130)} className={`py-1.5 text-[10px] rounded-lg font-bold transition-all ${targetPace === 130 ? 'bg-zinc-900 text-white' : 'bg-zinc-50 text-zinc-500 hover:bg-zinc-200 border border-zinc-200'}`}>Conversational</button>
                  <button onClick={() => setTargetPace(160)} className={`py-1.5 text-[10px] rounded-lg font-bold transition-all ${targetPace === 160 ? 'bg-zinc-900 text-white' : 'bg-zinc-50 text-zinc-500 hover:bg-zinc-200 border border-zinc-200'}`}>Rapid Fire</button>
                </div>
                <input 
                  type="range" 
                  min="100" 
                  max="200" 
                  step="5"
                  value={targetPace}
                  onChange={(e) => setTargetPace(Number(e.target.value))}
                  className="w-full accent-zinc-900"
                />
                <div className="flex justify-between text-[10px] text-zinc-400 font-medium">
                  <span>Slow (100)</span>
                  <span>Fast (200)</span>
                </div>
              </div>
            </div>
          </section>

          {/* Main Content: Session & Feedback */}
          <section className="space-y-8">
            <div className="bg-white rounded-[40px] p-8 md:p-12 shadow-sm border border-zinc-200 min-h-[600px] flex flex-col relative overflow-hidden">
              <AnimatePresence mode="wait">
                {sessionState === 'IDLE' && (
                  <motion.div 
                    key="idle"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.05 }}
                    className="flex-1 flex flex-col items-center justify-center text-center space-y-10"
                  >
                    <div className="w-32 h-32 rounded-full bg-zinc-50 flex items-center justify-center border border-zinc-200">
                      <Zap size={48} className="text-zinc-900" />
                    </div>
                    <div className="space-y-4">
                      <h3 className="text-4xl font-bold tracking-tight">Generate on the spot</h3>
                      <p className="text-zinc-500 max-w-md mx-auto text-lg">
                        We'll craft a unique topic based on your tags (or completely random if none). You'll have 10s to prepare and 60s to speak.
                      </p>
                    </div>
                    <button 
                      onClick={generateTopicAndStart}
                      className="bg-zinc-900 text-white px-10 py-5 rounded-full font-bold text-lg shadow-xl shadow-black/10 hover:bg-zinc-800 transition-all transform hover:-translate-y-1 active:translate-y-0 flex items-center gap-3"
                    >
                      <Play size={20} fill="currentColor" /> Generate Topic & Start
                    </button>
                  </motion.div>
                )}

                {sessionState === 'GENERATING_TOPIC' && (
                  <motion.div 
                    key="generating"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex-1 flex flex-col items-center justify-center text-center space-y-6"
                  >
                    <Loader2 size={64} className="text-zinc-900 animate-spin" />
                    <h3 className="text-2xl font-bold">Crafting your prompt...</h3>
                  </motion.div>
                )}

                {(sessionState === 'PREPARING' || sessionState === 'RECORDING') && (
                  <motion.div 
                    key="active"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-1 flex flex-col items-center justify-between relative"
                  >
                    <div className="text-center space-y-6 w-full">
                      <div className={`inline-block px-4 py-1 rounded-full text-[10px] font-bold tracking-[3px] uppercase ${
                        sessionState === 'PREPARING' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {sessionState === 'PREPARING' ? 'Preparation Phase' : 'Recording Live'}
                      </div>
                      <div className="bg-zinc-50 p-6 rounded-3xl border border-zinc-200 w-full">
                        <h3 className="text-3xl md:text-4xl font-bold leading-tight tracking-tight text-zinc-900">
                          "{currentTopic}"
                        </h3>
                      </div>
                    </div>

                    <div className="relative flex items-center justify-center py-12">
                      <div className="w-64 h-64 rounded-full border-8 border-zinc-100 flex items-center justify-center">
                        <div className="text-center">
                          <span className="text-8xl font-bold tracking-tighter tabular-nums">{timer}</span>
                          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold mt-2">Seconds Left</div>
                        </div>
                      </div>
                      <svg className="absolute w-64 h-64 transform -rotate-90 pointer-events-none">
                        <motion.circle
                          cx="128"
                          cy="128"
                          r="124"
                          stroke="currentColor"
                          strokeWidth="8"
                          fill="transparent"
                          strokeDasharray={779.11}
                          animate={{ 
                            strokeDashoffset: 779.11 - (779.11 * timer) / (sessionState === 'PREPARING' ? 10 : 60) 
                          }}
                          transition={{ duration: 1, ease: "linear" }}
                          className={sessionState === 'PREPARING' ? 'text-amber-400' : 'text-red-500'}
                        />
                      </svg>
                    </div>

                    {/* Live Nudge UI */}
                    <AnimatePresence>
                      {sessionState === 'RECORDING' && liveNudge && (
                        <motion.div 
                          initial={{ opacity: 0, y: 20, scale: 0.9 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 20, scale: 0.9 }}
                          className="absolute bottom-24 bg-amber-50 border border-amber-200 px-6 py-4 rounded-2xl shadow-lg flex items-center gap-4 max-w-md w-full"
                        >
                          <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                            <Lightbulb size={20} className="text-amber-600" />
                          </div>
                          <div>
                            <div className="text-[10px] uppercase font-bold text-amber-600 tracking-wider mb-1">Live Hint</div>
                            <p className="text-sm font-medium text-amber-900">{liveNudge}</p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="w-full flex justify-center gap-4 mt-8">
                      {sessionState === 'PREPARING' ? (
                        <button 
                          onClick={resetSession}
                          className="px-10 py-4 rounded-2xl bg-zinc-100 text-zinc-700 font-bold text-sm hover:bg-zinc-200 transition-all"
                        >
                          Cancel
                        </button>
                      ) : (
                        <button 
                          onClick={stopRecording}
                          className="px-10 py-4 rounded-2xl bg-zinc-100 text-zinc-700 font-bold text-sm hover:bg-zinc-200 transition-all"
                        >
                          Finish Early
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}

                {sessionState === 'ANALYZING' && (
                  <motion.div 
                    key="analyzing"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex-1 flex flex-col items-center justify-center text-center space-y-8"
                  >
                    <div className="relative">
                      <Loader2 size={80} className="text-zinc-900 animate-spin" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-4 h-4 bg-black rounded-full animate-pulse"></div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-3xl font-bold tracking-tight">Synthesizing Feedback</h3>
                      <p className="text-zinc-500 text-lg">Analyzing transcript, pace, and delivery...</p>
                    </div>
                  </motion.div>
                )}

                {sessionState === 'FINISHED' && feedback && (
                  <motion.div 
                    key="finished"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex-1 space-y-12"
                  >
                    {/* Feedback Header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-zinc-100 pb-8">
                      <div className="space-y-2">
                        <h3 className="text-3xl font-bold tracking-tight">Session Analysis</h3>
                        <p className="text-zinc-500 font-medium text-sm max-w-lg">Topic: {currentTopic}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <button 
                          onClick={downloadAudio}
                          className="flex items-center gap-2 bg-zinc-100 text-zinc-900 px-4 py-3 rounded-2xl font-bold text-sm hover:bg-zinc-200 transition-all border border-zinc-200"
                        >
                          <Download size={16} /> Save Recording
                        </button>
                        <div className="bg-zinc-900 px-6 py-3 rounded-2xl text-center shadow-sm">
                          <div className="text-[10px] uppercase tracking-widest text-white/60 font-bold">Overall Score</div>
                          <div className="text-3xl font-black text-white">{feedback.overallScore}<span className="text-lg text-white/40">/100</span></div>
                        </div>
                        <button 
                          onClick={resetSession}
                          className="bg-zinc-100 text-zinc-900 p-4 rounded-2xl hover:bg-zinc-200 transition-all"
                        >
                          <RotateCcw size={20} />
                        </button>
                      </div>
                    </div>

                    {/* Audio Playback */}
                    {audioUrl && (
                      <div className="bg-white p-6 rounded-[32px] border border-zinc-200 shadow-sm space-y-4">
                        <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                          <Volume2 size={14} /> Playback
                        </h4>
                        <WaveformPlayer audioUrl={audioUrl} fillerTimestamps={feedback.fillerTimestamps} />
                      </div>
                    )}

                    {/* Speech Summary */}
                    {feedback.summary && (
                      <div className="bg-white p-8 rounded-[32px] border border-zinc-200 shadow-sm space-y-4">
                        <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                          <FileText size={14} /> Speech Summary
                        </h4>
                        <p className="text-sm font-bold text-zinc-900 leading-relaxed">{feedback.summary.overallMessage}</p>
                        <ul className="space-y-2 mt-4">
                          {feedback.summary.mainPoints?.map((point, i) => (
                            <li key={i} className="flex gap-3 text-sm text-zinc-600">
                              <div className="w-1.5 h-1.5 rounded-full bg-zinc-900 mt-2 shrink-0" />
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Transcript Section */}
                    <div className="bg-zinc-50 p-8 rounded-[32px] border border-zinc-200 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                          <FileText size={14} /> Speech Transcript
                        </h4>
                        {feedback.fillerWordsUsed.length > 0 && (
                          <div className="flex items-center gap-2 text-[10px] font-bold text-red-600 bg-red-50 px-3 py-1 rounded-full">
                            <div className="w-2 h-2 rounded-full bg-red-500"></div>
                            Filler words highlighted
                          </div>
                        )}
                      </div>
                      <HighlightedTranscript text={feedback.transcript} fillers={feedback.fillerWordsUsed} />
                    </div>

                    {/* Pace Visualization */}
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-zinc-900 flex items-center gap-2">
                        <Activity size={16} /> Speaking Pace vs Target ({targetPace} WPM)
                      </h4>
                      <div className="h-56 w-full bg-white rounded-[32px] p-6 border border-zinc-200 shadow-sm">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={feedback.paceData} margin={{ top: 20, right: 20, bottom: 0, left: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
                            <XAxis dataKey="time" hide />
                            <YAxis domain={['dataMin - 20', 'dataMax + 20']} hide />
                            <Tooltip 
                              contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.05)' }}
                              labelFormatter={(val) => `${val}s`}
                            />
                            <ReferenceLine 
                              y={targetPace} 
                              stroke="#ef4444" 
                              strokeDasharray="4 4" 
                              label={{ position: 'top', value: 'Target Pace', fill: '#ef4444', fontSize: 10, fontWeight: 'bold' }} 
                            />
                            <Line 
                              type="monotone" 
                              dataKey="pace" 
                              stroke="#18181b" 
                              strokeWidth={3}
                              dot={{ r: 4, fill: '#18181b', strokeWidth: 0 }}
                              activeDot={{ r: 6 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Detailed Feedback Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {/* Content & Examples */}
                      <div className="space-y-6">
                        <div className="bg-white p-8 rounded-[32px] border border-zinc-200 shadow-sm space-y-4">
                          <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                            <MessageSquare size={14} /> Content & Reasoning
                          </h4>
                          <p className="text-sm leading-relaxed text-zinc-700">{feedback.content.analysis}</p>
                          <div className="pt-4 space-y-3">
                            <h5 className="text-[10px] font-bold uppercase text-zinc-900">Specific Examples</h5>
                            {feedback.content.examples?.map((ex, i) => (
                              <div key={i} className="flex gap-3 text-xs text-zinc-500 bg-zinc-50 p-3 rounded-xl">
                                <ChevronRight size={14} className="shrink-0 text-zinc-900" />
                                <span>{ex}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="bg-white p-8 rounded-[32px] border border-zinc-200 shadow-sm space-y-4">
                          <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                            <Award size={14} /> Pronunciation Details
                          </h4>
                          <div className="space-y-4">
                            {feedback.pronunciation.mispronounced?.map((item, i) => (
                              <div key={i} className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold text-red-500 line-through">{item.word}</span>
                                  <ChevronRight size={12} className="text-zinc-400" />
                                  <span className="text-sm font-bold text-green-600">{item.correct}</span>
                                </div>
                                <p className="text-xs text-zinc-500">{item.feedback}</p>
                              </div>
                            ))}
                            {(!feedback.pronunciation.mispronounced || feedback.pronunciation.mispronounced.length === 0) && (
                              <p className="text-sm text-zinc-500 italic">Excellent pronunciation! No major errors detected.</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Delivery & Improvements */}
                      <div className="space-y-6">
                        <div className="bg-white p-8 rounded-[32px] border border-zinc-200 shadow-sm space-y-6">
                          <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                            <Volume2 size={14} /> Delivery & Flow
                          </h4>
                          
                          <div className="flex items-center gap-6">
                            <div className="text-center">
                              <div className="text-3xl font-bold tracking-tighter">{feedback.delivery.fillerPercentage}%</div>
                              <div className="text-[9px] uppercase font-bold text-zinc-400">Filler Usage</div>
                            </div>
                            <div className="flex-1">
                              <p className="text-xs text-zinc-500 italic border-l-2 border-zinc-200 pl-4">{feedback.delivery.paceAnalysis}</p>
                            </div>
                          </div>

                          <p className="text-sm leading-relaxed text-zinc-700">{feedback.delivery.analysis}</p>
                        </div>

                        <div className="bg-zinc-900 p-8 rounded-[32px] text-white space-y-6 shadow-xl shadow-black/10">
                          <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Action Plan</h4>
                          <div className="space-y-3">
                            <CollapsibleSection title="Content Improvements" items={feedback.improvements?.content || []} />
                            <CollapsibleSection title="Delivery Improvements" items={feedback.improvements?.delivery || []} />
                            <CollapsibleSection title="Pronunciation Improvements" items={feedback.improvements?.pronunciation || []} />
                          </div>
                          <div className="pt-6 border-t border-white/10">
                            <p className="text-sm italic text-white/60">"{feedback.overall}"</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {error && (
                <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-full max-w-md p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm shadow-lg">
                  <AlertCircle size={18} />
                  {error}
                  <button onClick={() => setError(null)} className="ml-auto"><X size={14} /></button>
                </div>
              )}
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="mt-24 pt-12 border-t border-zinc-200 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="text-[10px] uppercase tracking-[4px] text-zinc-400 font-bold">
            Minute Speech v3.0
          </div>
          <div className="flex gap-12">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold">Engine</div>
              <div className="text-xs font-bold">Gemini 3 Flash</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold">Audio</div>
              <div className="text-xs font-bold">Web Audio API</div>
            </div>
          </div>
        </footer>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        
        body {
          font-family: 'Inter', sans-serif;
        }

        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e4e4e7;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #d4d4d8;
        }
      `}</style>
    </div>
  );
}
