
import React, { useState, useRef, useEffect } from 'react';
import { AgentStatus, LatentParams, VaultItem, CategorizedDNA } from '../types';
import { orchestratePrompt, visualAnalysisJudge, extractDeepDNA, optimizeVisualPrompt } from '../geminiService';
import AgentFeed from './AgentFeed';
import ZModeModal from './ZModeModal';
import MetricsDashboard from './MetricsDashboard';
import PoseControlPanel from './PoseControlPanel';
import ProcessingControl from './ProcessingControl';

interface WorkspaceProps {
  onSave: (item: VaultItem) => Promise<void>;
  vault: VaultItem[];
  prompt: string;
  setPrompt: (val: string) => void;
  currentImage: string | null;
  setCurrentImage: (val: string | null) => void;
  originalSource: string | null;
  setOriginalSource: (val: string | null) => void;
  logs: AgentStatus[];
  setLogs: React.Dispatch<React.SetStateAction<AgentStatus[]>>;
  params: LatentParams;
  setParams: React.Dispatch<React.SetStateAction<LatentParams>>;
  groundingLinks: {title: string, uri: string}[];
  setGroundingLinks: (val: {title: string, uri: string}[]) => void;
  onReloadApp: () => void;
}

const Workspace: React.FC<WorkspaceProps> = ({ 
  onSave, vault, prompt, setPrompt, currentImage, setCurrentImage,
  originalSource, setOriginalSource, logs, setLogs, params, setParams,
  groundingLinks, setGroundingLinks, onReloadApp
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isArchitecting, setIsArchitecting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [isZModeOpen, setIsZModeOpen] = useState(false);
  const [sliderPos, setSliderPos] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const [isBiopsyActive, setIsBiopsyActive] = useState(false);
  
  const sliderRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadingMessages = ["Latent DNA Sync...", "Implacable QC Analysis...", "Securing Identity...", "Final Synthesis...", "Agent Consensus Check..."];

  useEffect(() => {
    let interval: any;
    if (isProcessing || isBiopsyActive) {
      setLoadingStep(0);
      interval = setInterval(() => {
        setLoadingStep(prev => (prev + 1) % loadingMessages.length);
      }, 2000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isProcessing, isBiopsyActive]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const result = ev.target?.result as string;
        setCurrentImage(result);
        setOriginalSource(result);
        setIsBiopsyActive(true);
        setLogs([{ type: 'Visual Archivist', status: 'processing', message: 'Initiating Full DNA Biopsy...', timestamp: Date.now(), department: 'Advanced' }]);
        try {
          const dna = await extractDeepDNA(result);
          setParams(prev => ({ ...prev, dna }));
          setLogs(prev => [...prev, { type: 'Visual Archivist', status: 'completed', message: `DNA Sequenced. Categorization Stable.`, timestamp: Date.now(), department: 'Advanced' }]);
        } catch (err) { console.error(err); } finally { setIsBiopsyActive(false); }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleArchitectPrompt = async () => {
    if (!prompt.trim() || isArchitecting) return;
    setIsArchitecting(true);
    setLogs(prev => [...prev, { type: 'Meta-Prompt Translator', status: 'processing', message: 'Analyzing visual context for prompt expansion...', timestamp: Date.now(), department: 'Advanced' }]);
    try {
      const refined = await optimizeVisualPrompt(prompt, currentImage);
      setPrompt(refined);
      setLogs(prev => [...prev, { type: 'Meta-Prompt Translator', status: 'completed', message: 'Cinematic directive reconstructed successfully.', timestamp: Date.now(), department: 'Advanced' }]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsArchitecting(false);
    }
  };

  const handleProcess = async () => {
    if (!prompt.trim() || !currentImage) return;
    setIsProcessing(true);
    setLogs([{ type: 'Director', status: 'processing', message: 'LCP Core Initialized...', timestamp: Date.now(), department: 'Direction' }]);
    try {
      let result = await orchestratePrompt(prompt, currentImage, params, vault, false);
      if (result.imageUrl) {
        setCurrentImage(result.imageUrl);
        setLogs(result.logs);
        setParams(result.params);
      }
    } catch (error: any) { console.error(error); } finally { setIsProcessing(false); }
  };

  const handleCommit = async () => {
    if (!currentImage || isSaving) return;
    setIsSaving(true);
    try {
      const shortIdNum = Math.floor(10000 + Math.random() * 90000);
      const item: VaultItem = {
        id: crypto.randomUUID(),
        shortId: `LCP-${shortIdNum}`,
        imageUrl: currentImage,
        originalImageUrl: originalSource || currentImage,
        prompt: prompt,
        agentHistory: logs,
        params: { ...params },
        dna: params.dna,
        rating: 5,
        timestamp: Date.now(),
        usageCount: 0,
        neuralPreferenceScore: 50
      };
      await onSave(item);
      window.alert(`Node committed.`);
    } catch (e: any) { console.error(e); } finally { setIsSaving(false); }
  };

  const handleSliderMove = (e: any) => {
    if (!sliderRef.current) return;
    const rect = sliderRef.current.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const pos = ((x - rect.left) / rect.width) * 100;
    setSliderPos(Math.min(Math.max(pos, 0), 100));
  };

  return (
    <div className="h-full flex flex-col bg-[#0c0c0e] relative overflow-hidden min-h-full">
      <div className="hidden md:block">
        <MetricsDashboard params={params} />
      </div>
      <div className="flex-1 flex flex-col md:flex-row relative">
        <div className="flex-[1.4] relative bg-[#08080a] flex flex-col items-center justify-center border-r border-white/5 overflow-hidden min-h-[300px] md:min-h-0">
          {(isProcessing || isBiopsyActive) && (
            <div className="absolute inset-0 z-[160] bg-black/60 backdrop-blur-md flex flex-col items-center justify-center space-y-4 text-center px-6 transition-opacity duration-300">
              <div className="relative w-12 h-12 md:w-32 md:h-32">
                  <div className="absolute inset-0 border-2 border-indigo-500/20 rounded-full" />
                  <div className="absolute inset-0 border-2 border-t-indigo-500 rounded-full animate-spin" />
              </div>
              <p className="text-indigo-400 font-black text-[8px] md:text-xs uppercase tracking-[0.2em] animate-pulse">
                {loadingMessages[loadingStep]}
              </p>
            </div>
          )}
          <div className="flex-1 w-full relative flex items-center justify-center overflow-hidden">
            {!currentImage ? (
              <div onClick={() => fileInputRef.current?.click()} className="w-full aspect-video bg-zinc-900/30 border-2 border-dashed border-white/5 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-zinc-800/40 transition-all active:scale-[0.98]">
                    <svg className="w-6 h-6 md:w-10 md:h-10 text-zinc-800 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                    <span className="text-[7px] md:text-[10px] mono uppercase text-zinc-600 font-bold tracking-widest">Inject Identity Frame</span>
                    <input ref={fileInputRef} type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
              </div>
            ) : (
              <div ref={sliderRef} className={`relative w-full h-full ${originalSource ? 'cursor-col-resize' : ''} overflow-hidden flex items-center justify-center bg-[#050505]`} 
                onMouseMove={(e) => isDragging && originalSource && handleSliderMove(e)} onTouchMove={(e) => isDragging && originalSource && handleSliderMove(e)}
                onMouseDown={() => setIsDragging(true)} onTouchStart={() => setIsDragging(true)}
                onMouseUp={() => setIsDragging(false)} onTouchEnd={() => setIsDragging(false)}>
                <img src={currentImage!} className="max-w-full max-h-full w-auto h-auto object-contain pointer-events-none" />
                
                {/* QC Status Badge */}
                {params.neural_metrics?.qc_verdict === 'APPROVED' && (
                  <div className="absolute top-8 left-8 flex items-center gap-2 bg-emerald-600 text-white px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-[0.2em] shadow-xl animate-in zoom-in duration-500 z-[150] border border-emerald-400/50">
                     <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                     LCP_STUDIO_APPROVED
                  </div>
                )}

                {originalSource && currentImage && originalSource !== currentImage && (
                  <>
                    <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none flex items-center justify-center" style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}><img src={originalSource!} className="max-w-full max-h-full w-auto h-auto object-contain" /></div>
                    <div className="absolute top-0 bottom-0 w-[1px] bg-white/50 shadow-2xl z-30" style={{ left: `${sliderPos}%` }} />
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="w-full md:w-[380px] lg:w-[440px] flex flex-col bg-[#0e0e11] border-l border-white/5 shadow-2xl relative">
          <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-5 md:space-y-8 pb-40 md:pb-96">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <h2 className="text-[9px] font-black uppercase tracking-widest text-zinc-600">Specialist Feed</h2>
                <span className="text-[7px] mono text-zinc-800">VAEv10.2 NEURAL_RANKING</span>
              </div>
              <div className="flex gap-2">
                <button onClick={onReloadApp} className="p-2 bg-red-950/20 text-red-500 rounded-lg border border-red-500/10 hover:bg-red-950/40 transition-all">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" strokeWidth={2}/></svg>
                </button>
                <button onClick={() => setIsZModeOpen(true)} className="bg-indigo-600/10 px-3 py-1.5 rounded-lg text-indigo-400 text-[8px] font-black uppercase tracking-widest border border-indigo-500/30">Z-MODE</button>
              </div>
            </div>
            <ProcessingControl speed={params.processing_speed || 'Balanced'} setSpeed={(val) => setParams(prev => ({ ...prev, processing_speed: val }))} />
            <PoseControlPanel poseControl={params.pose_control} setPoseControl={(val) => setParams(prev => ({ ...prev, pose_control: val }))} vault={vault} sourceImage={currentImage} />
            <AgentFeed logs={logs} isProcessing={isProcessing} />
          </div>
          <div className="absolute bottom-0 left-0 right-0 p-4 md:p-8 bg-black/95 backdrop-blur-3xl border-t border-white/5 space-y-3 z-[100]">
            <div className="relative">
               <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Synthesize directive..." className="w-full bg-zinc-900/50 border border-white/5 rounded-xl px-3 py-2 text-[10px] md:text-sm h-16 md:h-20 resize-none text-zinc-200 outline-none pr-12" />
               <button 
                  onClick={handleArchitectPrompt}
                  disabled={isArchitecting || !prompt.trim()}
                  className={`absolute bottom-2 right-2 p-2 rounded-lg border transition-all ${isArchitecting ? 'bg-indigo-600/40 border-indigo-400 animate-pulse' : 'bg-white/5 border-white/10 text-indigo-400 hover:bg-white/10'}`}
               >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-7.714 2.143L11 21l-2.286-6.857L1 12l7.714-2.143L11 3z" strokeWidth={2}/></svg>
               </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={handleProcess} disabled={isProcessing} className="rounded-xl bg-indigo-600 text-white p-2 md:p-3 font-black uppercase tracking-widest text-[10px] active:scale-95 transition-all">Execute Synth</button>
              <button onClick={handleCommit} disabled={!currentImage || isSaving} className="rounded-xl bg-zinc-100 text-black text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all">Commit Node</button>
            </div>
          </div>
        </div>
      </div>
      <ZModeModal isOpen={isZModeOpen} onClose={() => setIsZModeOpen(false)} params={params} setParams={setParams} onAutoTune={() => {}} />
    </div>
  );
};

export default Workspace;
