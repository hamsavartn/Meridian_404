"""Original Dark-Ambient Score & Procedural Shortwave Intercept Composer for MERIDIAN.

Generates 100% original CC0 / MIT redistributable WAV stems (24 kHz):
1. meridian-nocturne-score.raw.wav -> 48s seamless circularly crossfaded stereo ambient score.
2. transmission-watch-01..03.raw.wav -> procedural SSB formant-cadence carrier + Morse telemetry.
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

MORSE_MAP = {
    "M": "--",
    "R": ".-.",
    "O": "---",
    "L": ".-..",
    "H": "....",
    "E": ".",
    "0": "-----",
    "1": ".----",
    "2": "..---",
    "7": "--...",
    " ": " ",
}


def clamp(v: float, lo: float = -0.95, hi: float = 0.95) -> float:
    return lo if v < lo else hi if v > hi else v


def write_score_wav(out_dir: str) -> str:
    wav_path = os.path.join(out_dir, "meridian-nocturne-score.raw.wav")
    rng = random.Random(4041994)
    left = [0.0] * N_TOTAL
    right = [0.0] * N_TOTAL

    motif_events = [
        (11.5, 293.66, 2.8, 0.14, -0.18),
        (13.2, 440.00, 3.0, 0.12, 0.15),
        (15.0, 349.23, 3.2, 0.13, -0.10),
        (16.9, 329.63, 4.4, 0.11, 0.22),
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
        swell_a = 0.55 + 0.45 * math.sin(two_pi * t / 24.0 - math.pi / 2)
        swell_b = 0.45 + 0.45 * math.sin(two_pi * t / 16.0 + 0.9)
        drift_e3 = 0.5 + 0.5 * math.sin(two_pi * t / 48.0 - 0.6)

        sub_d2 = math.sin(two_pi * 73.416 * t) * 0.17 + math.sin(two_pi * 146.832 * t) * 0.035
        fifth_a2 = math.sin(two_pi * 110.0 * t + 0.4 * math.sin(two_pi * 0.035 * t)) * 0.11 * swell_a
        unres_e = math.sin(two_pi * 164.81 * t + 0.25) * 0.065 * swell_b
        unres_f = math.sin(two_pi * 174.61 * t - 0.3) * 0.042 * drift_e3
        air_a3 = math.sin(two_pi * 220.0 * t + 0.8) * 0.038 * (1.0 - 0.5 * swell_a)

        brown_l = brown_l * 0.965 + (rng.random() * 2.0 - 1.0) * 0.012
        brown_r = brown_r * 0.965 + (rng.random() * 2.0 - 1.0) * 0.012

        left[i] = sub_d2 + fifth_a2 * 0.92 + unres_e * 1.08 + unres_f * 0.78 + air_a3 * 1.12 + brown_l
        right[i] = sub_d2 + fifth_a2 * 1.08 + unres_e * 0.80 + unres_f * 1.15 + air_a3 * 0.88 + brown_r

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
    return wav_path


def write_intercept_wav(
    out_path: str,
    seed: int,
    dur_s: float,
    cadences: list[tuple[float, float, float, float]],
    morse_text: str,
    morse_start_s: float,
    morse_freq_hz: float,
    chime_freqs: list[float],
) -> str:
    rng = random.Random(seed)
    n_samples = int(SAMPLE_RATE * dur_s)
    buf = [0.0] * n_samples
    two_pi = 2.0 * math.pi

    # Gentle quiescent shortwave noise bed + subtle relay latch click
    lp = 0.0
    for i in range(n_samples):
        t = i / SAMPLE_RATE
        lp = lp * 0.90 + (rng.random() * 2.0 - 1.0) * 0.055
        fade = min(1.0, t / 0.12) * min(1.0, max(0.0, (dur_s - t) / 0.35))
        buf[i] = lp * fade * 0.45

    # Relay latch transient at t = 0.08s
    for i in range(int(0.08 * SAMPLE_RATE), min(n_samples, int(0.13 * SAMPLE_RATE))):
        kt = i / SAMPLE_RATE - 0.08
        buf[i] += math.sin(two_pi * 640.0 * kt) * math.exp(-kt * 85.0) * 0.14

    # Procedural SSB formant-cadence phrase swells (restrained distant voice envelope)
    for start_s, len_s, pitch_hz, formant_hz in cadences:
        i0 = int(start_s * SAMPLE_RATE)
        i1 = min(n_samples, int((start_s + len_s) * SAMPLE_RATE))
        for i in range(i0, i1):
            kt = (i - i0) / SAMPLE_RATE
            env = math.sin(math.pi * (kt / len_s)) ** 1.2
            vibrato = math.sin(two_pi * 4.2 * kt) * 2.5
            carrier = (
                math.sin(two_pi * (pitch_hz + vibrato) * kt) * 0.42
                + math.sin(two_pi * formant_hz * kt) * 0.24
                + math.sin(two_pi * (formant_hz * 1.48) * kt) * 0.12
            )
            buf[i] += carrier * env * 0.20

    # Station bell/motif reminder notes
    for idx, f_hz in enumerate(chime_freqs):
        t0 = 0.35 + idx * 0.48
        i0 = int(t0 * SAMPLE_RATE)
        i1 = min(n_samples, int((t0 + 2.2) * SAMPLE_RATE))
        for i in range(i0, i1):
            kt = (i - i0) / SAMPLE_RATE
            env = min(1.0, kt / 0.04) * math.exp(-kt * 2.1)
            buf[i] += math.sin(two_pi * f_hz * kt) * env * 0.14

    # Authentic Morse code station telemetry burst
    dit = 0.078
    cursor = morse_start_s
    for ch in morse_text:
        code = MORSE_MAP.get(ch.upper(), "")
        if ch == " ":
            cursor += dit * 4.0
            continue
        for sym in code:
            sym_dur = dit * (3.0 if sym == "-" else 1.0)
            i0 = int(cursor * SAMPLE_RATE)
            i1 = min(n_samples, int((cursor + sym_dur) * SAMPLE_RATE))
            for i in range(i0, i1):
                kt = (i - i0) / SAMPLE_RATE
                edge = min(1.0, kt / 0.008) * min(1.0, max(0.0, (sym_dur - kt) / 0.010))
                buf[i] += math.sin(two_pi * morse_freq_hz * (i / SAMPLE_RATE)) * edge * 0.22
            cursor += sym_dur + dit
        cursor += dit * 2.2

    with wave.open(out_path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for sample in buf:
            frames.extend(struct.pack("<h", int(clamp(sample) * 32767.0)))
        wf.writeframes(frames)
    return out_path


def main() -> None:
    out_dir = os.path.join(os.path.dirname(__file__), "..", "public", "audio")
    os.makedirs(out_dir, exist_ok=True)
    score_wav = write_score_wav(out_dir)

    w1 = write_intercept_wav(
        os.path.join(out_dir, "transmission-watch-01.raw.wav"),
        seed=197901,
        dur_s=7.6,
        cadences=[
            (0.45, 0.85, 138.0, 520.0),
            (1.45, 0.95, 146.0, 610.0),
            (2.60, 1.15, 132.0, 480.0),
        ],
        morse_text="MRO 0217",
        morse_start_s=3.95,
        morse_freq_hz=587.33,
        chime_freqs=[293.66, 329.63],
    )
    w2 = write_intercept_wav(
        os.path.join(out_dir, "transmission-watch-02.raw.wav"),
        seed=198902,
        dur_s=6.8,
        cadences=[
            (0.40, 1.05, 165.0, 680.0),
            (1.75, 1.25, 155.0, 590.0),
        ],
        morse_text="L 07",
        morse_start_s=3.30,
        morse_freq_hz=523.25,
        chime_freqs=[349.23, 329.63],
    )
    w3 = write_intercept_wav(
        os.path.join(out_dir, "transmission-watch-03.raw.wav"),
        seed=199403,
        dur_s=7.2,
        cadences=[
            (1.85, 1.10, 146.8, 540.0),
            (3.15, 1.05, 138.6, 490.0),
        ],
        morse_text="HOME",
        morse_start_s=4.35,
        morse_freq_hz=587.33,
        chime_freqs=[293.66, 440.00, 349.23, 329.63],
    )
    print(f"WROTE_ALL_RAW={score_wav}|{w1}|{w2}|{w3}")


if __name__ == "__main__":
    main()
