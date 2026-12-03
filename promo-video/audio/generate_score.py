import math
import os
import random
import struct
import wave

SAMPLE_RATE = 48000
DURATION_SEC = 60.0
TOTAL_SAMPLES = int(SAMPLE_RATE * DURATION_SEC)

BPM = 116.0
BEAT_SEC = 60.0 / BPM
STEP_SEC = BEAT_SEC / 4.0  # 16th-note grid (~0.12931s)


def clamp(x: float, lo: float = -1.0, hi: float = 1.0) -> float:
    return lo if x < lo else (hi if x > hi else x)


def midi_to_hz(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    if edge1 <= edge0:
        return 1.0 if x >= edge1 else 0.0
    t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def add_stereo(buf_l, buf_r, start_sec: float, samples_l, samples_r=None, gain: float = 1.0):
    if samples_r is None:
        samples_r = samples_l
    idx0 = int(round(start_sec * SAMPLE_RATE))
    n = len(samples_l)
    for i in range(n):
        idx = idx0 + i
        if 0 <= idx < TOTAL_SAMPLES:
            buf_l[idx] += samples_l[i] * gain
            buf_r[idx] += samples_r[i] * gain


def synth_kick(duration: float = 0.34, punch: float = 1.0):
    n = int(SAMPLE_RATE * duration)
    out = [0.0] * n
    phase = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        freq = 44.0 + 135.0 * math.exp(-t * 28.0)
        phase += 2.0 * math.pi * freq / SAMPLE_RATE
        env = math.exp(-t * 9.5) * min(1.0, t / 0.002)
        click = math.sin(2.0 * math.pi * 1650.0 * t) * math.exp(-t * 95.0) * 0.25
        body = math.tanh(1.5 * math.sin(phase)) * env
        out[i] = (body + click) * punch
    return out


def synth_snare(duration: float = 0.26, rng=None):
    if rng is None:
        rng = random.Random(7)
    n = int(SAMPLE_RATE * duration)
    out_l = [0.0] * n
    out_r = [0.0] * n
    lp = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        tone = math.sin(2.0 * math.pi * (185.0 - 45.0 * min(1.0, t * 14.0)) * t) * math.exp(-t * 22.0)
        white = rng.uniform(-1.0, 1.0)
        lp = 0.65 * lp + 0.35 * white
        hp = white - lp * 0.55
        noise_env = math.exp(-t * 14.5) * min(1.0, t / 0.0015)
        sig = tone * 0.42 + hp * noise_env * 0.62
        out_l[i] = sig * 0.96
        out_r[i] = sig * 1.04
    return out_l, out_r


def synth_hat(duration: float = 0.08, closed: bool = True, rng=None):
    if rng is None:
        rng = random.Random(13)
    n = int(SAMPLE_RATE * duration)
    out_l = [0.0] * n
    out_r = [0.0] * n
    prev = 0.0
    decay = 42.0 if closed else 13.0
    for i in range(n):
        t = i / SAMPLE_RATE
        w = rng.uniform(-1.0, 1.0)
        hp = w - prev
        prev = w * 0.85
        metallic = math.sin(2.0 * math.pi * 6350.0 * t) * 0.16 + math.sin(2.0 * math.pi * 9200.0 * t) * 0.12
        env = math.exp(-t * decay) * min(1.0, t / 0.001)
        sig = (hp * 0.55 + metallic) * env
        out_l[i] = sig * 0.88
        out_r[i] = sig * 1.12
    return out_l, out_r


def synth_impact(duration: float = 2.4, base_hz: float = 68.0, crunch: float = 0.4):
    n = int(SAMPLE_RATE * duration)
    out_l = [0.0] * n
    out_r = [0.0] * n
    rng = random.Random(99)
    phase_l = 0.0
    phase_r = 0.0
    lp = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        f = base_hz * (0.48 + 1.45 * math.exp(-t * 5.2))
        phase_l += 2.0 * math.pi * f / SAMPLE_RATE
        phase_r += 2.0 * math.pi * (f * 1.006) / SAMPLE_RATE
        sub_l = math.tanh(1.8 * math.sin(phase_l)) * math.exp(-t * 2.1)
        sub_r = math.tanh(1.8 * math.sin(phase_r)) * math.exp(-t * 2.1)
        w = rng.uniform(-1.0, 1.0)
        lp = 0.92 * lp + 0.08 * w
        boom = lp * math.exp(-t * 2.8) * crunch
        attack = min(1.0, t / 0.004)
        out_l[i] = (sub_l * 0.85 + boom) * attack
        out_r[i] = (sub_r * 0.85 + boom) * attack
    return out_l, out_r


def synth_whoosh(duration: float = 1.25, f_start: float = 160.0, f_end: float = 2100.0, rev: bool = False):
    n = int(SAMPLE_RATE * duration)
    out_l = [0.0] * n
    out_r = [0.0] * n
    rng = random.Random(2026)
    y1_l = y2_l = 0.0
    y1_r = y2_r = 0.0
    for i in range(n):
        u = i / max(1, n - 1)
        env = math.sin(math.pi * u) ** (1.3 if not rev else 0.9)
        if rev:
            env *= u ** 1.2
        fc = f_start * ((f_end / f_start) ** u)
        alpha = min(0.85, (2.0 * math.pi * fc / SAMPLE_RATE))
        n_l = rng.uniform(-1.0, 1.0)
        n_r = rng.uniform(-1.0, 1.0)
        y1_l += alpha * (n_l - y1_l)
        y2_l += alpha * (y1_l - y2_l)
        y1_r += alpha * (n_r - y1_r)
        y2_r += alpha * (y1_r - y2_r)
        tonal = math.sin(2.0 * math.pi * (fc * 0.35) * (i / SAMPLE_RATE)) * 0.14
        out_l[i] = (y2_l * 1.45 + tonal) * env
        out_r[i] = (y2_r * 1.45 + tonal) * env
    return out_l, out_r


def synth_metallic_ping(duration: float = 1.5, base_hz: float = 587.33):
    n = int(SAMPLE_RATE * duration)
    out_l = [0.0] * n
    out_r = [0.0] * n
    ratios = [1.0, 1.498, 2.0, 2.996, 4.02]
    amps = [0.42, 0.28, 0.18, 0.1, 0.06]
    for i in range(n):
        t = i / SAMPLE_RATE
        attack = min(1.0, t / 0.003)
        sl = 0.0
        sr = 0.0
        for idx, (r, a) in enumerate(zip(ratios, amps)):
            env = math.exp(-t * (2.2 + idx * 1.5))
            sl += math.sin(2.0 * math.pi * base_hz * r * t) * a * env
            sr += math.sin(2.0 * math.pi * (base_hz * r * 1.003) * t) * a * env
        out_l[i] = sl * attack
        out_r[i] = sr * attack
    return out_l, out_r


def synth_arp_note(duration: float, freq: float, cutoff_norm: float = 0.25):
    n = int(SAMPLE_RATE * duration)
    out_l = [0.0] * n
    out_r = [0.0] * n
    lp_l = lp_r = 0.0
    p1 = p2 = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        p1 = (p1 + freq / SAMPLE_RATE) % 1.0
        p2 = (p2 + (freq * 1.005) / SAMPLE_RATE) % 1.0
        saw1 = 2.0 * p1 - 1.0
        saw2 = 2.0 * p2 - 1.0
        env = math.exp(-t * 9.0) * min(1.0, t / 0.004)
        alpha = min(0.9, cutoff_norm * (0.35 + 0.65 * math.exp(-t * 8.0)))
        lp_l += alpha * (saw1 - lp_l)
        lp_r += alpha * (saw2 - lp_r)
        out_l[i] = lp_l * env
        out_r[i] = lp_r * env
    return out_l, out_r


def main():
    os.makedirs("promo-video/.work", exist_ok=True)
    buf_l = [0.0] * TOTAL_SAMPLES
    buf_r = [0.0] * TOTAL_SAMPLES
    rng = random.Random(42)

    # Chord progression in D minor:
    # Bar 0: Dm (D2=38), Bar 1: Bb (Bb1=34), Bar 2: Gm (G1=31), Bar 3: A (A1=33)
    chords = [
        (38, [50, 57, 62, 65, 69]),  # Dm
        (34, [46, 53, 58, 62, 65]),  # Bb
        (31, [43, 50, 55, 58, 62]),  # Gm
        (33, [45, 52, 57, 61, 64]),  # A
    ]

    # 1) Continuous cinematic atmospheric pad & sub-bass pulse
    pad_phases = [[0.0, 0.0] for _ in range(5)]
    bass_phase = 0.0
    lp_pad_l = lp_pad_r = 0.0
    lp_bass = 0.0

    bar_len = BEAT_SEC * 4.0
    for i in range(TOTAL_SAMPLES):
        t = i / SAMPLE_RATE
        bar_idx = int(t / bar_len) % len(chords)
        root_midi, chord_notes = chords[bar_idx]
        root_hz = midi_to_hz(root_midi)

        # Master musical arc gain across 6 acts
        fade_in = smoothstep(0.0, 1.4, t)
        fade_out = 1.0 - smoothstep(57.2, 59.8, t)
        energy = (
            0.35 * smoothstep(0.0, 4.0, t)
            + 0.25 * smoothstep(7.0, 9.0, t)
            + 0.35 * smoothstep(15.5, 17.5, t)
            - 0.15 * smoothstep(39.0, 41.0, t)
            + 0.25 * smoothstep(49.5, 52.0, t)
        )
        energy = clamp(energy, 0.25, 1.05)

        # Warm dark saw-pad chord
        pl = pr = 0.0
        for idx, m in enumerate(chord_notes):
            hz = midi_to_hz(m)
            pad_phases[idx][0] = (pad_phases[idx][0] + (hz * 0.997) / SAMPLE_RATE) % 1.0
            pad_phases[idx][1] = (pad_phases[idx][1] + (hz * 1.003) / SAMPLE_RATE) % 1.0
            pl += (2.0 * pad_phases[idx][0] - 1.0) * 0.14
            pr += (2.0 * pad_phases[idx][1] - 1.0) * 0.14

        pad_cutoff = 0.03 + 0.09 * energy + 0.025 * math.sin(2.0 * math.pi * 0.16 * t)
        lp_pad_l += pad_cutoff * (pl - lp_pad_l)
        lp_pad_r += pad_cutoff * (pr - lp_pad_r)

        # Driving 16th-note pulse bass active primarily 7s..58s
        step_pos = (t % STEP_SEC) / STEP_SEC
        bass_env = math.exp(-step_pos * 3.8)
        bass_active = smoothstep(6.8, 7.6, t) * (1.0 - smoothstep(56.5, 58.8, t))
        # Sidechain dip on quarter-note beats when kick plays (16..56s)
        beat_pos = (t % BEAT_SEC) / BEAT_SEC
        kick_active = smoothstep(15.8, 16.3, t) * (1.0 - smoothstep(55.5, 57.5, t))
        sidechain = 1.0 - 0.55 * kick_active * math.exp(-beat_pos * 10.0)

        bass_phase = (bass_phase + root_hz / SAMPLE_RATE) % 1.0
        raw_bass = (2.0 * bass_phase - 1.0) * 0.65 + math.sin(2.0 * math.pi * bass_phase) * 0.55
        bass_alpha = 0.04 + 0.14 * energy
        lp_bass += bass_alpha * (raw_bass - lp_bass)
        bass_sig = math.tanh(lp_bass * 1.35) * bass_env * bass_active * sidechain * 0.34

        # Subtle sub-drone during intro (0..7s)
        intro_sub = math.sin(2.0 * math.pi * midi_to_hz(38) * t) * (1.0 - smoothstep(6.5, 8.2, t)) * 0.18

        buf_l[i] += (lp_pad_l * 0.55 * energy + bass_sig + intro_sub) * fade_in * fade_out
        buf_r[i] += (lp_pad_r * 0.55 * energy + bass_sig + intro_sub) * fade_in * fade_out

    # 2) Driving percussion + arpeggio sequencer synced to beat grid
    kick_wave = synth_kick(0.32, 0.95)
    snare_l, snare_r = synth_snare(0.24, rng)
    hat_c_l, hat_c_r = synth_hat(0.06, True, rng)
    hat_o_l, hat_o_r = synth_hat(0.16, False, rng)

    total_beats = int(DURATION_SEC / BEAT_SEC)
    arp_pattern = [0, 2, 4, 2, 3, 4, 2, 1]

    for b in range(total_beats):
        bt = b * BEAT_SEC
        bar_idx = (b // 4) % len(chords)
        beat_in_bar = b % 4
        _, chord_notes = chords[bar_idx]

        # Kicks: sparse 7..16s, four-on-the-floor 16..39s & 50..56s, half-time classy pulse 40..49.5s
        if 7.0 <= bt < 15.5 and beat_in_bar in (0, 2):
            add_stereo(buf_l, buf_r, bt, kick_wave, kick_wave, 0.48)
        elif (16.0 <= bt < 39.2) or (50.0 <= bt < 56.2):
            add_stereo(buf_l, buf_r, bt, kick_wave, kick_wave, 0.62)
        elif 40.0 <= bt < 49.5 and beat_in_bar in (0, 2):
            add_stereo(buf_l, buf_r, bt, kick_wave, kick_wave, 0.42)

        # Snares on beats 1 & 3 (2 & 4 in music)
        if ((16.0 <= bt < 39.2) or (50.0 <= bt < 56.2)) and beat_in_bar in (1, 3):
            add_stereo(buf_l, buf_r, bt, snare_l, snare_r, 0.40)

        # Crisp 16th-note hi-hats and cyber arpeggiator
        for s in range(4):
            st = bt + s * STEP_SEC
            if st >= 57.5:
                continue
            if 16.0 <= st < 56.5:
                if s == 2:
                    add_stereo(buf_l, buf_r, st, hat_o_l, hat_o_r, 0.18)
                elif s in (1, 3):
                    add_stereo(buf_l, buf_r, st, hat_c_l, hat_c_r, 0.14)

            if 7.2 <= st < 57.0:
                note_midi = chord_notes[arp_pattern[(b * 4 + s) % len(arp_pattern)]] + (12 if st >= 16.0 and st < 39.5 else 0)
                arp_l, arp_r = synth_arp_note(STEP_SEC * 1.4, midi_to_hz(note_midi), 0.24 if st < 16.0 else 0.34)
                arp_gain = 0.13 if st < 16.0 else (0.16 if st < 40.0 else 0.12)
                add_stereo(buf_l, buf_r, st, arp_l, arp_r, arp_gain)

    # 3) Exact Frame-Synced Cinematic Sound Effects
    sfx_events = [
        (0.05, synth_impact(2.5, 62.0, 0.38), 0.68),           # Void opening sub-boom
        (1.45, synth_whoosh(1.65, 140.0, 2200.0, False), 0.42),# Crimson laser scan sweep
        (3.25, synth_impact(2.1, 74.0, 0.46), 0.72),           # Metallic KAIF slam
        (3.26, synth_metallic_ping(1.8, 587.33), 0.44),        # Chrome shimmer chime
        (6.15, synth_whoosh(0.85, 220.0, 2400.0, True), 0.40), # Transition riser
        (7.00, synth_impact(1.9, 66.0, 0.32), 0.62),           # Act 2 Portrait reveal drop
        (11.50, synth_metallic_ping(0.9, 880.0), 0.24),        # Profile telemetry ping
        (15.05, synth_whoosh(0.95, 180.0, 2800.0, True), 0.48),# Riser into Apex Velocity
        (16.00, synth_impact(2.2, 58.0, 0.50), 0.78),          # Act 3 Apex Velocity slam
        (19.90, synth_whoosh(0.45, 520.0, 2600.0, False), 0.36),# Map -> Racing cut swipe
        (29.30, synth_whoosh(0.70, 240.0, 2200.0, True), 0.38),# Transition into Act 4
        (30.00, synth_impact(1.6, 68.0, 0.35), 0.58),          # Act 4 Smart Math Solver lock-in
        (35.15, synth_metallic_ping(0.85, 784.0), 0.30),       # Switch to Previous Portfolio & Archive
        (39.25, synth_whoosh(0.75, 260.0, 2100.0, False), 0.36),# Sweep into Certificates
        (40.00, synth_metallic_ping(1.6, 659.25), 0.40),       # Certificate 1 SIH chime
        (42.50, synth_metallic_ping(1.2, 740.00), 0.28),       # Certificate 2 CodeSprint chime
        (45.00, synth_metallic_ping(1.2, 880.00), 0.28),       # Certificate 3 BSEB chime
        (47.50, synth_metallic_ping(1.2, 987.77), 0.28),       # Certificate 4 Provisional chime
        (49.10, synth_whoosh(0.92, 160.0, 3100.0, True), 0.52),# Grand finale riser
        (50.00, synth_impact(3.2, 55.0, 0.48), 0.82),          # Act 6 Grand finale drop
        (51.40, synth_metallic_ping(2.1, 587.33), 0.38),       # Tagline crystalline resonance
    ]

    for start_t, (sl, sr), g in sfx_events:
        add_stereo(buf_l, buf_r, start_t, sl, sr, g)

    # 4) Soft master limiter + normalize to -1.0 dBFS + clean tail fade
    peak = 0.0
    for i in range(TOTAL_SAMPLES):
        val = max(abs(buf_l[i]), abs(buf_r[i]))
        if val > peak:
            peak = val

    target_peak = 0.89
    scale = target_peak / peak if peak > 1e-6 else 1.0

    out_path = "promo-video/.work/score.wav"
    with wave.open(out_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray(TOTAL_SAMPLES * 4)
        for i in range(TOTAL_SAMPLES):
            t = i / SAMPLE_RATE
            end_fade = 1.0 - smoothstep(58.4, 59.95, t)
            l_samp = math.tanh(buf_l[i] * scale * 1.12) * 0.92 * end_fade
            r_samp = math.tanh(buf_r[i] * scale * 1.12) * 0.92 * end_fade
            il = int(clamp(l_samp) * 32767.0)
            ir = int(clamp(r_samp) * 32767.0)
            struct.pack_into("<hh", frames, i * 4, il, ir)
        wf.writeframes(frames)

    print(f"Generated {out_path} ({DURATION_SEC}s, 48kHz stereo)")


if __name__ == "__main__":
    main()
