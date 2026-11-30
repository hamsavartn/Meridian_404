// ============================================================
// MERIDIAN LISTENING STATION 07 — FILE 04-A Type Definitions
// ============================================================

export type ReceiverPhase =
  | 'IDLE_STATIC'
  | 'CARRIER_DETECTED'
  | 'SWEEPING'
  | 'NEAR_LOCK'
  | 'LOCKED'
  | 'FRAGMENT_RECOVERED'
  | 'TRANSMISSION_COMPLETE'
  | 'SECRET_REVEALED';

export type SignalBand = 'LOW_LF' | 'NIGHT_WATCH_HF';
export type ModulationMode = 'USB' | 'LSB' | 'CW' | 'AM';
export type IFBandwidth = 'WIDE_6KHZ' | 'MED_2_4KHZ' | 'NARROW_500HZ';
export type DifficultyMode = 'ASSISTED' | 'STANDARD' | 'EXPERT';
export type ReceiverTabId = 'tuning' | 'anatomy' | 'transmission';
export type CameraPresetId = 'RESET' | 'FRONT' | 'SIDE' | 'REAR' | 'DETAIL';
export type ReflectionState = 'hidden' | 'glimpse' | 'examined';

export type AchievementId =
  | 'CARRIER_ACQUIRED'
  | 'CLEAN_FILTER'
  | 'FULL_DECODE'
  | 'HIDDEN_BEACON'
  | 'EXPERT_TUNER';

export interface SignalStageMetrics {
  antennaUv: number;
  preselectorMv: number;
  jfetLnaMv: number;
  firstIFMv: number;
  secondIFMv: number;
  detectorMv: number;
  audioOutV: number;
}

export interface SignalTelemetry {
  tunerMHz: number;
  fineOffsetKHz: number;
  effectiveMHz: number;
  targetMHz: number;
  deltaMHz: number;
  freqErrorKHz: number;
  signalStrength: number; // 0.05..1.0
  snrDb: number;          // Measured DSP power SNR in dB
  noiseFloor: number;     // 0.04..0.95
  legibility: number;     // 0.0..1.0
  receptionQuality: number; // 0..100 integer clarity percentage
  sMeterAngleDeg: number; // -42..+42 deg
  lampState: 'RED_STANDBY' | 'WARM_DRIFT' | 'PHOSPHOR_LOCK';
  unlockedStages: number; // 0..5
  stageIndex: 1 | 2 | 3;  // Game progression stage (Find -> Clean -> Recover)
  peakBinNorm: number;    // 0.0..1.0 normalized frequency position
  interferenceBinNorm: number;
  agcGainLinear: number;
  isOverloaded: boolean;
  clippingRatio: number;
  crcHex: string;
  crcValid: boolean;
  preFilterSpectrumNorm?: Float32Array;
  postFilterSpectrumNorm?: Float32Array;
  demodScopeSamples?: Float32Array;
  stageRms?: SignalStageMetrics;
}

export interface TransmissionFragment {
  id: string;
  offsetLabel: string;
  snrLabel: string;
  confidenceLabel: string;
  noisyText: string;
  clearText: string;
}

export interface RouteSuggestion {
  label: string;
  href: string;
  description: string;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW' | 'FALLBACK';
  matchedTokens: string[];
  reason: string;
}

export interface TransmissionRecord {
  accession: string;
  requestedPath: string;
  decodedSlug: string;
  targetMHz: number;
  targetMode: Exclude<ModulationMode, 'AM'>;
  seedVariant: 0 | 1 | 2;
  interferenceOffsetMHz: number;
  bandLabel: string;
  watchEpoch: string;
  operatorName: string;
  simulatedFlux: string;
  fragments: [TransmissionFragment, TransmissionFragment, TransmissionFragment];
  finalMessage: string;
  operatorNote: string;
  secretCadence: string;
  secretDecoded: string;
  suggestion: RouteSuggestion;
}

export interface ReceiverState {
  phase: ReceiverPhase;
  activeTab: ReceiverTabId;
  band: SignalBand;
  mode: ModulationMode;
  bandwidth: IFBandwidth;
  difficulty: DifficultyMode;
  tunerMHz: number;
  fineOffsetKHz: number; // -5.0 .. +5.0 kHz fine vernier BFO trim
  gainLevel: number;     // RF gain 0.25 .. 1.0
  afGainLevel: number;   // Audio output volume 0.20 .. 1.0
  sweepProgress: number; // 0 .. 100
  decodeProgress: number; // 0 .. 100
  secretRevealed: boolean;
  hintVisible: boolean;
  arrivalComplete: boolean;
  recorderAnomalyTriggered: boolean;
  phantomTraceUnlocked: boolean;
  reflectionState: ReflectionState;
  achievements: AchievementId[];
  record: TransmissionRecord;
}

export type ReceiverAction =
  | { type: 'SET_TAB'; tab: ReceiverTabId }
  | { type: 'COMPLETE_ARRIVAL' }
  | { type: 'TRIGGER_RECORDER_ANOMALY' }
  | { type: 'UNLOCK_PHANTOM_TRACE' }
  | { type: 'SET_REFLECTION_STATE'; state: ReflectionState }
  | { type: 'START_SWEEP' }
  | { type: 'STEP_SWEEP'; tunerMHz: number; progress: number }
  | { type: 'SETTLE_SWEEP'; tunerMHz: number }
  | { type: 'FIND_CARRIER' }
  | { type: 'TUNE_MHZ'; value: number }
  | { type: 'SET_FINE_KHZ'; value: number }
  | { type: 'LOCK_CARRIER' }
  | { type: 'START_DECODE' }
  | { type: 'TICK_DECODE'; progress: number }
  | { type: 'REPLAY_FRAGMENT' }
  | { type: 'REVEAL_SECRET' }
  | { type: 'SET_BAND'; band: SignalBand }
  | { type: 'SET_MODE'; mode: ModulationMode }
  | { type: 'SET_BANDWIDTH'; bandwidth: IFBandwidth }
  | { type: 'SET_DIFFICULTY'; difficulty: DifficultyMode }
  | { type: 'SET_GAIN'; value: number }
  | { type: 'SET_AF_GAIN'; value: number }
  | { type: 'TOGGLE_HINT' }
  | { type: 'RESET' };
