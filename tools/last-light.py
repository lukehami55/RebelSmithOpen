"""Build original Last Light stereo cues. Run with Python, numpy, scipy and imageio-ffmpeg."""
from pathlib import Path
import json
import subprocess
import imageio_ffmpeg
import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parents[1] / 'src/game/zombies'
RATE = 32000
rng = np.random.default_rng(1509)
tau = np.pi * 2
bank, offsets = [], {}


def time(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def sweep(hz):
    return tau * np.cumsum(hz) / RATE


def norm(x):
    return x / max(1e-8, np.max(abs(x)))


def noise(t, low, high):
    filt = signal.butter(2, [low, high], fs=RATE, btype='bandpass', output='sos')
    return norm(signal.sosfilt(filt, rng.standard_normal(len(t))))


def env(t, rise, decay):
    return np.minimum(1, t / rise) * np.exp(-decay*t)


def place(mix, start, source, gain=1, pan=0):
    i = int(start * RATE)
    n = min(len(source), len(mix)-i)
    if n > 0:
        mix[i:i+n] += gain * source[:n, None] * np.sqrt([1-pan, 1+pan])


def render(name, mix, wet=.2, tail=.62):
    # Independent brick-wall reflections, then a short diffuse tail.
    t = time(tail)
    if mix.ndim == 1:
        mix = np.stack([mix, mix], axis=1)
    for ch in range(2):
        room = noise(t, 180, 5400) * t**.3 * np.exp(-6*t/tail)
        room /= np.linalg.norm(room)
        for ms, level in [(31, .59), (61, .36), (114, .22)]:
            room[int((ms+ch*9)*.001*RATE)] += level
        mix[:, ch] += wet * signal.fftconvolve(mix[:, ch], room)[:len(mix)]
    mix = signal.sosfilt(signal.butter(2, 36, fs=RATE, btype='highpass', output='sos'), mix, axis=0)
    mix = np.tanh(1.38*norm(mix))
    mix[:45] *= np.linspace(0, 1, 45)[:, None]
    n = min(len(mix)//5, 3800)
    mix[-n:] *= np.linspace(1, 0, n)[:, None]
    if name == 'rotor':
        # Match the wind and phase on both sides of the runtime loop.
        start, stop, fade = RATE//2, len(mix)-RATE//2, RATE//4
        w = np.linspace(0, 1, fade)[:, None]
        mix[stop-fade:stop] = (1-w)*mix[stop-fade:stop]+w*mix[start-fade:start]
    offsets[name] = [sum(len(m) for m in bank)/RATE, len(mix)/RATE]
    bank.extend([mix, np.zeros((int(.075*RATE), 2))])


def key(midi, bell=False):
    t = time(3.7)
    f = 440 * 2**((midi-69)/12)
    # Two slightly stretched piano strings and a clockwork chime.
    a = tau*f*t + .14*np.sin(t*7.2)
    voice = np.zeros_like(t)
    ratios = (1, 2.01, 3.94, 5.38, 8.31) if bell else (1, 2.002, 3.008, 4.02, 5.035, 7.07)
    for j, r in enumerate(ratios):
        v = np.sin(a*r) + .77*np.sin(a*r*1.0022)
        voice += v * np.exp(-t*(1.7+j*.92))/(1+j*.77)
    voice += noise(t, 140, 3100)*.77*np.exp(-t*74)
    return voice * np.minimum(t*250, 1)


def swell(t, midi, choir=False):
    f = 440 * 2**((midi-69)/12)
    out = np.zeros_like(t)
    for _ in range(5):
        a = sweep(f*(rng.uniform(.991, 1.009)+.006*np.sin(t*30+rng.random()*6)+.008*noise(t, 1, 6)))
        for k in range(1, 17):
            amp = 1/k
            if choir:
                amp *= .25 + 2.7*np.exp(-((f*k-583)/130)**2)+1.5*np.exp(-((f*k-1050)/130)**2)
            out += amp*np.sin(k*a+rng.random()*6)
    return norm(out) * np.sin(np.pi*t/(len(t)/RATE))**.78


def strike(t, f):
    body = np.sin(sweep(f+124*np.exp(-34*t))) + .38*np.sin(f*1.53*t*tau)
    return (body+1.7*noise(t, 90, 1800)*np.exp(-t*13))*env(t, .003, 5.9)


# A four-note call repeated by the radio, detuned as the next wave arrives.
def phrase(name, seconds, root, notes, weight):
    mix = np.zeros((len(time(seconds)), 2))
    for at, note, amp in notes:
        place(mix, at, key(root+note, note>=24), amp, rng.uniform(-.42, .42))
    for i, interval in enumerate([0, 7, 15, 24]):
        place(mix, .02, swell(time(seconds-.07), root+interval, i>=2),
              weight * (.8 if i==0 else .44), [-.28, .34, -.64, .59][i])
    place(mix, 0, strike(time(1.9), 54), weight)
    place(mix, 0, noise(time(seconds), 2600, 5900), .014)
    render(name, mix, .5, 2.6)


phrase('intro', 5.6, 38, [(0, 0, .46), (.16, 24, .35), (.74, 27, .29), (1.03, 22, .26),
                         (1.74, 12, .45), (1.78, 19, .24), (2.96, 23, .23), (3.04, 35, .12)], .58)
phrase('clear', 4.9, 38, [(0, 12, .46), (.04, 27, .29), (.5, 22, .32), (.88, 19, .31),
                          (1.53, 0, .46), (1.57, 24, .32), (2.25, 36, .13)], .37)
phrase('station', 2.55, 50, [(0, 0, .39), (.11, 7, .34), (.22, 15, .41), (.42, 19, .31), (.65, 24, .29)], .19)
phrase('escape', 5.8, 41, [(0, 0, .49), (.04, 12, .32), (.3, 19, .36), (.59, 22, .37),
                           (1.13, 5, .46), (1.16, 24, .34), (1.72, 29, .28), (2.84, 36, .13)], .61)
phrase('lost', 5.5, 35, [(0, 12, .46), (.06, 27, .23), (.76, 22, .32), (1.31, 19, .28),
                          (1.97, 11, .25), (2.1, 0, .57), (2.62, 23, .13)], .66)

for name, midi in [('dusk', 38), ('pursuit', 35)]:
    mix = np.zeros((len(time(7.6)), 2))
    for i, k in enumerate([0, 7, 12, 15, 26]):
        place(mix, i*.24, swell(time(6.42), midi+k, i>=3), 1/(1+i*.32), (-1)**i*.61)
    if name=='pursuit':
        for i, at in enumerate([.14, .69, .98, 1.8, 2.9, 3.18, 3.99, 4.55, 5.38]):
            place(mix, at, key(midi+[0, 12, 13, 7][i%4]), .23, .19*(-1)**i)
    render(name, mix, .58, 2.1)

t = time(3.36)
a = sweep(87+8*np.sin(2.2*t)-6*t)
horn = np.tanh(1.6*np.sin(a)+.79*np.sin(a*1.486)+.17*np.sin(a*3))
render('alarm', horn*env(t, .29, 1.25) + strike(t, 52)*.87 +
       noise(t, 800, 4740)*env(t, .14, 3.7)*.51, .62, 2.3)
t = time(.91)
render('drum', strike(t, 64), .31)

# Rough glottal source through moving vocal tract resonances. The inhale
# is independent of the voiced component, including the Brute's metal rasp.
for name, seconds, pitch, formants in [
        ('groan', 1.92, 101, [460, 1020, 2580]), ('howl', 2.4, 158, [765, 1390, 2140]),
        ('snarl', .79, 142, [686, 1330, 3080]), ('brute', 2.2, 73, [335, 823, 1840])]:
    t = time(seconds)
    u = t/seconds
    a = sweep(pitch*(1-.32*u+.36*np.sin(5*u)+noise(t, 7, 38)*.14+.061*np.sin(63*t)))
    grit = noise(t, 70, 5700)
    throat = np.tanh(3.5*np.sin(a)+1.76*np.sin(a*.503)+1.25*grit)
    voice = np.zeros_like(t)
    for f, gain in zip(formants, [1, .82, .43]):
        for shift, envlp in [(1.16, 1-u), (.81, u)]:
            resonant = signal.lfilter(*signal.iirpeak(f*shift, 6, fs=RATE), throat)
            voice += norm(resonant)*gain*envlp
    if name=='brute':
        voice += .33*np.sin(a*.94+.4*throat)
    voice += .34*noise(t, 1800, 5450)
    voice *= env(t, .032 if name=='snarl' else .27, 1.33/seconds)*(.77+.34*noise(t, 2, 20))
    render(name, voice, .38, 1.04)

# Fictional electrical voices, each with a separate pitch contour and tail.
for name, f, decay, size in [('spark', 127, 16, .54), ('arc', 93, 10, .79), ('nova', 56, 6.1, 1.21)]:
    t = time(size)
    a = sweep(f+388*np.exp(-78*t))
    snap = noise(t, 1200, 9150) * env(t, .0008, 51)
    pressure = noise(t, 85, 1850) * env(t, .002, decay*.91)
    z = np.sin(sweep(310+1670*np.exp(-27*t))+np.sin(a*3.6)*4)
    core = np.sin(a)*.68 + np.sin(a*1.98)*.28
    hit = np.tanh(1.22*core+pressure)*env(t, .003, decay)
    spark = z*env(t, .002, decay*1.36)*(.32 if name=='arc' else .16)
    render(name, hit+spark+snap*1.76+pressure*1.68, .38, size*.78)

for name, f, length in [('click', 850, .18), ('tick', 1690, .2), ('kill', 1220, .53),
                        ('rack', 460, .37), ('seat', 320, .4), ('plate', 716, .7),
                        ('boot', 133, .48), ('impact', 82, .68), ('wound', 99, .7)]:
    t = time(length)
    mix = np.zeros((len(t), 2))
    metal = name not in ['impact', 'wound', 'boot']
    for j in range(3):
        at = [0, .027, .063][j]*length*2
        v = noise(t, 280, 8410 if metal else 2100)*env(t, .001, 62 if metal else 23)
        v += noise(t, 66, 614)*env(t, .001, 30)
        for k in [1, 1.47, 2.88]:
            v += .26/k*np.sin(t*tau*f*k*(1-.15*j))*env(t, .001, 6.5/length)
        place(mix, at, v, [1, .39, .23][j], .15*(j-1))
    if not metal or name=='kill':
        place(mix, .009, strike(t, 63), .43 if name=='boot' else .74)
    if name in ['plate', 'kill']:
        for j in range(9):
            place(mix, .01+j*.016, np.sin(t*tau*rng.uniform(1030, 3650))*env(t, .001, 28),
                  .067, rng.uniform(-.87, .87))
    render(name, mix, .17)

for name, notes in [('relay', [67, 79]), ('depot', [53, 60, 65]), ('pickup', [74, 79, 86]),
                    ('evac', [74, 69, 74, 69]), ('revive', [62, 65, 72, 77]), ('buy', [79, 86, 93]),
                    ('deny', [51, 50]), ('down', [60, 54, 48])]:
    t = time(1.6)
    mix = np.zeros((len(t), 2))
    for i, note in enumerate(notes):
        place(mix, .02+i*(.16 if name!='buy' else .071), key(note, True), .41, (-1)**i*.18)
    place(mix, 0, noise(t, 420, 5000)*env(t, .009, 24), .6)
    if name in ['relay', 'evac', 'down']:
        place(mix, 0, noise(t, 570, 2260)*env(t, .005, 2.7), .27)
    render(name, mix, .26)

t = time(.69)
pulse = np.zeros((len(t), 2))
for at, f, gain in [(0, 65, .91), (.179, 85, .54)]:
    place(pulse, at, (np.sin(t*tau*(f-72*t))+noise(t, 55, 184))*env(t, .012, 23), gain)
render('pulse', pulse, .09)
t = time(1.51)
render('breath', (noise(t, 500, 1460)+.4*noise(t, 1700, 5100))*np.sin(t*4.39)**2*env(t, .23, .8), .14)
t = time(2.8)
fire = noise(t, 72, 630)*.6+noise(t, 1350, 3800)*.12
for i in rng.integers(0, len(t)-2560, 32):
    fire[i:i+2560] += noise(t[:2560], 830, 7120)*env(t[:2560], .001, 183)*rng.uniform(.2, 1.84)
render('fire', fire*np.minimum(1, 9*t), .18)
t = time(.27)
render('static', (noise(t, 580, 4600)+.15*np.sin(tau*t*(850+480*t)))*env(t, .006, 9))
t = time(4)
blade = .5+.5*np.sin(tau*t*17+.11*np.sin(tau*t*3))
rotor = (.24+.89*blade**5)*(.5*np.sin(tau*t*68)+noise(t, 70, 580))+.09*np.sin(tau*t*213)
render('rotor', rotor+.15*noise(t, 890, 2360), .21)

pcm = (.90*np.concatenate(bank)).astype('<f4')
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE),
                '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k', str(ROOT/'last-light.mp3')],
               input=pcm.tobytes(), check=True)
rows = [f"  {name}:{json.dumps(span)}," for name, span in offsets.items()]
(ROOT/'cues.js').write_text('// Generated by tools/last-light.py. Start and duration in seconds.\n'
                            + 'export const CUES={\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
