'use client';

import React, { useState } from 'react';
import { useStationAudio } from '@/contexts/StationAudioContext';
import { useLocale } from '@/contexts/LocaleContext';
import { StationAudioMixer } from '@/components/nav/StationAudioMixer';

export function SoundToggleButton({
  className = '',
  showHelper = false,
  showMixerButton = true,
}: {
  className?: string;
  showHelper?: boolean;
  showMixerButton?: boolean;
}) {
  const { isAudioEnabled, audioSupported, toggleFromUserGesture } = useStationAudio();
  const { dict } = useLocale();
  const a = dict.audio;
  const [mixerOpen, setMixerOpen] = useState(false);

  if (!audioSupported) {
    return (
      <span
        className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-[2px] border border-cabinet-ridge bg-[#0e0609] text-bone-muted ${className}`}
      >
        {a.soundUnavailable}
      </span>
    );
  }

  const labelText = isAudioEnabled ? a.soundOn : a.soundOff;
  const actionHint = isAudioEnabled ? a.ariaMute : a.ariaEnable;

  return (
    <div className="relative inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={toggleFromUserGesture}
        aria-pressed={isAudioEnabled}
        aria-label={`${labelText} — ${actionHint}`}
        title={`${labelText} · ${a.soundHelper}`}
        className={`min-h-[44px] inline-flex items-center gap-2 px-3 py-1.5 rounded-[2px] border text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
          isAudioEnabled
            ? 'bg-[#122616] border-tuning-phosphor text-tuning-phosphor'
            : 'bg-[#170b10] border-cabinet-ridge text-bone-muted hover:text-bone-lettering hover:border-bone-lettering'
        } ${className}`}
      >
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${
            isAudioEnabled ? 'bg-tuning-phosphor' : 'bg-[#6e5259]'
          }`}
          aria-hidden="true"
        />
        <span>{labelText}</span>
      </button>

      {showMixerButton && (
        <button
          type="button"
          data-testid="audio-mixer-toggle"
          onClick={() => setMixerOpen((v) => !v)}
          aria-expanded={mixerOpen}
          aria-label={`${a.mixerBtn} — ${a.mixerOpenLabel}`}
          title={a.mixerTitle}
          className={`min-h-[44px] px-2.5 py-1.5 rounded-[2px] border text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-tuning-phosphor ${
            mixerOpen
              ? 'bg-bone-lettering text-cabinet-blackout border-bone-lettering'
              : 'bg-[#170b10] border-cabinet-ridge text-bone-muted hover:text-bone-lettering'
          }`}
        >
          {a.mixerBtn}
        </button>
      )}

      {showHelper && !isAudioEnabled && (
        <span className="hidden xl:inline text-xs text-bone-muted whitespace-nowrap">
          {a.soundHelper}
        </span>
      )}

      {mixerOpen && (
        <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 z-50">
          <StationAudioMixer onClose={() => setMixerOpen(false)} />
        </div>
      )}
    </div>
  );
}
