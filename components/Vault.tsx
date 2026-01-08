
import React, { useRef, useState } from 'react';
import { VaultItem } from '../types';
import { bulkSaveNodes } from '../dbService';

interface VaultProps {
  items: VaultItem[];
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onReload: (item: VaultItem) => void;
  onRefresh: () => Promise<void>;
}

const Vault: React.FC<VaultProps> = ({ items, onDelete, onClearAll, onReload, onRefresh }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);

  const handleExport = () => {
    if (items.length === 0) return;
    const dataStr = JSON.stringify(items, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `latent_cinema_vault_v3_${new Date().toISOString().split('T')[0]}.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsImporting(true);
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        if (Array.isArray(json)) {
          await bulkSaveNodes(json);
          alert(`Imported ${json.length} nodes to Vault-X.`);
          await onRefresh();
        }
      } catch (err) { alert("Import failed. Invalid JSON."); }
      finally { setIsImporting(false); }
    };
    reader.readAsText(file);
  };

  const handleDownload = (imageUrl: string, shortId: string) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `${shortId}_vault_export.png`;
    link.click();
  };

  const getDNAColor = (type?: string) => {
    switch(type) {
      case 'PEP': return 'bg-emerald-600 text-white border-emerald-400/50';
      case 'POP': return 'bg-pink-600 text-white border-pink-400/50';
      case 'POV': return 'bg-cyan-600 text-white border-cyan-400/50';
      case 'AMB': return 'bg-amber-600 text-white border-amber-400/50';
      default: return 'bg-zinc-700 text-zinc-300 border-white/10';
    }
  };

  const getTierBadge = (usage: number) => {
    if (usage >= 15) return { label: 'NEURAL ELITE', color: 'bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.5)]', icon: '🧠' };
    if (usage >= 5) return { label: 'GOLD TIER', color: 'bg-amber-500 text-black', icon: '⭐' };
    return { label: 'REFERENCE', color: 'bg-zinc-800 text-zinc-400', icon: '📎' };
  };

  // Ordenar itens pelo Neural Score por padrão
  const sortedItems = [...items].sort((a, b) => (b.neuralPreferenceScore || 0) - (a.neuralPreferenceScore || 0));

  return (
    <div className="p-8 md:p-12 bg-[#0c0c0e] min-h-full space-y-12 pb-32">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center border-b border-white/5 pb-12 gap-8">
          <div>
            <h2 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tighter">Vault-X Repository</h2>
            <p className="text-[10px] md:text-[11px] mono text-zinc-500 uppercase tracking-[0.4em] mt-2">Synaptic Preference Active: {items.length} Nodes</p>
          </div>
          <div className="flex flex-wrap gap-4">
              <button onClick={handleExport} className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl active:scale-95">Export Library</button>
              <button onClick={() => fileInputRef.current?.click()} className="px-6 py-3 bg-zinc-900 text-zinc-400 border border-white/5 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-zinc-800 transition-all">Import Backup</button>
              <button onClick={onClearAll} className="px-6 py-3 bg-red-950/20 text-red-500 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-red-950/40 transition-all">Clear DB</button>
          </div>
          <input type="file" ref={fileInputRef} onChange={handleImport} accept=".json" className="hidden" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-8">
        {sortedItems.map((item) => {
          const tier = getTierBadge(item.usageCount || 0);
          const isElite = (item.usageCount || 0) >= 15;

          return (
            <div key={item.id} className={`group bg-zinc-900/20 border rounded-[3rem] overflow-hidden flex flex-col transition-all duration-700 shadow-2xl relative ${isElite ? 'border-indigo-500/50 ring-2 ring-indigo-500/20 scale-[1.02]' : 'border-white/5 hover:border-indigo-500/40'}`}>
              <div className="relative aspect-square overflow-hidden bg-black">
                <img src={item.imageUrl} className="w-full h-full object-cover transition-transform duration-[2000ms] group-hover:scale-110" alt="Node" />
                
                {/* Synaptic Badge */}
                <div className={`absolute bottom-5 right-5 px-3 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest z-20 flex items-center gap-2 ${tier.color}`}>
                   <span>{tier.icon}</span>
                   <span>{tier.label}</span>
                </div>

                <div className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 transition-all duration-500 flex flex-col items-center justify-center gap-4 p-8">
                  <button onClick={() => onReload(item)} className="w-full py-4 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-2xl active:scale-95">Reload Buffer</button>
                  <div className="flex gap-3 w-full">
                      <button onClick={() => handleDownload(item.imageUrl, item.shortId)} className="flex-1 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/10 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" strokeWidth={3} /></svg>
                          Export
                      </button>
                      <button onClick={() => onDelete(item.id)} className="flex-1 py-3 bg-red-600/10 hover:bg-red-600/20 text-red-500 border border-red-500/10 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all">Purge</button>
                  </div>
                </div>
                
                <div className="absolute top-5 left-5 flex flex-col gap-2 z-10">
                   <div className="flex flex-col">
                      <span className="px-3 py-1 bg-black/80 backdrop-blur-md rounded-t-lg text-[12px] mono font-black text-white border-x border-t border-white/10">
                          {item.shortId}
                      </span>
                      {item.params.dna_type && (
                          <span className={`px-3 py-1 rounded-b-lg text-[10px] mono font-black shadow-xl border-x border-b ${getDNAColor(item.params.dna_type)}`}>
                              {item.params.dna_type} NODE
                          </span>
                      )}
                   </div>
                </div>
              </div>
              <div className="p-8 space-y-4">
                <div className="flex justify-between items-center">
                   <div className="flex flex-col">
                      <span className="text-[8px] mono text-zinc-600 font-black uppercase">Synaptic Rank</span>
                      <div className="flex items-center gap-1.5 mt-1">
                         <div className="w-20 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-500 transition-all duration-1000" style={{ width: `${item.neuralPreferenceScore || 0}%` }} />
                         </div>
                         <span className="text-[10px] mono text-indigo-400 font-bold">{item.neuralPreferenceScore || 0}</span>
                      </div>
                   </div>
                   <div className="text-right">
                      <span className="text-[8px] mono text-zinc-600 font-black uppercase">Uses</span>
                      <p className="text-[10px] mono text-zinc-400 font-bold">{item.usageCount || 0}</p>
                   </div>
                </div>
                <div className="min-h-[40px] pt-2 border-t border-white/5">
                  {item.dna ? (
                     <p className="text-[10px] text-zinc-300 font-bold uppercase tracking-tight line-clamp-2">
                        {item.dna.technical_tags.join(' • ')}
                     </p>
                  ) : (
                     <p className="text-[11px] text-zinc-400 line-clamp-2 italic leading-relaxed">"{item.prompt}"</p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Vault;
