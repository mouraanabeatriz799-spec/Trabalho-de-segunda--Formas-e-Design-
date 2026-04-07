/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Shuffle, 
  Copy, 
  Download, 
  Settings2, 
  Palette, 
  Check,
  Github,
  Twitter,
  ExternalLink,
  History,
  Sparkles,
  Play,
  Pause,
  Trash2,
  Clock,
  Layers,
  Zap
} from "lucide-react";
import { GoogleGenAI, Type } from "@google/genai";
import { generateBlobPath, BlobConfig } from "./lib/blob-utils";
import { PALETTES, AI_SYSTEM_INSTRUCTION } from "./constants";

interface HistoryItem extends BlobConfig {
  color: string;
  timestamp: number;
}

export default function App() {
  // Core State
  const [seed, setSeed] = useState(Math.random() * 1000);
  const [complexity, setComplexity] = useState(6);
  const [contrast, setContrast] = useState(0.4);
  const [color, setColor] = useState("#6366f1");
  
  // Feature States
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [animationSpeed, setAnimationSpeed] = useState(2000);
  const [activePaletteIndex, setActivePaletteIndex] = useState(0);
  
  // UI States
  const [isCopied, setIsCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const blobSize = 500;
  const path = generateBlobPath({ seed, complexity, contrast, size: blobSize });

  // Auto-save to history (debounced)
  const lastSavedRef = useRef<string>("");
  useEffect(() => {
    const timer = setTimeout(() => {
      const currentConfig = JSON.stringify({ seed, complexity, contrast, color });
      if (currentConfig !== lastSavedRef.current) {
        setHistory(prev => {
          const newItem: HistoryItem = { seed, complexity, contrast, color, size: blobSize, timestamp: Date.now() };
          // Keep only last 20 items
          return [newItem, ...prev.slice(0, 19)];
        });
        lastSavedRef.current = currentConfig;
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [seed, complexity, contrast, color]);

  // Animation Logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying) {
      interval = setInterval(() => {
        setSeed(prev => prev + 0.1); // Small increments for smoother morphing if the generator was continuous, 
        // but our generator is discrete based on seed. For morphing, we just need a new path.
        // Let's use a bigger increment to see the change.
        setSeed(Math.random() * 1000);
      }, animationSpeed);
    }
    return () => clearInterval(interval);
  }, [isPlaying, animationSpeed]);

  const randomize = useCallback(() => {
    setSeed(Math.random() * 1000);
  }, []);

  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setIsAiLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: aiPrompt,
        config: {
          systemInstruction: AI_SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              complexity: { type: Type.NUMBER },
              contrast: { type: Type.NUMBER },
              color: { type: Type.STRING }
            },
            required: ["complexity", "contrast", "color"]
          }
        }
      });
      
      const result = JSON.parse(response.text || "{}");
      if (result.complexity) setComplexity(Math.min(12, Math.max(3, result.complexity)));
      if (result.contrast !== undefined) setContrast(Math.min(0.8, Math.max(0, result.contrast)));
      if (result.color) setColor(result.color);
      setSeed(Math.random() * 1000);
    } catch (err) {
      console.error("AI Generation failed:", err);
    } finally {
      setIsAiLoading(false);
    }
  };

  const copyToClipboard = async () => {
    const svgString = `<svg viewBox="0 0 ${blobSize} ${blobSize}" xmlns="http://www.w3.org/2000/svg"><path fill="${color}" d="${path}"/></svg>`;
    try {
      await navigator.clipboard.writeText(svgString);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy!", err);
    }
  };

  const downloadSvg = () => {
    setIsDownloading(true);
    const svgString = `<svg viewBox="0 0 ${blobSize} ${blobSize}" xmlns="http://www.w3.org/2000/svg"><path fill="${color}" d="${path}"/></svg>`;
    const blob = new Blob([svgString], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `blob-${Math.floor(seed)}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setTimeout(() => setIsDownloading(false), 1000);
  };

  const restoreFromHistory = (item: HistoryItem) => {
    setSeed(item.seed);
    setComplexity(item.complexity);
    setContrast(item.contrast);
    setColor(item.color);
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#1a1a1a] font-sans selection:bg-indigo-100 selection:text-indigo-900 overflow-x-hidden">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 px-6 py-4 flex items-center justify-between bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <div className="w-4 h-4 bg-white rounded-full opacity-80" />
          </div>
          <h1 className="text-lg font-bold tracking-tight">Blobmaker Pro</h1>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsHistoryOpen(!isHistoryOpen)}
            className={`p-2 rounded-xl transition-all ${isHistoryOpen ? 'bg-indigo-100 text-indigo-600' : 'text-slate-400 hover:text-slate-900'}`}
          >
            <History className="w-5 h-5" />
          </button>
          <div className="w-px h-6 bg-slate-200" />
          <a href="#" className="text-slate-400 hover:text-slate-900 transition-colors">
            <Twitter className="w-5 h-5" />
          </a>
          <a href="#" className="text-slate-400 hover:text-slate-900 transition-colors">
            <Github className="w-5 h-5" />
          </a>
        </div>
      </header>

      <main className="pt-24 pb-12 px-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-12 items-start min-h-[calc(100vh-80px)]">
        
        {/* Display Area */}
        <section className="relative flex flex-col gap-6 w-full">
          <div className="relative flex items-center justify-center aspect-square lg:aspect-auto min-h-[400px] lg:min-h-[600px] bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden group">
            {/* Background Grid */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
                 style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
            
            <div className="relative w-full max-w-[500px] aspect-square">
              <svg viewBox={`0 0 ${blobSize} ${blobSize}`} className="w-full h-full drop-shadow-2xl">
                <motion.path
                  d={path}
                  fill={color}
                  animate={{ d: path }}
                  transition={{ 
                    type: "spring", 
                    stiffness: 60, 
                    damping: 15,
                    mass: 1
                  }}
                />
              </svg>
            </div>

            {/* Floating Action Buttons */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <button 
                onClick={randomize}
                className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xl hover:bg-slate-50 hover:-translate-y-1 active:translate-y-0 transition-all group/btn"
                title="Randomize Shape"
              >
                <Shuffle className="w-6 h-6 text-slate-600 group-hover/btn:rotate-180 transition-transform duration-500" />
              </button>
              <button 
                onClick={copyToClipboard}
                className="px-6 py-4 bg-indigo-600 text-white rounded-2xl shadow-xl hover:bg-indigo-700 hover:-translate-y-1 active:translate-y-0 transition-all flex items-center gap-2 font-semibold"
              >
                {isCopied ? (
                  <>
                    <Check className="w-5 h-5" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-5 h-5" />
                    <span>Copy SVG</span>
                  </>
                )}
              </button>
              <button 
                onClick={downloadSvg}
                className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xl hover:bg-slate-50 hover:-translate-y-1 active:translate-y-0 transition-all group/btn"
                title="Download SVG"
              >
                <Download className={`w-6 h-6 text-slate-600 ${isDownloading ? 'animate-bounce' : ''}`} />
              </button>
            </div>
          </div>

          {/* AI Generator Bar */}
          <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="p-2 bg-indigo-50 rounded-xl">
              <Sparkles className="w-5 h-5 text-indigo-600" />
            </div>
            <input 
              type="text" 
              placeholder="Describe a style (e.g. 'soft and minimalist' or 'chaotic neon')..."
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAiGenerate()}
              className="flex-1 bg-transparent outline-none text-sm font-medium placeholder:text-slate-400"
            />
            <button 
              onClick={handleAiGenerate}
              disabled={isAiLoading}
              className="px-6 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 disabled:opacity-50 transition-all flex items-center gap-2"
            >
              {isAiLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Generate</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Controls Area */}
        <aside className="flex flex-col gap-8 sticky top-24">
          <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm flex flex-col gap-10">
            
            {/* Animation Control */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-900">
                  <Play className="w-5 h-5 text-indigo-600" />
                  <span className="font-bold tracking-tight">Animation</span>
                </div>
                <button 
                  onClick={() => setIsPlaying(!isPlaying)}
                  className={`p-2 rounded-xl transition-all ${isPlaying ? 'bg-red-50 text-red-600' : 'bg-indigo-50 text-indigo-600'}`}
                >
                  {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                </button>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-widest">
                  <span>Speed</span>
                  <span>{animationSpeed}ms</span>
                </div>
                <input 
                  type="range" 
                  min="500" 
                  max="5000" 
                  step="100"
                  value={animationSpeed}
                  onChange={(e) => setAnimationSpeed(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>
            </div>

            {/* Complexity Control */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-900">
                  <Settings2 className="w-5 h-5 text-indigo-600" />
                  <span className="font-bold tracking-tight">Complexity</span>
                </div>
                <span className="text-sm font-mono bg-slate-100 px-2 py-1 rounded text-slate-600">{complexity}</span>
              </div>
              <input 
                type="range" 
                min="3" 
                max="12" 
                step="1"
                value={complexity}
                onChange={(e) => setComplexity(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
            </div>

            {/* Smoothness Control */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-900">
                  <Layers className="w-5 h-5 text-indigo-600" />
                  <span className="font-bold tracking-tight">Contrast</span>
                </div>
                <span className="text-sm font-mono bg-slate-100 px-2 py-1 rounded text-slate-600">{Math.round(contrast * 100)}%</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="0.8" 
                step="0.01"
                value={contrast}
                onChange={(e) => setContrast(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
            </div>

            {/* Smart Palettes */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-900">
                  <Palette className="w-5 h-5 text-indigo-600" />
                  <span className="font-bold tracking-tight">Smart Palettes</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {PALETTES.map((p, i) => (
                  <button
                    key={p.name}
                    onClick={() => {
                      setActivePaletteIndex(i);
                      setColor(p.colors[0]);
                    }}
                    className={`px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all ${activePaletteIndex === i ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-6 gap-3">
                {PALETTES[activePaletteIndex].colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`aspect-square rounded-xl transition-all hover:scale-110 active:scale-95 ${color === c ? 'ring-4 ring-indigo-100 border-2 border-white shadow-sm' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* History Sidebar */}
      <AnimatePresence>
        {isHistoryOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsHistoryOpen(false)}
              className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-white shadow-2xl z-[70] p-8 flex flex-col gap-8"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
                    <Clock className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl font-bold tracking-tight">Version History</h2>
                </div>
                <button 
                  onClick={() => setHistory([])}
                  className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                  title="Clear History"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
                {history.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center gap-4 opacity-40">
                    <History className="w-12 h-12" />
                    <p className="text-sm font-medium">No history yet.<br/>Start creating to see versions here.</p>
                  </div>
                ) : (
                  history.map((item, idx) => (
                    <button
                      key={item.timestamp}
                      onClick={() => restoreFromHistory(item)}
                      className="w-full p-4 rounded-2xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all flex items-center gap-4 group"
                    >
                      <div className="w-16 h-16 rounded-xl bg-white border border-slate-100 flex items-center justify-center overflow-hidden">
                        <svg viewBox={`0 0 ${blobSize} ${blobSize}`} className="w-12 h-12">
                          <path d={generateBlobPath(item)} fill={item.color} />
                        </svg>
                      </div>
                      <div className="flex-1 text-left">
                        <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
                          {new Date(item.timestamp).toLocaleTimeString()}
                        </div>
                        <div className="text-sm font-bold text-slate-700">
                          Version {history.length - idx}
                        </div>
                        <div className="text-[10px] text-slate-400 font-medium">
                          C: {item.complexity} • S: {Math.round(item.contrast * 100)}%
                        </div>
                      </div>
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="p-2 bg-white rounded-lg shadow-sm text-indigo-600">
                          <Shuffle className="w-4 h-4" />
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #cbd5e1;
        }
      `}} />
    </div>
  );
}
