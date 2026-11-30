'use client';

import React from 'react';
import { useStationAudio } from '@/contexts/StationAudioContext';
import { useLocale } from '@/contexts/LocaleContext';

export function SoundToggleButton({
  className = '',
  showHelper = false,
}: {
  className?: string;
  showHelper?: boolean;
}) {
  const { isAudioEnabled, audioSupported, toggleFromUserGesture } = useStationAudio();
  const { dict } = useLocale();
  const a = dict.audio;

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
    <div className="inline-flex items-center gap-2">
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
      {showHelper && !isAudioEnabled && (
        <span className="hidden xl:inline text-xs text-bone-muted whitespace-nowrap">
          {a.soundHelper}
        </span>
      )}
    </div>
  );
}
