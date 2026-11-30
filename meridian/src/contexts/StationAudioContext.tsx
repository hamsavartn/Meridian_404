'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  HauntedReceiverAudio,
  type AudioChapterId,
  type AudioStatusState,
  type MeridianAudioDetails,
  type TransmissionFragmentId,
} from '@/components/meridian/AudioEngine';

export type AudioSceneMode = 'idle' | 'home' | 'receiver';

export interface StationAudioContextValue {
  isAudioEnabled: boolean;
  audioSupported: boolean;
  scene: AudioSceneMode;
  afGainLevel: number;
  scoreEnabled: boolean;
  receiverEnabled: boolean;
  voiceEnabled: boolean;
  scoreLevel: number;
  receiverLevel: number;
  voiceLevel: number;
  duckingActive: boolean;
  activeFragmentId: TransmissionFragmentId | null;
  currentChapter: AudioChapterId;
  setScene: (scene: AudioSceneMode) => void;
  setAfGainLevel: (gain: number) => void;
  setScoreEnabled: (enabled: boolean) => void;
  setReceiverEnabled: (enabled: boolean) => void;
  setVoiceEnabled: (enabled: boolean) => void;
  setScoreLevel: (level: number) => void;
  setReceiverLevel: (level: number) => void;
  setVoiceLevel: (level: number) => void;
  setChapterContext: (chapter: AudioChapterId, phantomWidened: boolean) => void;
  toggleFromUserGesture: () => void;
  muteImmediately: () => void;
  updateReceiverTelemetry: (
    signalStrength: number,
    noiseFloor: number,
    deltaMHz: number,
    afGain?: number
  ) => void;
  playRelayClick: () => void;
  playTuningTick: () => void;
  playLockTone: () => void;
  playRecoveryConfirm: () => void;
  isPlayingTransmission: boolean;
  playTransmissionPreview: (fragmentId?: TransmissionFragmentId) => void;
  stopTransmissionPreview: () => void;
}

const emptySubscribe = () => () => {};
const checkAudioSupport = (): boolean =>
  typeof window !== 'undefined' &&
  Boolean(
    window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  );

const DEFAULT_DETAILS: MeridianAudioDetails = {
  state: 'disposed',
  scoreEnabled: true,
  receiverEnabled: true,
  voiceEnabled: true,
  scoreLevel: 0.65,
  receiverLevel: 0.78,
  voiceLevel: 0.85,
  duckingActive: false,
  activeFragmentId: null,
  chapter: 1,
  phantomWidened: false,
  scoreGain: 0,
  receiverGain: 0,
  voiceGain: 0,
};

const DEFAULT_AUDIO_CONTEXT: StationAudioContextValue = {
  isAudioEnabled: false,
  audioSupported: true,
  scene: 'idle',
  afGainLevel: 0.72,
  scoreEnabled: true,
  receiverEnabled: true,
  voiceEnabled: true,
  scoreLevel: 0.65,
  receiverLevel: 0.78,
  voiceLevel: 0.85,
  duckingActive: false,
  activeFragmentId: null,
  currentChapter: 1,
  setScene: () => {},
  setAfGainLevel: () => {},
  setScoreEnabled: () => {},
  setReceiverEnabled: () => {},
  setVoiceEnabled: () => {},
  setScoreLevel: () => {},
  setReceiverLevel: () => {},
  setVoiceLevel: () => {},
  setChapterContext: () => {},
  toggleFromUserGesture: () => {},
  muteImmediately: () => {},
  updateReceiverTelemetry: () => {},
  playRelayClick: () => {},
  playTuningTick: () => {},
  playLockTone: () => {},
  playRecoveryConfirm: () => {},
  isPlayingTransmission: false,
  playTransmissionPreview: () => {},
  stopTransmissionPreview: () => {},
};

const StationAudioContext = createContext<StationAudioContextValue>(DEFAULT_AUDIO_CONTEXT);

/**
 * Single Shared Audio Provider mounted in root layout.
 * - Starts SILENT / OFF with ZERO AudioContext created until explicit user gesture.
 * - Coordinates independent SCORE, RECEIVER, and VOICE layers with automatic voice ducking.
 * - Never auto-plays voice fragments; immediately mutes on master mute, unmount, or visibility hidden.
 */
export function StationAudioProvider({ children }: { children: React.ReactNode }) {
  const synthRef = useRef<HauntedReceiverAudio | null>(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(false);
  const [isPlayingTransmission, setIsPlayingTransmission] = useState(false);
  const [activeFragmentId, setActiveFragmentId] = useState<TransmissionFragmentId | null>(null);
  const [duckingActive, setDuckingActive] = useState(false);
  const [scene, setSceneState] = useState<AudioSceneMode>('idle');
  const [afGainLevel, setAfGainLevel] = useState(0.72);
  const [scoreEnabled, setScoreEnabledState] = useState(true);
  const [receiverEnabled, setReceiverEnabledState] = useState(true);
  const [voiceEnabled, setVoiceEnabledState] = useState(true);
  const [scoreLevel, setScoreLevelState] = useState(0.65);
  const [receiverLevel, setReceiverLevelState] = useState(0.78);
  const [voiceLevel, setVoiceLevelState] = useState(0.85);
  const [currentChapter, setCurrentChapter] = useState<AudioChapterId>(1);
  const [phantomWidened, setPhantomWidened] = useState(false);

  const audioSupported = useSyncExternalStore(emptySubscribe, checkAudioSupport, () => true);

  const getOrCreateSynth = useCallback(() => {
    if (!synthRef.current) {
      const synth = new HauntedReceiverAudio();
      synth.setLayerSettings({
        scoreEnabled,
        receiverEnabled,
        voiceEnabled,
        scoreLevel,
        receiverLevel,
        voiceLevel,
      });
      synth.setChapterEvolution(currentChapter, phantomWidened);
      synthRef.current = synth;
    }
    return synthRef.current;
  }, [
    scoreEnabled,
    receiverEnabled,
    voiceEnabled,
    scoreLevel,
    receiverLevel,
    voiceLevel,
    currentChapter,
    phantomWidened,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.__meridianAudioState = (): AudioStatusState =>
      synthRef.current?.getState() ?? 'disposed';
    window.__meridianAudioDetails = (): MeridianAudioDetails =>
      synthRef.current?.getDetails() ?? {
        ...DEFAULT_DETAILS,
        scoreEnabled,
        receiverEnabled,
        voiceEnabled,
        scoreLevel,
        receiverLevel,
        voiceLevel,
        duckingActive,
        activeFragmentId,
        chapter: currentChapter,
        phantomWidened,
      };
  }, [
    scoreEnabled,
    receiverEnabled,
    voiceEnabled,
    scoreLevel,
    receiverLevel,
    voiceLevel,
    duckingActive,
    activeFragmentId,
    currentChapter,
    phantomWidened,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    return () => {
      if (synthRef.current) {
        synthRef.current.destroy();
        synthRef.current = null;
      }
      window.__meridianAudioState = () => 'disposed';
      window.__meridianAudioDetails = () => DEFAULT_DETAILS;
    };
  }, []);

  const muteImmediately = useCallback(() => {
    setIsAudioEnabled(false);
    setIsPlayingTransmission(false);
    setActiveFragmentId(null);
    setDuckingActive(false);
    if (synthRef.current) {
      synthRef.current.stopTransmissionFragment();
      synthRef.current.setMuted(true, afGainLevel);
    }
  }, [afGainLevel]);

  // Tab hidden: silence immediately and require explicit click again on return (zero unexpected autoplay)
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && (isAudioEnabled || isPlayingTransmission)) {
        setIsAudioEnabled(false);
        setIsPlayingTransmission(false);
        setActiveFragmentId(null);
        setDuckingActive(false);
        synthRef.current?.stopTransmissionFragment();
        synthRef.current?.setMuted(true, afGainLevel);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [isAudioEnabled, isPlayingTransmission, afGainLevel]);

  const toggleFromUserGesture = useCallback(() => {
    if (typeof window === 'undefined' || !audioSupported) return;
    const synth = getOrCreateSynth();
    setIsAudioEnabled((prev) => {
      const next = !prev;
      if (next) {
        synth.init();
        synth.setLayerSettings({
          scoreEnabled,
          receiverEnabled,
          voiceEnabled,
          scoreLevel,
          receiverLevel,
          voiceLevel,
        });
        synth.setChapterEvolution(currentChapter, phantomWidened);
        synth.setMuted(false, afGainLevel, scene);
      } else {
        setIsPlayingTransmission(false);
        setActiveFragmentId(null);
        setDuckingActive(false);
        synth.stopTransmissionFragment();
        synth.setMuted(true, afGainLevel, scene);
      }
      return next;
    });
  }, [
    audioSupported,
    getOrCreateSynth,
    scoreEnabled,
    receiverEnabled,
    voiceEnabled,
    scoreLevel,
    receiverLevel,
    voiceLevel,
    currentChapter,
    phantomWidened,
    afGainLevel,
    scene,
  ]);

  const setScoreEnabled = useCallback((enabled: boolean) => {
    setScoreEnabledState(enabled);
    synthRef.current?.setLayerSettings({ scoreEnabled: enabled });
  }, []);

  const setReceiverEnabled = useCallback((enabled: boolean) => {
    setReceiverEnabledState(enabled);
    synthRef.current?.setLayerSettings({ receiverEnabled: enabled });
  }, []);

  const setVoiceEnabled = useCallback((enabled: boolean) => {
    setVoiceEnabledState(enabled);
    if (!enabled) {
      setIsPlayingTransmission(false);
      setActiveFragmentId(null);
      setDuckingActive(false);
    }
    synthRef.current?.setLayerSettings({ voiceEnabled: enabled });
  }, []);

  const setScoreLevel = useCallback((level: number) => {
    const clamped = Math.max(0, Math.min(1, level));
    setScoreLevelState(clamped);
    synthRef.current?.setLayerSettings({ scoreLevel: clamped });
  }, []);

  const setReceiverLevel = useCallback((level: number) => {
    const clamped = Math.max(0, Math.min(1, level));
    setReceiverLevelState(clamped);
    synthRef.current?.setLayerSettings({ receiverLevel: clamped });
  }, []);

  const setVoiceLevel = useCallback((level: number) => {
    const clamped = Math.max(0, Math.min(1, level));
    setVoiceLevelState(clamped);
    synthRef.current?.setLayerSettings({ voiceLevel: clamped });
  }, []);

  const setChapterContext = useCallback(
    (chapter: AudioChapterId, widened: boolean) => {
      setCurrentChapter(chapter);
      setPhantomWidened(widened);
      synthRef.current?.setChapterEvolution(chapter, widened);
    },
    []
  );

  const setScene = useCallback(
    (nextScene: AudioSceneMode) => {
      setSceneState(nextScene);
      if (synthRef.current && isAudioEnabled) {
        synthRef.current.setSceneProfile(nextScene, afGainLevel);
      }
    },
    [isAudioEnabled, afGainLevel]
  );

  useEffect(() => {
    if (synthRef.current && isAudioEnabled) {
      synthRef.current.setSceneProfile(scene, afGainLevel);
    }
  }, [scene, afGainLevel, isAudioEnabled]);

  const updateReceiverTelemetry = useCallback(
    (signalStrength: number, noiseFloor: number, deltaMHz: number, customGain?: number) => {
      if (!synthRef.current || !isAudioEnabled) return;
      synthRef.current.updateSignalTelemetry(
        signalStrength,
        noiseFloor,
        deltaMHz,
        customGain ?? afGainLevel
      );
    },
    [isAudioEnabled, afGainLevel]
  );

  const playRelayClick = useCallback(() => {
    if (synthRef.current && isAudioEnabled) synthRef.current.playRelayClick();
  }, [isAudioEnabled]);

  const playTuningTick = useCallback(() => {
    if (synthRef.current && isAudioEnabled) synthRef.current.playTuningDetent();
  }, [isAudioEnabled]);

  const playLockTone = useCallback(() => {
    if (synthRef.current && isAudioEnabled) synthRef.current.playLockTone();
  }, [isAudioEnabled]);

  const playRecoveryConfirm = useCallback(() => {
    if (synthRef.current && isAudioEnabled) synthRef.current.playBroadcastConfirm();
  }, [isAudioEnabled]);

  const playTransmissionPreview = useCallback(
    (fragmentId: TransmissionFragmentId = 'watch-01') => {
      if (typeof window === 'undefined' || !audioSupported) return;
      const synth = getOrCreateSynth();
      synth.init();
      setVoiceEnabledState(true);
      synth.setLayerSettings({
        scoreEnabled,
        receiverEnabled,
        voiceEnabled: true,
        scoreLevel,
        receiverLevel,
        voiceLevel,
      });
      synth.setChapterEvolution(currentChapter, phantomWidened);
      synth.setMuted(false, afGainLevel, scene);
      setIsAudioEnabled(true);
      setIsPlayingTransmission(true);
      setActiveFragmentId(fragmentId);
      setDuckingActive(true);
      synth.playTransmissionFragment(fragmentId, () => {
        setIsPlayingTransmission(false);
        setActiveFragmentId(null);
        setDuckingActive(false);
      });
    },
    [
      audioSupported,
      getOrCreateSynth,
      scoreEnabled,
      receiverEnabled,
      scoreLevel,
      receiverLevel,
      voiceLevel,
      currentChapter,
      phantomWidened,
      afGainLevel,
      scene,
    ]
  );

  const stopTransmissionPreview = useCallback(() => {
    synthRef.current?.stopTransmissionFragment();
    setIsPlayingTransmission(false);
    setActiveFragmentId(null);
    setDuckingActive(false);
  }, []);

  const value = useMemo<StationAudioContextValue>(
    () => ({
      isAudioEnabled,
      audioSupported,
      scene,
      afGainLevel,
      scoreEnabled,
      receiverEnabled,
      voiceEnabled,
      scoreLevel,
      receiverLevel,
      voiceLevel,
      duckingActive,
      activeFragmentId,
      currentChapter,
      setScene,
      setAfGainLevel,
      setScoreEnabled,
      setReceiverEnabled,
      setVoiceEnabled,
      setScoreLevel,
      setReceiverLevel,
      setVoiceLevel,
      setChapterContext,
      toggleFromUserGesture,
      muteImmediately,
      updateReceiverTelemetry,
      playRelayClick,
      playTuningTick,
      playLockTone,
      playRecoveryConfirm,
      isPlayingTransmission,
      playTransmissionPreview,
      stopTransmissionPreview,
    }),
    [
      isAudioEnabled,
      audioSupported,
      scene,
      afGainLevel,
      scoreEnabled,
      receiverEnabled,
      voiceEnabled,
      scoreLevel,
      receiverLevel,
      voiceLevel,
      duckingActive,
      activeFragmentId,
      currentChapter,
      setScene,
      setScoreEnabled,
      setReceiverEnabled,
      setVoiceEnabled,
      setScoreLevel,
      setReceiverLevel,
      setVoiceLevel,
      setChapterContext,
      toggleFromUserGesture,
      muteImmediately,
      updateReceiverTelemetry,
      playRelayClick,
      playTuningTick,
      playLockTone,
      playRecoveryConfirm,
      isPlayingTransmission,
      playTransmissionPreview,
      stopTransmissionPreview,
    ]
  );

  return <StationAudioContext.Provider value={value}>{children}</StationAudioContext.Provider>;
}

export function useStationAudio() {
  return useContext(StationAudioContext);
}
