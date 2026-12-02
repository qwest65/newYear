#!/usr/bin/env python3
"""Наигрыши для карточек остановок: karta/assets/music/<народ>.mp3.

Записей нужных инструментов со свободной лицензией не нашлось, поэтому наигрыши сыграны на компьютере:
звук балалайки, гармони, шыбыра (волынки), курая, гуслей и креза синтезируется здесь же, мелодии — простые
наигрыши в народном духе (у татар, башкир, чувашей, марийцев и удмуртов — пятиступенный лад, пентатоника).
Это не архивные записи: музыкальный руководитель может заменить любой файл на настоящую запись с тем же именем.

    python3 tools/make_music.py          # нужны numpy и ffmpeg
"""
import pathlib
import subprocess
import tempfile
import wave

import numpy as np

SR = 44100
OUT = pathlib.Path(__file__).resolve().parents[1] / "karta" / "assets" / "music"
rng = np.random.default_rng(1)
NOTES = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}


def hz(name):
    n, octv = name[:-1], int(name[-1])
    return 440.0 * 2 ** ((NOTES[n] + 12 * (octv + 1) - 69) / 12)


def tune(text):
    """«E5:1 C#5:2 | …» → [(частота или 0 для паузы, длительность в восьмых)]."""
    out = []
    for tok in text.replace("|", " ").split():
        n, d = tok.split(":")
        out.append((0.0 if n == "R" else hz(n), float(d)))
    return out


def env(n, a=0.01, r=0.05):
    e = np.ones(n)
    na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na: e[:na] = np.linspace(0, 1, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e


# ---------- инструменты ----------
def pluck(f, dur, bright=0.5, decay=0.996, body=None):
    """Щипок струны (Карплус — Стронг), считается целыми периодами — быстро."""
    n, p = int(dur * SR), max(2, int(SR / f))
    buf = rng.uniform(-1, 1, p)
    if bright < 1:  # мягче щипок — сглаживаем начальный шум
        for _ in range(int((1 - bright) * 6)):
            buf = 0.5 * (buf + np.roll(buf, 1))
    out, k = np.empty(n), 0
    while k < n:
        m = min(p, n - k)
        out[k:k + m] = buf[:m]
        buf = decay * 0.5 * (buf + np.roll(buf, -1))
        k += m
    out -= out.mean()
    return out * env(n, 0.002, 0.03)


def reed(f, dur, harm=12, detune=0.0, vib=0.0):
    """Язычковый звук (гармонь, шыбыр): богатый гармониками, два голоса с расстройкой."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    ph = 2 * np.pi * f * t + (vib * np.sin(2 * np.pi * 5.5 * t) if vib else 0)
    s = sum(np.sin(k * ph) / k ** 1.1 for k in range(1, harm + 1))
    if detune:
        ph2 = ph * (1 + detune)
        s = 0.6 * s + 0.4 * sum(np.sin(k * ph2) / k ** 1.1 for k in range(1, harm + 1))
    return s / 2.5


def flute(f, dur, breath=0.25):
    """Курай: чистый тон с придыханием, вибрато и мягкой атакой."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5 * t) * np.clip(t / 0.4, 0, 1)
    ph = 2 * np.pi * f * np.cumsum(vib) / SR
    s = np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)
    noise = rng.normal(0, 1, n)
    noise = np.convolve(noise, np.ones(12) / 12, mode="same")
    return (s + breath * noise * (0.6 + 0.4 * np.sin(ph))) * env(n, 0.08, 0.12)


def drum(dur=0.25, f=90):
    n = int(dur * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t * (1 - 0.4 * t)) * np.exp(-t * 18) + 0.3 * rng.normal(0, 1, n) * np.exp(-t * 60))


# ---------- сборка ----------
class Track:
    def __init__(self, seconds):
        self.buf = np.zeros(int(seconds * SR) + SR)

    def add(self, sig, at, gain=1.0):
        i = int(at * SR)
        sig = sig[: max(0, len(self.buf) - i)]
        self.buf[i:i + len(sig)] += gain * sig

    def save(self, name, fade=1.5):
        x = self.buf
        nz = np.nonzero(np.abs(x) > 1e-4)[0]
        x = x[: nz[-1] + int(0.6 * SR)] if len(nz) else x
        f = int(fade * SR)
        x[-f:] *= np.linspace(1, 0, f)
        # лёгкий «зал»: несколько отражений
        rev = np.zeros_like(x)
        for d, g in ((0.031, .25), (0.053, .2), (0.079, .14), (0.113, .1)):
            k = int(d * SR); rev[k:] += g * x[:-k]
        x = x + rev
        x = x / np.sqrt(np.mean(x ** 2)) * 0.14        # одинаковая громкость у всех наигрышей
        x = np.tanh(x * 1.1) / 1.1 * 0.95              # мягкий ограничитель пиков
        OUT.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
            with wave.open(tmp.name, "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
                w.writeframes((x * 32767).astype("<i2").tobytes())
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp.name, "-codec:a", "libmp3lame", "-b:a", "128k",
                            "-metadata", "title=Наигрыш в народном духе (сыграно на компьютере)", str(OUT / f"{name}.mp3")], check=True)
        print(f"{name}.mp3: {len(x) / SR:.0f} с")


def play(track, melody, start, eighth, voice, gain=1.0):
    t = start
    for f, d in melody:
        if f:
            track.add(voice(f, d * eighth), t, gain)
        t += d * eighth
    return t


def chords(track, names, start, eighth, voice, pattern, gain=0.5):
    """names — аккорд на такт (2/4 = 4 восьмых); pattern — на каких восьмых и какие ноты (bass/chord)."""
    t = start
    for c in names:
        for k, what in pattern:
            notes = c[0] if what == "bass" else c[1]
            for j, n in enumerate(notes):
                track.add(voice(hz(n), eighth * (2 if what == "bass" else 1.2)), t + k * eighth + j * 0.012, gain)
        t += 4 * eighth
    return t


# ---------- шесть наигрышей ----------
def russian():
    e = 60 / 132 / 2
    A = tune("E5:1 E5:1 C#5:1 A4:1 | B4:1 C#5:1 D5:2 | C#5:1 B4:1 A4:1 C#5:1 | B4:2 E4:2 | E5:1 E5:1 C#5:1 A4:1 | B4:1 C#5:1 D5:1 F#5:1 | E5:1 D5:1 C#5:1 B4:1 | A4:4")
    B = tune("A5:1 G#5:1 F#5:1 E5:1 | D5:1 F#5:1 E5:2 | C#5:1 D5:1 E5:1 C#5:1 | B4:2 E5:2 | A5:1 G#5:1 F#5:1 E5:1 | D5:1 C#5:1 B4:1 D5:1 | C#5:1 B4:1 G#4:1 B4:1 | A4:4")
    a, E, D = (["A2"], ["A3", "C#4", "E4"]), (["E2"], ["E3", "G#3", "B3"]), (["D2"], ["D3", "F#3", "A3"])
    harmA, harmB = [a, a, a, E, a, a, E, a], [D, a, a, E, D, a, E, a]

    def bala(f, d):  # балалайка: длинные ноты — тремоло
        if d <= 2 * e:
            return pluck(f, d + 0.25, 0.9, 0.994)
        out = np.zeros(int((d + 0.25) * SR))
        for k in range(int(d / 0.075)):
            s = pluck(f, 0.25, 0.85, 0.993) * (0.8 + 0.2 * (k % 2))
            i = int(k * 0.075 * SR); out[i:i + len(s)] += s[: len(out) - i]
        return out * 0.7

    tr = Track(40)
    acc = lambda f, d: pluck(f, d + 0.2, 0.6, 0.99)
    pat = [(0, "bass"), (1, "chord"), (2, "bass"), (3, "chord")]
    t = chords(tr, [a, a], 0, e, acc, pat, 0.35)
    for mel, h in ((A, harmA), (B, harmB), (A, harmA)):
        chords(tr, h, t, e, acc, pat, 0.35)
        t = play(tr, mel, t, e, bala, 0.9)
    tr.save("rus")


def tatar():
    e = 60 / 104 / 2
    A = tune("D5:2 E5:1 D5:1 | B4:2 A4:2 | G4:1 A4:1 B4:1 D5:1 | E5:4 | G5:2 E5:1 D5:1 | B4:1 D5:1 A4:2 | G4:1 A4:1 B4:1 A4:1 | G4:4")
    B = tune("B4:1 D5:1 E5:2 | D5:1 E5:1 G5:2 | E5:1 D5:1 B4:1 D5:1 | A4:4 | B4:1 A4:1 G4:1 A4:1 | B4:2 D5:2 | E5:1 D5:1 B4:1 A4:1 | G4:4")
    G, Em, C, Dm = (["G2"], ["G3", "B3", "D4"]), (["E2"], ["E3", "G3", "B3"]), (["C3"], ["C4", "E4", "G4"]), (["D2"], ["D3", "F#3", "A3"])
    h = [G, G, G, C, G, Dm, G, G]
    tr = Track(45)
    acc = lambda f, d: reed(f, d, 6, 0.004) * env(int(d * SR), 0.01, 0.05)
    mel = lambda f, d: reed(f, d, 10, 0.0035, 0.0) * env(int(d * SR), 0.015, 0.06)
    pat = [(0, "bass"), (1, "chord"), (2, "bass"), (3, "chord")]
    t = chords(tr, [G, G], 0, e, acc, pat, 0.22)
    for m in (A, B, A):
        chords(tr, h, t, e, acc, pat, 0.22)
        t = play(tr, m, t, e, mel, 0.55)
    tr.save("tat")


def chuvash():
    e = 60 / 126 / 2
    A = tune("A4:1 C5:1 D5:1 E5:1 | D5:1 C5:1 A4:2 | G4:1 A4:1 C5:1 D5:1 | E5:2 E5:2 | G5:1 E5:1 D5:1 C5:1 | D5:1 E5:1 D5:2 | C5:1 A4:1 G4:1 C5:1 | A4:4")
    B = tune("E5:1 G5:1 E5:1 D5:1 | C5:1 D5:1 E5:2 | D5:1 C5:1 A4:1 C5:1 | D5:2 G4:2 | A4:1 C5:1 D5:1 E5:1 | G5:1 E5:1 D5:2 | C5:1 D5:1 C5:1 G4:1 | A4:4")
    tr = Track(40)
    pipe = lambda f, d: reed(f, d, 14, 0.002, 0.004) * env(int(d * SR), 0.01, 0.02)
    total = e * 8 * 3 + e * 8
    tr.add(reed(hz("A2"), total, 10, 0.003) * env(int(total * SR), 0.3, 0.5), 0, 0.22)   # бурдон шыбыра
    tr.add(reed(hz("E3"), total, 10, 0.003) * env(int(total * SR), 0.3, 0.5), 0, 0.12)
    for k in range(int(total / (2 * e))):  # бубен на каждую четверть
        tr.add(drum(0.25, 85 if k % 2 == 0 else 120), k * 2 * e, 0.5 if k % 2 == 0 else 0.3)
    t = e * 8
    for m in (A, B, A):
        t = play(tr, m, t, e, pipe, 0.5)
    tr.save("chu")


def bashkir():
    e = 60 / 72 / 2
    A = tune("A4:4 C5:2 D5:2 | A4:3 G4:1 F4:4 | G4:2 A4:2 C5:2 A4:2 | G4:6 D4:2 | F4:2 G4:2 A4:4 | C5:3 D5:1 C5:2 A4:2 | G4:2 F4:2 G4:2 A4:2 | D4:8")
    tr = Track(42)
    total = sum(d for _, d in A) * e * 1.5 + 2
    tr.add(flute(hz("D3"), total, 0.05) * 0.5, 0, 0.25)   # гортанный бурдон, как у кураистов
    t = 0.8
    for i, (f, d) in enumerate(A + tune("R:2") + A[:4] + tune("D4:8")):
        if f:
            tr.add(flute(f * 2 ** (-0.05 / 12 if i % 3 == 0 else 0), d * e + 0.08, 0.22), t, 0.7)
            if d >= 3:  # мелизм-форшлаг сверху, как у курая
                tr.add(flute(f * 2 ** (2 / 12), 0.09, 0.2), t - 0.06, 0.35)
        t += d * e
    tr.save("bash")


def mari():
    e = 60 / 96 / 2
    A = tune("B4:1 A4:1 G4:1 A4:1 | B4:2 B4:2 | D5:1 B4:1 A4:1 G4:1 | A4:4 | B4:1 D5:1 E5:1 D5:1 | B4:2 A4:2 | G4:1 A4:1 B4:1 A4:1 | E4:4")
    B = tune("E5:2 D5:1 B4:1 | D5:2 E5:2 | G5:1 E5:1 D5:1 B4:1 | A4:4 | B4:1 A4:1 G4:1 E4:1 | G4:2 A4:2 | B4:1 A4:1 G4:1 A4:1 | E4:4")
    Em, G, D, Am = (["E2"], ["B3", "E4"]), (["G2"], ["D4", "G4"]), (["D3"], ["A3", "D4"]), (["A2"], ["E4", "A4"])
    h = [Em, Em, G, Am, Em, G, D, Em]
    gus = lambda f, d: pluck(f, d + 1.2, 0.55, 0.9975)
    tr = Track(45)
    pat = [(0, "bass"), (1, "chord"), (2, "chord"), (3, "chord")]
    t = chords(tr, [Em, Em], 0, e, gus, pat, 0.25)
    for m in (A, B, A):
        chords(tr, h, t, e, gus, pat, 0.25)
        t = play(tr, m, t, e, gus, 0.75)
    tr.save("mari")


def udmurt():
    e = 60 / 92 / 2
    A = tune("G4:1 A4:1 C5:2 | A4:1 G4:1 A4:2 | C5:1 D5:1 C5:1 A4:1 | G4:4 | A4:1 C5:1 D5:2 | C5:1 A4:1 G4:2 | F4:1 G4:1 A4:1 G4:1 | F4:4")
    B = tune("C5:2 D5:1 C5:1 | A4:2 C5:2 | D5:1 C5:1 A4:1 C5:1 | D5:4 | C5:1 A4:1 G4:1 A4:1 | C5:2 A4:2 | G4:1 F4:1 G4:1 A4:1 | F4:4")
    krez = lambda f, d: pluck(f, d + 1.0, 0.7, 0.997)
    tr = Track(45)
    for k in range(int((e * 8 * 4) / (2 * e))):  # бурдон креза: открытые струны на каждую четверть
        for j, n in enumerate(("F3", "C4")):
            tr.add(pluck(hz(n), 1.2, 0.4, 0.996), k * 2 * e + j * 0.015, 0.28 if k % 2 == 0 else 0.18)
    t = e * 8
    for m in (A, B, A):
        t = play(tr, m, t, e, krez, 0.8)
    tr.save("udm")


if __name__ == "__main__":
    for fn in (russian, tatar, chuvash, bashkir, mari, udmurt):
        fn()
