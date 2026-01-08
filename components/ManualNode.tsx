
import React, { useState, useRef } from 'react';
import { extractDeepDNA } from '../geminiService';
import { VaultItem, CategorizedDNA, ComponentType } from '../types';

interface ManualNodeProps {
  onSave: (item: VaultItem) => Promise<void>;
}

const ManualNode: React.FC<ManualNodeProps> = ({ onSave }) => {
  const [image, setImage] = useState<string | null>(null);
  const [dna, setDna] = useState<CategorizedDNA | null>(null);
  const [dnaType, setDnaType] = useState<ComponentType>('PEP');
  const [isScanningDNA, setIsScanningDNA] = useState(false);
  const [isIndexing, setIsIndexing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setImage(ev.target?.result as string);
        setDna(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleNeuralScan = async () => {
    if (!image || isScanningDNA) return;
    setIsScanningDNA(true);
    try {
      const result = await extractDeepDNA(image);
      setDna(result);
    } catch (err) {
      alert('Deep DNA Biopsy failure.');
    } finally {
      setIsScanningDNA(false);
    }
  };

  const handleIndex = async () => {
    if (!image || !dna || isIndexing) return;
    setIsIndexing(true);
    try {
      const shortIdNum = Math.floor(10000 + Math.random() * 90000);
      // Fixed: Added missing usageCount and neuralPreferenceScore properties to conform to VaultItem type
      const item: VaultItem = {
        id: crypto.randomUUID(),
        shortId: `LCP-${shortIdNum}`,
        imageUrl: image,
        originalImageUrl: image,
        prompt: `CHARACTER: ${dna.character}\nPOSE: ${dna.pose}\nENVIRONMENT: ${dna.environment}`,
        agentHistory: [{ 
            type: 'Visual Archivist', 
            status: 'completed', 
            message: `Deep DNA Categorization completed. Character, Pose, and Setting anchored.`, 
            timestamp: Date.now(),
            department: 'Direction'
        }],
        params: {
          z_anatomy: 1, z_structure: 1, z_lighting: 1, z_texture: 1,
          dna_type: dnaType,
          hz_range: "Manual", 
          dna,
          structural_fidelity: 1.0, 
          scale_factor: 1.0, 
          neural_metrics: { loss_mse: 0, ssim_index: 1, tensor_vram: 5.0, iteration_count: 0, consensus_score: 1.0 }
        },
        dna,
        rating: 5,
        timestamp: Date.now(),
        usageCount: 0,
        neuralPreferenceScore: 50
      };
      await onSave(item);
      alert(`Take ${item.shortId} categorized and indexed.`);
      setImage(null);
      setDna(null);
    } catch (err) {
      alert('Indexing failure.');
    } finally {
      setIsIndexing(false);
    }
  };

  return (
    <div className="h-full flex items-center justify-center p-8 bg-[#050505] overflow-y-auto">
      <div className="w-full max-w-4xl bg-zinc-900/20 border border-white/5 rounded-[4rem] p-12 md:p-16 space-y-12 shadow-[0_0_100px_rgba(0,0,0,0.5)]">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-white/5 rounded-3xl mx-auto flex items-center justify-center border border-white/10 group">
             <svg className="w-8 h-8 text-indigo-500 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" strokeWidth={2.5}/></svg>
          </div>
          <h2 className="text-3xl font-black uppercase tracking-tighter text-white">Deep DNA Biopsy Station</h2>
          <p className="text-[10px] mono text-zinc-500 uppercase tracking-[0.4em]">v4.0 Structured Latent Categorization</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div 
              onClick={() => fileRef.current?.click()}
              className="aspect-square lg:aspect-auto lg:h-full bg-black rounded-[3rem] border-2 border-dashed border-white/5 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-500/50 transition-all overflow-hidden group relative"
            >
              {image ? (
                <>
                  <img src={image} className="w-full h-full object-cover opacity-80" alt="Reference" />
                  <div className="absolute inset-0 bg-indigo-600/10 mix-blend-overlay animate-pulse" />
                </>
              ) : (
                <div className="text-center space-y-6 group-hover:scale-105 transition-transform duration-700">
                  <svg className="w-16 h-16 text-zinc-800 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-600">Inject Reference Frame</p>
                </div>
              )}
              <input type="file" ref={fileRef} className="hidden" onChange={handleFile} accept="image/*" />
            </div>

            <div className="space-y-8">
                {image && !dna && (
                    <button 
                        onClick={handleNeuralScan}
                        disabled={isScanningDNA}
                        className={`w-full py-12 border-2 border-dashed border-indigo-500/30 rounded-[3rem] text-indigo-400 font-black uppercase tracking-[0.4em] text-xs transition-all flex flex-col items-center gap-4 ${isScanningDNA ? 'bg-indigo-600/20 animate-pulse' : 'hover:bg-indigo-600/10 hover:border-indigo-500/50'}`}
                    >
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeWidth={2}/></svg>
                        {isScanningDNA ? 'Scanning Neural Lattice...' : 'Initiate Deep DNA Biopsy'}
                    </button>
                )}

                {dna && (
                    <div className="space-y-6 animate-in slide-in-from-right-8 duration-700">
                        <div className="grid grid-cols-2 gap-4">
                            {(['PEP', 'POP', 'POV', 'AMB'] as ComponentType[]).map(type => (
                                <button 
                                    key={type}
                                    onClick={() => setDnaType(type)}
                                    className={`py-4 rounded-2xl border text-[9px] font-black uppercase tracking-widest transition-all ${dnaType === type ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-zinc-900 border-white/5 text-zinc-500'}`}
                                >
                                    {type} Node
                                </button>
                            ))}
                        </div>

                        <div className="space-y-4">
                            <div className="p-5 bg-emerald-500/5 border border-emerald-500/20 rounded-3xl">
                                <label className="text-[8px] font-black text-emerald-400 uppercase tracking-widest block mb-2">Character DNA</label>
                                <p className="text-[10px] text-zinc-400 leading-relaxed uppercase">{dna.character}</p>
                            </div>
                            <div className="p-5 bg-pink-500/5 border border-pink-500/20 rounded-3xl">
                                <label className="text-[8px] font-black text-pink-400 uppercase tracking-widest block mb-2">Pose Mechanics</label>
                                <p className="text-[10px] text-zinc-400 leading-relaxed uppercase">{dna.pose}</p>
                            </div>
                            <div className="p-5 bg-amber-500/5 border border-amber-500/20 rounded-3xl">
                                <label className="text-[8px] font-black text-amber-400 uppercase tracking-widest block mb-2">Environment Setup</label>
                                <p className="text-[10px] text-zinc-400 leading-relaxed uppercase">{dna.environment}</p>
                            </div>
                        </div>

                        <button 
                            onClick={handleIndex}
                            disabled={isIndexing}
                            className="w-full py-8 bg-white text-black rounded-[2.5rem] font-black uppercase tracking-[0.5em] text-[10px] shadow-2xl active:scale-95 transition-all"
                        >
                            {isIndexing ? 'Indexing...' : 'Commit Categorized DNA'}
                        </button>
                    </div>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};

export default ManualNode;