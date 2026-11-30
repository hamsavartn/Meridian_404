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
import { HauntedReceiverAudio, type AudioStatusState } from '@/components/meridian/AudioEngine';

export type AudioSceneMode = 'idle' | 'home' | 'receiver';

export interface StationAudioContextValue {
  isAudioEnabled: boolean;
  audioSupported: boolean;
  scene: AudioSceneMode;
  afGainLevel: number;
  setScene: (scene: AudioSceneMode) => void;
  setAfGainLevel: (gain: number) => void;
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
  playTransmissionPreview: () => void;
  stopTransmissionPreview: () => void;
}

const emptySubscribe = () => () => {};
const checkAudioSupport = (): boolean =>
  typeof window !== 'undefined' &&
  Boolean(
    window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  );

const DEFAULT_AUDIO_CONTEXT: StationAudioContextValue = {
  isAudioEnabled: false,
  audioSupported: true,
  scene: 'idle',
  afGainLevel: 0.72,
  setScene: () => {},
  setAfGainLevel: () => {},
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
 * - Starts SILENT / OFF with ZERO AudioContext created until explicit user click/tap.
 * - Shares one Web Audio synthesizer instance across Home, Microsite, and 404 console.
 * - Safely mutes on tab visibility loss without unexpectedly resuming without user gesture.
 */
export function StationAudioProvider({ children }: { children: React.ReactNode }) {
  const synthRef = useRef<HauntedReceiverAudio | null>(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(false);
  const [isPlayingTransmission, setIsPlayingTransmission] = useState(false);
  const [scene, setSceneState] = useState<AudioSceneMode>('idle');
  const [afGainLevel, setAfGainLevel] = useState(0.72);
  const audioSupported = useSyncExternalStore(emptySubscribe, checkAudioSupport, () => true);

  const getOrCreateSynth = useCallback(() => {
    if (!synthRef.current) {
      synthRef.current = new HauntedReceiverAudio();
    }
    return synthRef.current;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.__meridianAudioState = (): AudioStatusState =>
      synthRef.current?.getState() ?? 'disposed';

    return () => {
      if (synthRef.current) {
        synthRef.current.destroy();
        synthRef.current = null;
      }
      window.__meridianAudioState = () => 'disposed';
    };
  }, []);

  const muteImmediately = useCallback(() => {
    setIsAudioEnabled(false);
    setIsPlayingTransmission(false);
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
        synth.setMuted(false, afGainLevel, scene);
      } else {
        setIsPlayingTransmission(false);
        synth.stopTransmissionFragment();
        synth.setMuted(true, afGainLevel, scene);
      }
      return next;
    });
  }, [audioSupported, getOrCreateSynth, afGainLevel, scene]);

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

  const playTransmissionPreview = useCallback(() => {
    if (typeof window === 'undefined' || !audioSupported) return;
    const synth = getOrCreateSynth();
    synth.init();
    synth.setMuted(false, afGainLevel, scene);
    setIsAudioEnabled(true);
    setIsPlayingTransmission(true);
    synth.playTransmissionFragment(() => {
      setIsPlayingTransmission(false);
    });
  }, [audioSupported, getOrCreateSynth, afGainLevel, scene]);

  const stopTransmissionPreview = useCallback(() => {
    synthRef.current?.stopTransmissionFragment();
    setIsPlayingTransmission(false);
  }, []);

  const value = useMemo<StationAudioContextValue>(
    () => ({
      isAudioEnabled,
      audioSupported,
      scene,
      afGainLevel,
      setScene,
      setAfGainLevel,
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
      setScene,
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
