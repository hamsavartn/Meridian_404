'use client';

import React, { useId } from 'react';
import { useStationAudio } from '@/contexts/StationAudioContext';
import { useLocale } from '@/contexts/LocaleContext';

/**
 * Compact, WCAG-accessible independent layer mixer for Station 07 Audio:
 * AMBIENCE / SCORE, RECEIVER, and VOICE controls + live voice-ducking indicator.
 */
export function StationAudioMixer({ onClose }: { onClose?: () => void }) {
  const uid = useId();
  const {
    isAudioEnabled,
    scoreEnabled,
    receiverEnabled,
    voiceEnabled,
    scoreLevel,
    receiverLevel,
    voiceLevel,
    duckingActive,
    toggleFromUserGesture,
    muteImmediately,
    setScoreEnabled,
    setReceiverEnabled,
    setVoiceEnabled,
    setScoreLevel,
    setReceiverLevel,
    setVoiceLevel,
  } = useStationAudio();
  const { dict } = useLocale();
  const a = dict.audio;

  const layers = [
    {
      key: 'score',
      label: a.mixerScoreLabel,
      enabled: scoreEnabled,
      onToggle: () => setScoreEnabled(!scoreEnabled),
      level: scoreLevel,
      onChange: setScoreLevel,
      inputId: `${uid}-score-level`,
      inputName: 'scoreMixLevel',
    },
    {
      key: 'receiver',
      label: a.mixerReceiverLabel,
      enabled: receiverEnabled,
      onToggle: () => setReceiverEnabled(!receiverEnabled),
      level: receiverLevel,
      onChange: setReceiverLevel,
      inputId: `${uid}-receiver-level`,
      inputName: 'receiverMixLevel',
    },
    {
      key: 'voice',
      label: a.mixerVoiceLabel,
      enabled: voiceEnabled,
      onToggle: () => setVoiceEnabled(!voiceEnabled),
      level: voiceLevel,
      onChange: setVoiceLevel,
      inputId: `${uid}-voice-level`,
      inputName: 'voiceMixLevel',
    },
  ];

  return (
    <div
      data-testid="audio-mixer-panel"
      data-ducking={duckingActive ? 'true' : 'false'}
      role="region"
      aria-label={a.mixerTitle}
      className="w-72 sm:w-80 max-w-[calc(100vw-2rem)] p-3.5 bg-[#0e0609] border-2 border-cabinet-ridge rounded-sm shadow-2xl space-y-3 text-xs font-mono text-bone-lettering z-50"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-cabinet-ridge/70">
        <span className="font-bold uppercase tracking-wider text-bone-lettering">
          {a.mixerTitle}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={isAudioEnabled ? muteImmediately : toggleFromUserGesture}
            aria-pressed={isAudioEnabled}
            className={`min-h-[36px] px-2.5 py-1 rounded-[2px] border font-bold text-xs ${
              isAudioEnabled
                ? 'bg-[#2a1216] border-recording-ink text-recording-ink'
                : 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
            }`}
          >
            {isAudioEnabled ? a.mixerMasterMuteBtn : a.mixerMasterEnableBtn}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={a.mixerCloseLabel}
              className="min-h-[36px] px-2 py-1 rounded-[2px] border border-cabinet-ridge bg-[#170b10] text-bone-muted hover:text-bone-lettering"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {duckingActive && (
        <div
          data-testid="audio-ducking-indicator"
          className="px-2.5 py-1.5 rounded-[2px] border border-tuning-phosphor/70 bg-[#122616] text-tuning-phosphor text-xs font-bold"
        >
          {a.mixerDuckingActive}
        </div>
      )}

      <div className="space-y-2.5">
        {layers.map((layer) => (
          <div key={layer.key} className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                data-testid={`mixer-toggle-${layer.key}`}
                onClick={layer.onToggle}
                aria-pressed={layer.enabled}
                aria-label={`${layer.label}: ${layer.enabled ? a.soundOn : a.soundOff}`}
                className={`min-h-[34px] px-2 py-0.5 rounded-[2px] border text-xs font-bold transition-colors ${
                  layer.enabled
                    ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
                    : 'bg-[#170b10] border-cabinet-ridge text-bone-muted'
                }`}
              >
                {layer.label}
              </button>
              <span className="text-xs text-bone-muted tabular-nums">
                {layer.enabled ? `${Math.round(layer.level * 100)}%` : a.mixerLayerMuted}
              </span>
            </div>
            <input
              id={layer.inputId}
              name={layer.inputName}
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={layer.level}
              onChange={(e) => layer.onChange(parseFloat(e.target.value))}
              aria-label={`${layer.label} level`}
              className="w-full accent-[#9dff7a]"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
