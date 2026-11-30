"""Original Dark-Ambient Haunted Score Composer for MERIDIAN Listening Station 07.

Produces a seamless 48-second circularly crossfaded stereo dark-ambient WAV
stem (D2 tonal centre, shifting unresolved Dsus2/Dm9 overtones, tape texture,
and the recurring 4-note Station 07 remembered signal motif D4-A4-F4-E4).
Licensed CC0 / Project-Original for MERIDIAN Listening Station 07.
"""

import math
import os
import random
import struct
import wave

SAMPLE_RATE = 24000
LOOP_SECONDS = 48.0
XFADE_SECONDS = 4.0
TOTAL_SECONDS = LOOP_SECONDS + XFADE_SECONDS
N_TOTAL = int(SAMPLE_RATE * TOTAL_SECONDS)
N_LOOP = int(SAMPLE_RATE * LOOP_SECONDS)
N_XFADE = int(SAMPLE_RATE * XFADE_SECONDS)


def clamp(v: float, lo: float = -0.95, hi: float = 0.95) -> float:
    return lo if v < lo else hi if v > hi else v


def main() -> None:
    out_dir = os.path.join(os.path.dirname(__file__), "..", "public", "audio")
    os.makedirs(out_dir, exist_ok=True)
    wav_path = os.path.join(out_dir, "meridian-nocturne-score.raw.wav")

    rng = random.Random(4041994)
    left = [0.0] * N_TOTAL
    right = [0.0] * N_TOTAL

    # Recurring 4-note Station 07 remembered motif: D4 -> A4 -> F4 -> E4
    motif_events = [
        (11.5, 293.66, 2.8, 0.14, -0.18),
        (13.2, 440.00, 3.0, 0.12, 0.15),
        (15.0, 349.23, 3.2, 0.13, -0.10),
        (16.9, 329.63, 4.4, 0.11, 0.22),
        # Haunted delayed memory echo higher octave-5 whisper at t=31s
        (31.5, 293.66, 3.0, 0.10, 0.20),
        (33.3, 440.00, 3.1, 0.09, -0.18),
        (35.1, 349.23, 3.4, 0.10, 0.12),
        (37.0, 329.63, 4.6, 0.085, -0.22),
    ]

    brown_l = 0.0
    brown_r = 0.0

    two_pi = 2.0 * math.pi
    for i in range(N_TOTAL):
        t = i / SAMPLE_RATE

        # Very restrained low-frequency warmth (D2 73.42 Hz + soft fifth A2 110 Hz)
        swell_a = 0.55 + 0.45 * math.sin(two_pi * t / 24.0 - math.pi / 2)
        swell_b = 0.45 + 0.45 * math.sin(two_pi * t / 16.0 + 0.9)
        drift_e3 = 0.5 + 0.5 * math.sin(two_pi * t / 48.0 - 0.6)

        sub_d2 = math.sin(two_pi * 73.416 * t) * 0.17 + math.sin(two_pi * 146.832 * t) * 0.035
        fifth_a2 = math.sin(two_pi * 110.0 * t + 0.4 * math.sin(two_pi * 0.035 * t)) * 0.11 * swell_a
        # Shifting unresolved second/ninth intervals (E3 <-> F3 quiet shimmer)
        unres_e = math.sin(two_pi * 164.81 * t + 0.25) * 0.065 * swell_b
        unres_f = math.sin(two_pi * 174.61 * t - 0.3) * 0.042 * drift_e3
        air_a3 = math.sin(two_pi * 220.0 * t + 0.8) * 0.038 * (1.0 - 0.5 * swell_a)

        # Gentle stereo analog tape noise (brown-smoothed)
        brown_l = brown_l * 0.965 + (rng.random() * 2.0 - 1.0) * 0.012
        brown_r = brown_r * 0.965 + (rng.random() * 2.0 - 1.0) * 0.012

        s_l = sub_d2 + fifth_a2 * 0.92 + unres_e * 1.08 + unres_f * 0.78 + air_a3 * 1.12 + brown_l
        s_r = sub_d2 + fifth_a2 * 1.08 + unres_e * 0.80 + unres_f * 1.15 + air_a3 * 0.88 + brown_r

        left[i] = s_l
        right[i] = s_r

    # Add smooth damped 4-note signal motif bells into buffer
    for start_s, freq, dur_s, amp, pan in motif_events:
        i0 = int(start_s * SAMPLE_RATE)
        n_evt = int(dur_s * SAMPLE_RATE)
        gain_l = amp * math.sqrt(0.5 * (1.0 - pan))
        gain_r = amp * math.sqrt(0.5 * (1.0 + pan))
        for k in range(n_evt):
            idx = i0 + k
            if idx >= N_TOTAL:
                break
            kt = k / SAMPLE_RATE
            atk = min(1.0, kt / 0.16)
            dec = math.exp(-kt * 1.35)
            tone = (
                math.sin(two_pi * freq * kt) * 0.82
                + math.sin(two_pi * (freq * 2.0) * kt) * 0.15 * math.exp(-kt * 2.4)
            )
            env = tone * atk * dec
            left[idx] += env * gain_l
            right[idx] += env * gain_r

    # Circular constant-power overlap-add for mathematically zero-click loop wrap
    loop_l = left[:N_LOOP]
    loop_r = right[:N_LOOP]
    for k in range(N_XFADE):
        alpha = 0.5 * (1.0 - math.cos(math.pi * k / N_XFADE))
        fade_in = math.sqrt(alpha)
        fade_out = math.sqrt(1.0 - alpha)
        loop_l[k] = loop_l[k] * fade_in + left[N_LOOP + k] * fade_out
        loop_r[k] = loop_r[k] * fade_in + right[N_LOOP + k] * fade_out

    with wave.open(wav_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for k in range(N_LOOP):
            il = int(clamp(loop_l[k]) * 32767.0)
            ir = int(clamp(loop_r[k]) * 32767.0)
            frames.extend(struct.pack("<hh", il, ir))
        wf.writeframes(frames)
    print(f"WROTE_RAW_SCORE={wav_path}")


if __name__ == "__main__":
    main()
