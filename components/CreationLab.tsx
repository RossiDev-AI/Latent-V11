
import React, { useState, useRef } from 'react';
import { executeGroundedSynth, optimizeVisualPrompt } from '../geminiService';
import { LatentParams, AgentStatus, CategorizedDNA } from '../types';
import AgentFeed from './AgentFeed';

interface CreationLabProps {
  onResult: (imageUrl: string, params: LatentParams, prompt: string, links: any[]) => void;
  params: LatentParams;
  setParams: (p: LatentParams) => void;
}

const CreationLab: React.FC<CreationLabProps> = ({ onResult, params, setParams }) => {
  const [prompt, setPrompt] = useState('');
  const [scoutDirective, setScoutDirective] = useState('');
  const [scoutWeight, setScoutWeight] = useState(50);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isArchitecting, setIsArchitecting] = useState(false);
  const [isScoutArchitecting, setIsScoutArchitecting] = useState(false);
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const [logs, setLogs] = useState<AgentStatus[]>([]);
  const [groundingLinks, setGroundingLinks] = useState<any[]>([]);
  const [currentDNA, setCurrentDNA] = useState<CategorizedDNA | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleProcess = async () => {
    if (!prompt.trim()) return;
    setIsProcessing(true);
    setLogs([{ type: 'Visual Scout', status: 'processing', message: `Initializing Deep Grounding at ${scoutWeight}% Weight...`, timestamp: Date.now(), department: 'Direction' }]);
    
    try {
      const fullSearchPrompt = scoutDirective.trim() 
        ? `${prompt}. FOCUS_ON: ${scoutDirective}` 
        : prompt;

      const result = await executeGroundedSynth(fullSearchPrompt, referenceImage);
      setGroundingLinks(result.groundingLinks || []);
      setLogs(result.logs);
      setCurrentDNA(result.params.dna || null);
      
      if (result.imageUrl) {
        onResult(result.imageUrl, result.params, prompt, result.groundingLinks || []);
      }
    } catch (e: any) {
      setLogs(prev => [...prev, { type: 'Director', status: 'error', message: 'Nexus link failed.', timestamp: Date.now() }]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleArchitectMain = async () => {
    if (!prompt.trim() || isArchitecting) return;
    setIsArchitecting(true);
    setLogs(prev => [...prev, { type: 'Digital DNA Curator', status: 'processing', message: 'Sequencing main intent into LCP-v10 DNA Block...', timestamp: Date.now(), department: 'Advanced' }]);
    try {
      const refined = await optimizeVisualPrompt(prompt, referenceImage);
      setPrompt(refined);
      setLogs(prev => [...prev, { type: 'Digital DNA Curator', status: 'completed', message: 'Main technical DNA block established.', timestamp: Date.now(), department: 'Advanced' }]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsArchitecting(false);
    }
  };

  const handleArchitectScout = async () => {
    if (!scoutDirective.trim() || isScoutArchitecting) return;
    setIsScoutArchitecting(true);
    setLogs(prev => [...prev, { type: 'Digital DNA Curator', status: 'processing', message: 'Optimizing texture signature focus...', timestamp: Date.now(), department: 'Advanced' }]);
    try {
      const refined = await optimizeVisualPrompt(`Focus specifically on these technical visual details: ${scoutDirective}`, referenceImage);
      setScoutDirective(refined);
      setLogs(prev => [...prev, { type: 'Digital DNA Curator', status: 'completed', message: 'Scout DNA expanded to industrial nomenclature.', timestamp: Date.now(), department: 'Advanced' }]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsScoutArchitecting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => setReferenceImage(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#050505] overflow-hidden min-h-full">
      <div className="flex-1 flex flex-col lg:flex-row gap-8 p-6 lg:p-12 overflow-y-auto pb-32">
        <div className="flex-1 space-y-10 max-w-5xl">
          <div className="flex flex-col gap-2">
             <h2 className="text-4xl font-black text-white uppercase tracking-tighter">Nexus Creation Hub</h2>
             <p className="text-[10px] mono text-zinc-500 uppercase tracking-[0.5em]">LCP-v10 DNA Engine / Neural Learning Loop</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             <div className="space-y-8">
                {/* Main Directive Area */}
                <div className="bg-zinc-950 border border-white/5 p-8 rounded-[3rem] space-y-5 shadow-2xl group transition-all hover:border-indigo-500/20">
                   <div className="flex justify-between items-center">
                      <div className="flex flex-col">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Main Synth Directive</label>
                        <span className="text-[7px] mono text-zinc-700">LCP_INPUT_LAYER</span>
                      </div>
                      <button 
                        onClick={handleArchitectMain} 
                        disabled={isArchitecting || !prompt.trim()}
                        className={`p-2.5 rounded-xl border transition-all ${isArchitecting ? 'bg-indigo-600/40 border-indigo-400 animate-pulse' : 'bg-white/5 border-white/10 text-indigo-400 hover:bg-white/10 hover:border-indigo-500/50 hover:shadow-[0_0_15px_rgba(79,70,229,0.2)]'}`}
                        title="Optimize Main Prompt"
                      >
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-7.714 2.143L11 21l-2.286-6.857L1 12l7.714-2.143L11 3z" strokeWidth={2}/></svg>
                      </button>
                   </div>
                   <textarea 
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="Ex: 'Futuristic character in a neon city'..."
                      className="w-full h-32 bg-black/50 border border-white/5 rounded-3xl p-6 text-[13px] text-white focus:outline-none focus:border-indigo-500/30 resize-none transition-all placeholder:text-zinc-800"
                   />
                </div>

                {/* Scout Controls */}
                <div className="bg-zinc-950 border border-white/5 p-8 rounded-[3rem] space-y-8 shadow-2xl transition-all hover:border-indigo-500/20">
                   <div className="space-y-5">
                      <div className="flex justify-between items-center">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Visual Scout Depth</label>
                        <span className="text-[11px] mono text-indigo-400 font-black">{scoutWeight}%</span>
                      </div>
                      <div className="relative pt-1">
                        <input 
                            type="range" 
                            min="0" max="100" 
                            value={scoutWeight} 
                            onChange={(e) => setScoutWeight(parseInt(e.target.value))}
                            className="w-full h-1.5 bg-zinc-900 rounded-full appearance-none cursor-pointer accent-indigo-500" 
                        />
                        <div className="flex justify-between mt-2">
                           <span className="text-[7px] mono text-zinc-800">LOW_LATENCY</span>
                           <span className="text-[7px] mono text-zinc-800">DEEP_TEXTURE_SYNC</span>
                        </div>
                      </div>
                   </div>

                   <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <div className="flex flex-col">
                            <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Scout Specific Focus</label>
                            <span className="text-[7px] mono text-zinc-700">TEXTURE_RESEARCH_BIAS</span>
                        </div>
                        <button 
                          onClick={handleArchitectScout} 
                          disabled={isScoutArchitecting || !scoutDirective.trim()}
                          className={`p-2.5 rounded-xl border transition-all ${isScoutArchitecting ? 'bg-indigo-600/40 border-indigo-400 animate-pulse' : 'bg-white/5 border-white/10 text-indigo-400 hover:bg-white/10 hover:border-indigo-500/50 hover:shadow-[0_0_15px_rgba(79,70,229,0.2)]'}`}
                          title="Optimize Scout Details"
                        >
                           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-7.714 2.143L11 21l-2.286-6.857L1 12l7.714-2.143L11 3z" strokeWidth={2}/></svg>
                        </button>
                      </div>
                      <textarea 
                        value={scoutDirective}
                        onChange={(e) => setScoutDirective(e.target.value)}
                        placeholder="Ex: 'pele mais real possível, poros visíveis'..."
                        className="w-full h-24 bg-black/50 border border-white/5 rounded-3xl p-6 text-[12px] text-indigo-400 placeholder:text-zinc-800 focus:outline-none focus:border-indigo-500/30 resize-none transition-all font-medium"
                      />
                   </div>
                </div>
             </div>

             <div className="space-y-8 flex flex-col">
                {/* Reference Area */}
                <div className="bg-zinc-950 border border-white/5 p-8 rounded-[3rem] space-y-5 shadow-2xl flex-1 flex flex-col transition-all hover:border-indigo-500/20">
                   <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Visual Context Anchor</label>
                   <div 
                    onClick={() => fileRef.current?.click()}
                    className="flex-1 min-h-[200px] bg-black/40 border-2 border-dashed border-white/5 rounded-[2.5rem] flex flex-col items-center justify-center cursor-pointer hover:border-indigo-500/40 hover:bg-indigo-500/5 transition-all overflow-hidden relative group"
                   >
                     {referenceImage ? (
                        <>
                           <img src={referenceImage} className="w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-all duration-1000 group-hover:scale-110" />
                           <div className="absolute inset-0 bg-indigo-500/5 mix-blend-overlay" />
                        </>
                     ) : (
                        <div className="text-center space-y-3 opacity-30">
                           <div className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center mx-auto">
                              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" strokeWidth={1}/></svg>
                           </div>
                           <p className="text-[9px] font-black uppercase tracking-widest">Inject Identity Base</p>
                        </div>
                     )}
                     <input type="file" ref={fileRef} className="hidden" onChange={handleFileChange} />
                   </div>
                   <button 
                    onClick={handleProcess}
                    disabled={isProcessing || !prompt.trim()}
                    className="w-full py-10 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[2rem] font-black uppercase tracking-[0.8em] text-[11px] shadow-[0_0_50px_rgba(79,70,229,0.3)] active:scale-95 disabled:opacity-20 transition-all"
                   >
                    {isProcessing ? 'NEURAL_SYNTHESIZING...' : 'EXECUTE NEURAL SYNTH'}
                   </button>
                </div>
             </div>
          </div>

          {/* DNA Monitor Dashboard */}
          {currentDNA && (
            <div className="bg-zinc-950/80 border border-indigo-500/20 p-8 rounded-[3rem] space-y-6 shadow-2xl animate-in fade-in zoom-in duration-1000">
               <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-indigo-500 rounded-full animate-ping" />
                    <h3 className="text-[11px] font-black uppercase text-indigo-400 tracking-[0.5em]">Lattice DNA Monitor</h3>
                  </div>
                  <span className="text-[11px] mono text-white font-black bg-indigo-600 px-3 py-1 rounded-full">{currentDNA.dna_token}</span>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2 p-5 bg-black/40 border border-white/5 rounded-2xl transition-all hover:border-indigo-500/30">
                     <span className="text-[8px] font-black text-zinc-600 uppercase tracking-widest block">Static Identity</span>
                     <p className="text-[10px] text-zinc-300 leading-relaxed uppercase">{currentDNA.static_identity}</p>
                  </div>
                  <div className="space-y-2 p-5 bg-black/40 border border-white/5 rounded-2xl transition-all hover:border-indigo-500/30">
                     <span className="text-[8px] font-black text-zinc-600 uppercase tracking-widest block">Texture Signature</span>
                     <p className="text-[10px] text-zinc-300 leading-relaxed uppercase">{currentDNA.texture_signature}</p>
                  </div>
                  <div className="space-y-2 p-5 bg-black/40 border border-white/5 rounded-2xl transition-all hover:border-indigo-500/30">
                     <span className="text-[8px] font-black text-zinc-600 uppercase tracking-widest block">Bound Palette</span>
                     <div className="flex gap-2 mt-1">
                        {currentDNA.color_palette?.map((c, i) => (
                          <div key={i} className="w-6 h-6 rounded-full border border-white/10" style={{ backgroundColor: c }} title={c} />
                        ))}
                     </div>
                  </div>
               </div>
            </div>
          )}
        </div>

        {/* Sidebar Console Area */}
        <div className="w-full lg:w-[400px] flex flex-col gap-6 lg:sticky lg:top-12 h-[calc(100vh-160px)]">
           <AgentFeed logs={logs} isProcessing={isProcessing} />

           {groundingLinks.length > 0 && (
            <div className="bg-zinc-950/80 border border-white/5 p-6 rounded-[2.5rem] space-y-4 shadow-xl animate-in slide-in-from-bottom-4 duration-700">
               <h3 className="text-[9px] font-black uppercase text-indigo-400 tracking-[0.3em] flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-ping" />
                  Lattice Verification Repository
               </h3>
               <div className="space-y-2.5 max-h-[160px] overflow-y-auto custom-scrollbar pr-2">
                  {groundingLinks.map((link, i) => (
                    <a key={i} href={link.uri} target="_blank" rel="noopener noreferrer" className="p-3 bg-black/40 border border-white/5 rounded-xl flex items-center gap-3 hover:border-indigo-500/40 transition-all group overflow-hidden">
                       <div className="w-6 h-6 shrink-0 bg-white/5 rounded flex items-center justify-center text-[10px] mono text-zinc-600 font-bold group-hover:text-indigo-400">
                          {i + 1}
                       </div>
                       <div className="flex-1 min-w-0">
                          <span className="text-[8px] font-black text-zinc-400 group-hover:text-white truncate block uppercase tracking-tighter">{link.title}</span>
                          <span className="text-[6px] mono text-zinc-800 truncate block">{link.uri}</span>
                       </div>
                    </a>
                  ))}
               </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreationLab;
