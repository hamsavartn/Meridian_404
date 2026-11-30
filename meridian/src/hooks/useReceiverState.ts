'use client';

import { useReducer, useEffect, useRef, useCallback } from 'react';
import type {
  AchievementId,
  ReceiverAction,
  ReceiverState,
  SignalBand,
} from '@/types/meridian';
import { buildTransmissionRecord } from '@/lib/urlParser';
import {
  BAND_MIN_MHZ,
  DEFAULT_TUNER_MHZ,
  LOCK_TOLERANCE_MHZ,
  NEAR_LOCK_TOLERANCE_MHZ,
  clampFineKHz,
  clampTunerMHz,
} from '@/lib/signalModel';

function addAchievement(list: AchievementId[], badge: AchievementId): AchievementId[] {
  return list.includes(badge) ? list : [...list, badge];
}

export function createInitialReceiverState(pathname: string): ReceiverState {
  const record = buildTransmissionRecord(pathname);
  return {
    phase: 'IDLE_STATIC',
    activeTab: 'tuning',
    band: 'NIGHT_WATCH_HF',
    mode: record.targetMode,
    bandwidth: 'MED_2_4KHZ',
    difficulty: 'STANDARD',
    tunerMHz: DEFAULT_TUNER_MHZ,
    fineOffsetKHz: 0,
    gainLevel: 0.78,
    afGainLevel: 0.72,
    sweepProgress: 0,
    decodeProgress: 0,
    secretRevealed: false,
    hintVisible: false,
    arrivalComplete: false,
    recorderAnomalyTriggered: false,
    phantomTraceUnlocked: false,
    reflectionState: 'hidden',
    achievements: [],
    record,
  };
}

function phaseFromTuner(
  tunerMHz: number,
  fineOffsetKHz: number,
  targetMHz: number,
  currentPhase: ReceiverState['phase']
): ReceiverState['phase'] {
  if (
    currentPhase === 'FRAGMENT_RECOVERED' ||
    currentPhase === 'TRANSMISSION_COMPLETE' ||
    currentPhase === 'SECRET_REVEALED'
  ) {
    return currentPhase;
  }
  const effectiveMHz = tunerMHz + fineOffsetKHz * 0.001;
  const delta = Math.abs(effectiveMHz - targetMHz);
  if (delta <= LOCK_TOLERANCE_MHZ) return 'LOCKED';
  if (delta <= NEAR_LOCK_TOLERANCE_MHZ) return 'NEAR_LOCK';
  if (delta <= 0.42) return 'CARRIER_DETECTED';
  return 'IDLE_STATIC';
}

/** Strictly phase-guarded receiver reducer so stale timers never resurrect after RESET. */
export function receiverReducer(state: ReceiverState, action: ReceiverAction): ReceiverState {
  switch (action.type) {
    case 'SET_TAB':
      return { ...state, activeTab: action.tab };

    case 'COMPLETE_ARRIVAL':
      return { ...state, arrivalComplete: true };

    case 'TRIGGER_RECORDER_ANOMALY':
      return { ...state, recorderAnomalyTriggered: true };

    case 'UNLOCK_PHANTOM_TRACE':
      return { ...state, phantomTraceUnlocked: true };

    case 'SET_REFLECTION_STATE':
      return { ...state, reflectionState: action.state };

    case 'START_SWEEP': {
      return {
        ...state,
        arrivalComplete: true,
        phase: 'SWEEPING',
        sweepProgress: 0,
        decodeProgress: 0,
        secretRevealed: false,
        tunerMHz: BAND_MIN_MHZ,
      };
    }

    case 'STEP_SWEEP': {
      if (state.phase !== 'SWEEPING') return state;
      return {
        ...state,
        tunerMHz: clampTunerMHz(action.tunerMHz),
        sweepProgress: action.progress,
      };
    }

    case 'SETTLE_SWEEP': {
      if (state.phase !== 'SWEEPING') return state;
      const settledMHz = clampTunerMHz(action.tunerMHz);
      const nextPhase = phaseFromTuner(
        settledMHz,
        state.fineOffsetKHz,
        state.record.targetMHz,
        'IDLE_STATIC'
      );
      return {
        ...state,
        tunerMHz: settledMHz,
        sweepProgress: 100,
        phase: nextPhase,
        recorderAnomalyTriggered:
          state.recorderAnomalyTriggered || nextPhase === 'NEAR_LOCK' || nextPhase === 'LOCKED',
        phantomTraceUnlocked:
          state.phantomTraceUnlocked || nextPhase === 'NEAR_LOCK' || nextPhase === 'LOCKED',
        achievements:
          nextPhase === 'NEAR_LOCK' || nextPhase === 'LOCKED'
            ? addAchievement(state.achievements, 'CARRIER_ACQUIRED')
            : state.achievements,
      };
    }

    case 'FIND_CARRIER': {
      if (state.phase === 'TRANSMISSION_COMPLETE' || state.phase === 'SECRET_REVEALED') {
        return state;
      }
      return {
        ...state,
        arrivalComplete: true,
        phase: 'SWEEPING',
        sweepProgress: 0,
        decodeProgress: 0,
        tunerMHz: BAND_MIN_MHZ,
        bandwidth: 'NARROW_500HZ',
        mode: state.record.targetMode,
        fineOffsetKHz: 0,
        gainLevel: 0.78,
      };
    }

    case 'TUNE_MHZ': {
      const nextMHz = clampTunerMHz(action.value);
      if (state.phase === 'SWEEPING' || state.phase === 'FRAGMENT_RECOVERED') {
        return state;
      }
      const nextPhase = phaseFromTuner(
        nextMHz,
        state.fineOffsetKHz,
        state.record.targetMHz,
        state.phase === 'TRANSMISSION_COMPLETE' || state.phase === 'SECRET_REVEALED'
          ? Math.abs(nextMHz - state.record.targetMHz) > NEAR_LOCK_TOLERANCE_MHZ
            ? 'IDLE_STATIC'
            : state.phase
          : state.phase
      );
      const nextBadges =
        nextPhase === 'LOCKED' || nextPhase === 'NEAR_LOCK'
          ? addAchievement(state.achievements, 'CARRIER_ACQUIRED')
          : state.achievements;

      return {
        ...state,
        arrivalComplete: true,
        tunerMHz: nextMHz,
        phase: nextPhase,
        recorderAnomalyTriggered:
          state.recorderAnomalyTriggered || nextPhase === 'CARRIER_DETECTED' || nextPhase === 'NEAR_LOCK',
        phantomTraceUnlocked:
          state.phantomTraceUnlocked || nextPhase === 'NEAR_LOCK' || nextPhase === 'LOCKED',
        decodeProgress: nextPhase === 'IDLE_STATIC' ? 0 : state.decodeProgress,
        achievements: nextBadges,
      };
    }

    case 'SET_FINE_KHZ': {
      const nextFine = clampFineKHz(action.value);
      if (state.phase === 'SWEEPING' || state.phase === 'FRAGMENT_RECOVERED') return state;
      const nextPhase = phaseFromTuner(
        state.tunerMHz,
        nextFine,
        state.record.targetMHz,
        state.phase
      );
      return {
        ...state,
        fineOffsetKHz: nextFine,
        phase: nextPhase,
      };
    }

    case 'LOCK_CARRIER': {
      if (
        state.phase !== 'SWEEPING' &&
        state.phase !== 'NEAR_LOCK' &&
        state.phase !== 'CARRIER_DETECTED'
      ) {
        return state;
      }
      return {
        ...state,
        arrivalComplete: true,
        phase: 'LOCKED',
        sweepProgress: 100,
        tunerMHz: state.record.targetMHz,
        fineOffsetKHz: 0,
        recorderAnomalyTriggered: true,
        phantomTraceUnlocked: true,
        reflectionState: state.reflectionState === 'hidden' ? 'glimpse' : state.reflectionState,
        achievements: addAchievement(state.achievements, 'CARRIER_ACQUIRED'),
      };
    }

    case 'START_DECODE': {
      if (state.phase !== 'LOCKED' && state.phase !== 'NEAR_LOCK' && state.phase !== 'SWEEPING') {
        return state;
      }
      const effectiveMHz = state.tunerMHz + state.fineOffsetKHz * 0.001;
      if (Math.abs(effectiveMHz - state.record.targetMHz) > LOCK_TOLERANCE_MHZ) {
        return state;
      }
      return {
        ...state,
        arrivalComplete: true,
        phase: 'FRAGMENT_RECOVERED',
        decodeProgress: 15,
      };
    }

    case 'TICK_DECODE': {
      if (state.phase !== 'FRAGMENT_RECOVERED') return state;
      if (action.progress >= 100) {
        let badges = addAchievement(state.achievements, 'FULL_DECODE');
        if (state.bandwidth !== 'WIDE_6KHZ' && state.mode === state.record.targetMode) {
          badges = addAchievement(badges, 'CLEAN_FILTER');
        }
        if (state.difficulty === 'EXPERT') {
          badges = addAchievement(badges, 'EXPERT_TUNER');
        }
        return {
          ...state,
          phase: 'TRANSMISSION_COMPLETE',
          decodeProgress: 100,
          achievements: badges,
        };
      }
      return {
        ...state,
        decodeProgress: action.progress,
      };
    }

    case 'REPLAY_FRAGMENT': {
      if (state.phase !== 'TRANSMISSION_COMPLETE' && state.phase !== 'SECRET_REVEALED') {
        return state;
      }
      return {
        ...state,
        phase: 'FRAGMENT_RECOVERED',
        decodeProgress: 10,
        tunerMHz: state.record.targetMHz,
        fineOffsetKHz: 0,
      };
    }

    case 'REVEAL_SECRET': {
      if (state.phase !== 'TRANSMISSION_COMPLETE' && state.phase !== 'SECRET_REVEALED') {
        return state;
      }
      return {
        ...state,
        phase: 'SECRET_REVEALED',
        secretRevealed: true,
        phantomTraceUnlocked: true,
        reflectionState: 'examined',
        achievements: addAchievement(state.achievements, 'HIDDEN_BEACON'),
      };
    }

    case 'SET_BAND':
      return { ...state, band: action.band as SignalBand };

    case 'SET_MODE':
      return { ...state, mode: action.mode };

    case 'SET_BANDWIDTH': {
      let badges = state.achievements;
      if (action.bandwidth === 'NARROW_500HZ' && state.phase === 'LOCKED') {
        badges = addAchievement(badges, 'CLEAN_FILTER');
      }
      return { ...state, bandwidth: action.bandwidth, achievements: badges };
    }

    case 'SET_DIFFICULTY':
      return {
        ...state,
        difficulty: action.difficulty,
        mode: action.difficulty === 'EXPERT' ? 'AM' : state.record.targetMode,
        bandwidth:
          action.difficulty === 'EXPERT'
            ? 'WIDE_6KHZ'
            : action.difficulty === 'ASSISTED'
            ? 'NARROW_500HZ'
            : 'MED_2_4KHZ',
        fineOffsetKHz: action.difficulty === 'EXPERT' ? 3.5 : 0,
        gainLevel: action.difficulty === 'EXPERT' ? 0.94 : 0.78,
        hintVisible: action.difficulty === 'ASSISTED' ? true : state.hintVisible,
      };

    case 'SET_GAIN':
      return { ...state, gainLevel: Math.max(0.25, Math.min(1, action.value)) };

    case 'SET_AF_GAIN':
      return { ...state, afGainLevel: Math.max(0.2, Math.min(1, action.value)) };

    case 'TOGGLE_HINT':
      return { ...state, hintVisible: !state.hintVisible };

    case 'RESET': {
      const next = createInitialReceiverState(state.record.requestedPath);
      return {
        ...next,
        activeTab: state.activeTab,
        difficulty: state.difficulty,
        arrivalComplete: true,
      };
    }

    default:
      return state;
  }
}

export function useReceiverState(pathname: string, reducedMotion = false) {
  const [state, rawDispatch] = useReducer(receiverReducer, pathname, createInitialReceiverState);
  const sweepTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const decodeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStep1Ref = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isAutoFindRef = useRef(false);

  const clearAllTimers = useCallback(() => {
    if (sweepTimerRef.current) {
      clearInterval(sweepTimerRef.current);
      sweepTimerRef.current = null;
    }
    if (decodeTimerRef.current) {
      clearInterval(decodeTimerRef.current);
      decodeTimerRef.current = null;
    }
    if (autoStep1Ref.current) {
      clearTimeout(autoStep1Ref.current);
      autoStep1Ref.current = null;
    }
  }, []);

  const dispatch = useCallback(
    (action: ReceiverAction) => {
      if (action.type === 'RESET' || action.type === 'START_SWEEP') {
        isAutoFindRef.current = false;
        clearAllTimers();
      }
      rawDispatch(action);
    },
    [clearAllTimers]
  );

  useEffect(() => {
    return () => {
      isAutoFindRef.current = false;
      clearAllTimers();
    };
  }, [clearAllTimers]);

  useEffect(() => {
    if (state.phase !== 'SWEEPING') return;

    const target = state.record.targetMHz;
    if (reducedMotion) {
      rawDispatch({ type: 'STEP_SWEEP', tunerMHz: target, progress: 100 });
      rawDispatch({ type: 'LOCK_CARRIER' });
      if (isAutoFindRef.current) {
        rawDispatch({ type: 'START_DECODE' });
      }
      return;
    }

    let step = 0;
    const totalSteps = 26;
    const endMHz = isAutoFindRef.current ? target : Math.max(BAND_MIN_MHZ, target - 0.105);

    if (sweepTimerRef.current) clearInterval(sweepTimerRef.current);
    sweepTimerRef.current = setInterval(() => {
      step += 1;
      const frac = Math.min(1, step / totalSteps);
      const currentMHz = BAND_MIN_MHZ + frac * (endMHz - BAND_MIN_MHZ);

      if (step >= totalSteps) {
        if (sweepTimerRef.current) {
          clearInterval(sweepTimerRef.current);
          sweepTimerRef.current = null;
        }
        rawDispatch({ type: 'STEP_SWEEP', tunerMHz: endMHz, progress: 100 });
        if (isAutoFindRef.current) {
          rawDispatch({ type: 'LOCK_CARRIER' });
          autoStep1Ref.current = setTimeout(() => {
            autoStep1Ref.current = null;
            if (!isAutoFindRef.current) return;
            rawDispatch({ type: 'START_DECODE' });
          }, 300);
        } else {
          rawDispatch({ type: 'SETTLE_SWEEP', tunerMHz: endMHz });
        }
      } else {
        rawDispatch({
          type: 'STEP_SWEEP',
          tunerMHz: currentMHz,
          progress: Math.round(frac * 100),
        });
      }
    }, 36);

    return () => {
      if (sweepTimerRef.current) {
        clearInterval(sweepTimerRef.current);
        sweepTimerRef.current = null;
      }
    };
  }, [state.phase, state.record.targetMHz, reducedMotion]);

  useEffect(() => {
    if (state.phase !== 'FRAGMENT_RECOVERED') return;

    if (reducedMotion) {
      rawDispatch({ type: 'TICK_DECODE', progress: 100 });
      isAutoFindRef.current = false;
      return;
    }

    let pct = 15;
    if (decodeTimerRef.current) clearInterval(decodeTimerRef.current);

    decodeTimerRef.current = setInterval(() => {
      pct += 8;
      if (pct >= 100) {
        if (decodeTimerRef.current) {
          clearInterval(decodeTimerRef.current);
          decodeTimerRef.current = null;
        }
        rawDispatch({ type: 'TICK_DECODE', progress: 100 });
        isAutoFindRef.current = false;
      } else {
        rawDispatch({ type: 'TICK_DECODE', progress: pct });
      }
    }, 52);

    return () => {
      if (decodeTimerRef.current) {
        clearInterval(decodeTimerRef.current);
        decodeTimerRef.current = null;
      }
    };
  }, [state.phase, reducedMotion]);

  const triggerFindCarrier = useCallback(() => {
    clearAllTimers();
    isAutoFindRef.current = true;
    rawDispatch({ type: 'FIND_CARRIER' });
  }, [clearAllTimers]);

  const effectiveMHz = state.tunerMHz + state.fineOffsetKHz * 0.001;
  const isLocked =
    Math.abs(effectiveMHz - state.record.targetMHz) <= LOCK_TOLERANCE_MHZ ||
    state.phase === 'LOCKED' ||
    state.phase === 'FRAGMENT_RECOVERED' ||
    state.phase === 'TRANSMISSION_COMPLETE' ||
    state.phase === 'SECRET_REVEALED';

  return {
    state,
    dispatch,
    triggerFindCarrier,
    isLocked,
  };
}
