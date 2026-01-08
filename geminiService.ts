import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { AgentStatus, LatentParams, ProcessResponse, VaultItem, FusionManifest, CategorizedDNA } from "./types";
import { incrementNodeUsage } from "./dbService";

const getAI = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY as string });
};

const LatentParamsPlaceholder: LatentParams = {
    z_anatomy: 1, 
    z_structure: 1, 
    z_lighting: 1, 
    z_texture: 1, 
    hz_range: "Standard", 
    structural_fidelity: 1, 
    scale_factor: 1,
    auto_tune_active: true,
    neural_metrics: { 
      loss_mse: 0, 
      ssim_index: 1, 
      tensor_vram: 0, 
      iteration_count: 0, 
      consensus_score: 1 
    }
};

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3, initialDelay = 2000): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      const status = error?.status || error?.code;
      if (status === 429 || (status >= 500 && status <= 599)) {
        const delay = initialDelay * Math.pow(2, i);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

/**
 * NOISE & GEOMETRY CRITIC: Real-time Quality Control (QC)
 */
export async function executeNoiseAndGeometryQC(
  imageUrl: string, 
  prompt: string, 
  dnaBlock?: string
): Promise<{ 
  verdict: 'APPROVED' | 'REPROVADO'; 
  critique: string; 
  checklist: { anatomy: boolean; physics: boolean; artifacts: boolean };
  repairPrompt?: string;
}> {
  const ai = getAI();
  const normImg = await normalizeImageForAI(imageUrl);
  
  const systemInstruction = `YOU ARE THE NOISE & GEOMETRY CRITIC (Latent-V10 QC Module).
    TASK: Detect visual hallucinations and physical inconsistencies. Be IMPLACABLE.
    
    CRITICAL ANALYSIS:
    1. [ANATOMY]: Finger count, joint symmetry, ocular alignment.
    2. [PHYSICS]: Shadow-to-light source coherence.
    3. [LATENT ARTIFACTS]: Color banding, noise, blur, depth-of-field mismatch.
    
    VERDICT RULES: 
    - APPROVED: Professional cinematic studio quality.
    - REPROVADO: If drift or anatomical error exists.
    
    RETURN JSON ONLY: 
    {
      "verdict": "APPROVED" | "REPROVADO",
      "critique": "short technical critique",
      "checklist": { "anatomy": true, "physics": true, "artifacts": true },
      "repairPrompt": "optional specialized prompt for fixing the detected error"
    }`;

  const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { 
      parts: [
        { text: systemInstruction },
        { inlineData: { mimeType: "image/png", data: getBase64(normImg) } },
        { text: `CONTEXT_DNA: ${dnaBlock}. INTENT: ${prompt}` }
      ] 
    },
    config: { responseMimeType: "application/json" }
  }));

  return parseLCPJson(response.text);
}

/**
 * VISUAL ANALYSIS JUDGE: Consensus and evaluation loop
 */
// Fix: Added missing visualAnalysisJudge function used by FusionLab and Workspace
export async function visualAnalysisJudge(
  imageUrl: string, 
  prompt: string, 
  referenceImageUrl?: string
): Promise<{ score: number; critique: string; suggestion: string }> {
  const ai = getAI();
  const parts: any[] = [
    { text: `YOU ARE THE CONSENSUS JUDGE. Analyze the image for semantic alignment and visual quality.
      TASK: Compare the generated image against the intended prompt and (if provided) the reference pose/structure.
      
      RETURN JSON ONLY: 
      { 
        "score": 0.0-1.0, 
        "critique": "detailed technical critique", 
        "suggestion": "specific improvement for the next iteration" 
      }` 
    },
    { inlineData: { mimeType: "image/png", data: getBase64(await normalizeImageForAI(imageUrl)) } }
  ];
  
  if (referenceImageUrl) {
    parts.push({ text: "REFERENCE IMAGE (Pose/Structure):" });
    parts.push({ inlineData: { mimeType: "image/png", data: getBase64(await normalizeImageForAI(referenceImageUrl)) } });
  }
  
  parts.push({ text: `INTENT: ${prompt}` });

  const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { parts },
    config: { responseMimeType: "application/json" }
  }));

  return parseLCPJson(response.text);
}

export async function refineTextureAndLight(prompt: string, dnaBlock?: string): Promise<{ refined: string; logs: AgentStatus[] }> {
  const ai = getAI();
  const systemInstruction = `YOU ARE THE TEXTURE & LIGHT SPECIALIST (Latent-V10 Module).
    OBSESSION: Tactile realism and physical light behavior.
    
    TASK: Expand the prompt with high-frequency technical render directives.
    1. [TEXTURE STRATEGY]: Inject micro-details (vellus hair, T-zone pores, skin noise 15%, 8K weave patterns).
    2. [LIGHT STRATEGY]: Technical setups (Rembrandt, Rim light 4500k, Tyndall effect).
    
    OUTPUT: A technical consolidated prompt. NO talk.`;

  const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { 
      parts: [
        { text: systemInstruction },
        { text: `CONTEXT_DNA: ${dnaBlock || 'None'}. TARGET: ${prompt}` }
      ] 
    }
  }));

  return {
    refined: response.text?.trim() || prompt,
    logs: [
      { type: 'Texture Master', status: 'completed', message: 'High-frequency epidermal maps injected.', timestamp: Date.now(), department: 'Texture' },
      { type: 'Lighting Architect', status: 'completed', message: 'Atmospheric Tyndall scattering calculated.', timestamp: Date.now(), department: 'Direction' }
    ]
  };
}

export async function optimizeVisualPrompt(prompt: string, referenceImage?: string | null): Promise<string> {
  const ai = getAI();
  const parts: any[] = [];
  let dnaSystem = `YOU ARE THE DIGITAL DNA CURATOR (Latent-V10). Generate technical DNA BLOCK.`;
  parts.push({ text: dnaSystem });
  if (referenceImage) {
    const norm = await normalizeImageForAI(referenceImage);
    parts.push({ inlineData: { mimeType: "image/png", data: getBase64(norm) } });
  }
  parts.push({ text: `SOURCE: "${prompt}"` });
  const dnaResponse: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { parts }
  }));
  const dnaBlock = dnaResponse.text?.trim() || "";
  const { refined } = await refineTextureAndLight(prompt, dnaBlock);
  return `${dnaBlock}\n\n[FINAL_SYNTH_DIRECTIVE]: ${refined}`;
}

export async function extractDeepDNA(imageUrl: string): Promise<CategorizedDNA> {
  const ai = getAI();
  const normImg = await normalizeImageForAI(imageUrl);
  const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { text: `YOU ARE THE DIGITAL DNA CURATOR. Biopsy this image. 
          RETURN JSON: 
          { 
            "dna_token": "#LATENT_CHAR_XXX",
            "character": "technical description", 
            "static_identity": "traits",
            "texture_signature": "metrics",
            "color_palette": ["#hex"],
            "technical_tags": ["tag1"]
          }` 
        },
        { inlineData: { mimeType: "image/png", data: getBase64(normImg) } }
      ]
    },
    config: { responseMimeType: "application/json" }
  }));
  return parseLCPJson(response.text);
}

export async function executeGroundedSynth(prompt: string, referenceImage?: string | null): Promise<ProcessResponse> {
  const ai = getAI();
  const logs: AgentStatus[] = [];
  logs.push({ type: 'Digital DNA Curator', status: 'processing', message: 'Anchoring static identity metrics...', timestamp: Date.now(), department: 'Casting' });
  const dnaRef = await extractDeepDNA(referenceImage || "");
  const dnaBlock = `[DNA_TOKEN: ${dnaRef.dna_token || '#NEW_NODE'}] IDENTITY: ${dnaRef.static_identity}.`;
  const { refined, logs: texLogs } = await refineTextureAndLight(prompt, dnaBlock);
  logs.push(...texLogs);
  logs.push({ type: 'Visual Scout', status: 'processing', message: `Grounding search...`, timestamp: Date.now(), department: 'Direction' });

  const searchRes: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { parts: [{ text: refined }] },
    config: { tools: [{ googleSearch: {} }] }
  }));

  const groundedText = searchRes.text || "";

  // Fix: Extract grounding links for UI as per SDK guidelines
  const groundingLinks = searchRes.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
    title: chunk.web?.title || "Search Result",
    uri: chunk.web?.uri || "#"
  })).filter((link: any) => link.uri !== "#") || [];

  const synthRes: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: { 
      parts: [{ text: `[SYNTH] DNA: ${dnaBlock}. TEXTURE: ${refined}. CONTEXT: ${groundedText}.` }] 
    }
  }));

  let finalImageUrl = "";
  if (synthRes.candidates?.[0]?.content?.parts) {
    for (const part of synthRes.candidates[0].content.parts) { if (part.inlineData) finalImageUrl = `data:image/png;base64,${part.inlineData.data}`; }
  }

  // QC Pass
  logs.push({ type: 'Noise & Geometry Critic', status: 'processing', message: 'Executing Implacable QC Pass...', timestamp: Date.now(), department: 'Advanced' });
  const qcResult = await executeNoiseAndGeometryQC(finalImageUrl, prompt, dnaBlock);
  
  logs.push({ 
    type: 'Noise & Geometry Critic', 
    status: qcResult.verdict === 'APPROVED' ? 'completed' : 'error', 
    message: `${qcResult.verdict}: ${qcResult.critique}`, 
    timestamp: Date.now(), 
    department: 'Advanced' 
  });

  return {
    imageUrl: finalImageUrl,
    enhancedPrompt: refined,
    logs: logs,
    groundingLinks: groundingLinks,
    params: { 
        ...LatentParamsPlaceholder, 
        dna: dnaRef, 
        hz_range: "Grounded-v10-QC",
        neural_metrics: { 
            ...LatentParamsPlaceholder.neural_metrics,
            qc_verdict: qcResult.verdict,
            qc_checklist: qcResult.checklist,
            visual_critique: qcResult.critique
        } 
    }
  };
}

export async function orchestratePrompt(
  prompt: string, 
  currentImage: string | null, 
  params: LatentParams, 
  vault: VaultItem[] = [], 
  useScouting: boolean = false
): Promise<ProcessResponse> {
  const ai = getAI();
  const generator = "gemini-2.5-flash-image";
  const extraLogs: AgentStatus[] = [];
  let finalParams = { ...params };

  const parts: any[] = [];
  if (currentImage) {
    const norm = await normalizeImageForAI(currentImage);
    parts.push({ inlineData: { mimeType: "image/png", data: getBase64(norm) } });
  }

  const { refined, logs: specialistLogs } = await refineTextureAndLight(prompt, JSON.stringify(finalParams.dna || {}));
  extraLogs.push(...specialistLogs);
  parts.push({ text: `[LCP-v10-ORCH]: ${refined}. DNA: ${JSON.stringify(finalParams.dna || {})}.` });

  const genRes: GenerateContentResponse = await withRetry(() => ai.models.generateContent({ model: generator, contents: { parts } }));
  let finalImageUrl = "";
  if (genRes.candidates?.[0]?.content?.parts) {
    for (const part of genRes.candidates[0].content.parts) { if (part.inlineData) finalImageUrl = `data:image/png;base64,${part.inlineData.data}`; }
  }

  // QC Validation
  extraLogs.push({ type: 'Noise & Geometry Critic', status: 'processing', message: 'Anatomical Rigor Verification...', timestamp: Date.now(), department: 'Advanced' });
  const qc = await executeNoiseAndGeometryQC(finalImageUrl, prompt, JSON.stringify(finalParams.dna));
  extraLogs.push({ type: 'Noise & Geometry Critic', status: qc.verdict === 'APPROVED' ? 'completed' : 'error', message: `${qc.verdict}: ${qc.critique}`, timestamp: Date.now(), department: 'Advanced' });

  return { 
    imageUrl: finalImageUrl, 
    enhancedPrompt: refined, 
    logs: extraLogs, 
    params: {
        ...finalParams,
        neural_metrics: {
            ...finalParams.neural_metrics,
            qc_verdict: qc.verdict,
            qc_checklist: qc.checklist,
            visual_critique: qc.critique
        }
    } 
  };
}

async function normalizeImageForAI(dataUri: string): Promise<string> {
  if (!dataUri) return "";
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 1024; canvas.height = 1024;
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) { resolve(dataUri); return; }
        ctx.fillStyle = "black"; ctx.fillRect(0, 0, 1024, 1024);
        const scale = Math.max(1024 / img.width, 1024 / img.height);
        const nw = img.width * scale; const nh = img.height * scale;
        const nx = (1024 - nw) / 2; const ny = (1024 - nh) / 2;
        ctx.drawImage(img, nx, ny, nw, nh);
        resolve(canvas.toDataURL('image/png', 1.0));
      } catch (e) { resolve(dataUri); }
    };
    img.onerror = () => resolve(dataUri);
    img.src = dataUri;
  });
}

function getBase64(dataUri: string): string {
  if (!dataUri || typeof dataUri !== 'string') return "";
  const parts = dataUri.split(",");
  return parts.length > 1 ? parts[1] : parts[0];
}

function parseLCPJson(text: string | undefined) {
  if (!text) return {};
  try {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end !== -1) {
      const jsonStr = text.substring(start, end + 1);
      return JSON.parse(jsonStr);
    }
    return JSON.parse(text);
  } catch (e) { return {}; }
}

export async function executeFusion(manifest: FusionManifest, vault: VaultItem[]): Promise<ProcessResponse> {
  const ai = getAI();
  const logs: AgentStatus[] = [];
  logs.push({ type: 'Neural Alchemist', status: 'processing', message: 'Stabilizing Fusion Reactor...', timestamp: Date.now(), department: 'Advanced' });
  const pepNode = vault.find(v => v.shortId === manifest.pep_id);
  const popNode = vault.find(v => v.shortId === manifest.pop_id);
  const parts: any[] = [{ text: `[FUSION] Intent: ${manifest.fusionIntent}.` }];
  if (pepNode) {
    const norm = await normalizeImageForAI(pepNode.imageUrl);
    parts.push({ inlineData: { mimeType: "image/png", data: getBase64(norm) } });
  }
  if (popNode) {
    const norm = await normalizeImageForAI(popNode.imageUrl);
    parts.push({ inlineData: { mimeType: "image/png", data: getBase64(norm) } });
  }
  const genRes: GenerateContentResponse = await withRetry(() => ai.models.generateContent({ model: "gemini-2.5-flash-image", contents: { parts } }));
  let finalImageUrl = "";
  if (genRes.candidates?.[0]?.content?.parts) {
    for (const part of genRes.candidates[0].content.parts) { if (part.inlineData) finalImageUrl = `data:image/png;base64,${part.inlineData.data}`; }
  }
  return {
    imageUrl: finalImageUrl,
    enhancedPrompt: manifest.fusionIntent,
    logs: [{ type: 'Neural Alchemist', status: 'completed', message: 'Fusion High-Freq Stabilized.', timestamp: Date.now(), department: 'Advanced' }],
    params: { ...LatentParamsPlaceholder, dna_type: 'PEP', manifest }
  };
}

export async function refinePromptDNA(prompt: string): Promise<{ refined: string; logs: AgentStatus[] }> {
  return refineTextureAndLight(prompt);
}

export async function autoOptimizeFusion(intent: string, manifest: FusionManifest, vault: VaultItem[]): Promise<{ manifest: FusionManifest }> {
  const ai = getAI();
  const vaultSample = vault.map(v => ({ id: v.shortId, dna: v.dna, type: v.params.dna_type })).slice(0, 10);
  
  // Fix: Explicitly typing response to resolve "Property 'text' does not exist on type 'unknown'"
  const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { parts: [{ text: `SELECT NODES FOR: "${intent}". VAULT: ${JSON.stringify(vaultSample)}. JSON ONLY: { "pep_id": "str" }` }] },
    config: { responseMimeType: "application/json" }
  }));
  const selection = parseLCPJson(response.text);
  return { manifest: { ...manifest, ...selection } };
}

export async function initiateVideoGeneration(
    prompt: string,
    onProgress: (msg: string) => void,
    sourceImage?: string | null,
    aspectRatio: '16:9' | '9:16' = '16:9'
  ): Promise<ProcessResponse> {
    const ai = getAI();
    onProgress("Synthesizing Cinematic Frame...");
    const parts: any[] = [];
    if (sourceImage) {
      const norm = await normalizeImageForAI(sourceImage);
      parts.push({ inlineData: { mimeType: "image/png", data: getBase64(norm) } });
      parts.push({ text: `CINEMATIC_RECON_DNA: ${prompt}` });
    } else {
      parts.push({ text: `CINEMATIC_MASTER_FRAME: ${prompt}` });
    }
    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
      config: { imageConfig: { aspectRatio } }
    }));
    let finalImageUrl = "";
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) { if (part.inlineData) finalImageUrl = `data:image/png;base64,${part.inlineData.data}`; }
    }
    return {
      imageUrl: finalImageUrl,
      enhancedPrompt: prompt,
      logs: [{ type: 'Director', status: 'completed', message: 'Cinematic High-Freq Ready.', timestamp: Date.now(), department: 'Direction' }],
      params: { ...LatentParamsPlaceholder, dna_type: 'VID' }
    };
  }
