
export type AgentType = 
  | 'Director' | 'Meta-Prompt Translator' | 'Consensus Judge' | 'Scriptwriter' | 'Visual Scout'
  | 'Anatomy Specialist' | 'Texture Master' | 'Lighting Architect'
  | 'Anatomy Critic' | 'Luminance Critic' | 'Epidermal Specialist'
  | 'Lens Specialist' | 'Composition Analyst'
  | 'Neural Alchemist' | 'Latent Optimizer'
  | 'Puppeteer Agent' | 'Pose Extractor' | 'IK Solver'
  | 'Temporal Architect' | 'Motion Sculptor' | 'Fluidity Critic'
  | 'Identity Guard' | 'Visual Quality Judge' | 'Visual Archivist'
  | 'Digital DNA Curator' | 'Noise & Geometry Critic';

export type ComponentType = 'PEP' | 'POP' | 'POV' | 'AMB' | 'VID';

export type ProcessingSpeed = 'Fast' | 'Balanced' | 'Deliberate' | 'Debug';

export type WarpMethod = 'affine' | 'thin_plate' | 'deformation';

export interface Keypoint {
  name: string;
  position: [number, number];
  confidence: number;
}

export interface PoseSkeleton {
  keypoints: Keypoint[];
  boundingBox: { x: number; y: number; width: number; height: number };
}

export interface CategorizedDNA {
  dna_token?: string;
  character: string;
  pose: string;
  environment: string;
  technical_tags: string[];
  static_identity?: string;
  texture_signature?: string;
  color_palette?: string[];
}

export interface PoseData {
  imageUrl: string;
  strength: number;
  symmetry_strength?: number;
  rigid_integrity?: number;
  preserveIdentity: boolean;
  enabled?: boolean;
  isPoseLocked?: boolean;
  warpMethod?: WarpMethod;
  warpedPreviewUrl?: string;
  sourcePose?: PoseSkeleton;
  targetPose?: PoseSkeleton;
  technicalDescription?: string; 
  dna?: CategorizedDNA;
}

export interface FusionManifest {
  pep_id?: string;
  pop_id?: string;
  pov_id?: string;
  amb_id?: string;
  weights: {
    pep: number;
    pop: number;
    pov: number;
    amb: number;
  };
  style_modifiers: string[];
  surgicalSwap: boolean;
  fusionIntent: string;
  protectionStrength: number;
}

export interface LatentParams {
  z_anatomy: number;
  z_structure: number; 
  z_lighting: number;  
  z_texture: number;   
  hz_range: string;
  structural_fidelity: number;
  scale_factor: number;
  dna_type?: ComponentType;
  manifest?: FusionManifest;
  pose_control?: PoseData;
  processing_speed?: ProcessingSpeed;
  auto_refine_active?: boolean;
  auto_tune_active?: boolean; 
  dna?: CategorizedDNA;
  neural_metrics: {
    loss_mse: number;
    ssim_index: number;
    tensor_vram: number;
    iteration_count: number;
    consensus_score: number;
    realism_score?: number;
    temporal_consistency?: number;
    scout_diversity?: number;
    learning_efficiency?: number;
    hallucination_risk?: number;
    reflection_cycles?: number;
    visual_critique?: string;
    qc_verdict?: 'APPROVED' | 'REPROVADO' | 'RETRY_PENDING';
    qc_checklist?: {
      anatomy: boolean;
      physics: boolean;
      artifacts: boolean;
    };
  };
}

export interface VaultItem {
  id: string;
  shortId: string;
  imageUrl: string;
  originalImageUrl: string;
  prompt: string;
  agentHistory: AgentStatus[];
  params: LatentParams;
  rating: number;
  timestamp: number;
  videoUrl?: string;
  dna?: CategorizedDNA;
  usageCount: number;
  neuralPreferenceScore: number;
}

export interface AgentStatus {
  type: AgentType;
  status: 'idle' | 'processing' | 'completed' | 'error';
  message: string;
  timestamp: number;
  department?: string;
  pacing_meta?: {
    thinking_stage: string;
    cycle_count: number;
    delay_ms: number;
  };
  lcp_op?: {
    operation: string;
    priority: string;
    focus_channels: string[];
  };
}

export interface ScoutCandidate {
  id: string;
  title: string;
  source_layer: string;
  quality_metrics: {
    technical: number;
    aesthetic: number;
  };
  composite_score: number;
  votes: { agent: string; score: number; critique: string }[];
  dna_preview: {
    z_anatomy?: number;
    z_structure?: number;
    z_lighting?: number;
    z_texture?: number;
  };
}

export interface ScoutData {
  candidates: ScoutCandidate[];
  winner_id: string;
  consensus_report: string;
  search_stats: {
    premium_hits: number;
    general_hits: number;
    internal_hits: number;
  };
}

export interface ProcessResponse {
  imageUrl: string;
  videoUrl?: string;
  enhancedPrompt: string;
  logs: AgentStatus[];
  params: LatentParams;
  groundingLinks?: { title: string; uri: string }[];
  scout_data?: ScoutData;
}
