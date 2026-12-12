"""Fruit Blade. Render a seamless rain bed. All spot FX play in the engine."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

from pathlib import Path
import subprocess, sys
from numpy import exp, sin, cos, pi

sr=48000
rng=np.random.default_rng(217)
N=sr*20
t=np.arange(N)/sr
fl,fr,center,sub,bl,br=range(6)
out=np.zeros((6,N))
folder=Path(sys.argv[1] if len(sys.argv)>1 else 'docs/assets')
folder.mkdir(exist_ok=True,parents=True)
def normalize(x):
    return x/(np.std(x)+1e-10)
def filt(x,lo,hi,order=2):
    return sosfilt(butter(order,[lo,hi],btype='bandpass',fs=sr,output='sos'),x)
def noise(lo,hi):
    return normalize(filt(rng.normal(size=N),lo,hi))
def smooth(hz):
    n=int(hz*21)+6
    x=np.interp(t,np.linspace(-.5,20.5,n),rng.normal(size=n))
    return normalize(x)
def bell(a,b):
    return exp(-((t-a)/b)**2)
def lag(x,s):
    k=round(s*sr)
    return np.pad(x,(k,0))[:N]
def patter(count,f,decay,material):
    # Several populations of Poisson impulses with different resonant kernels.
    y=np.zeros(N)
    for k in range(13):
        n=int(count*20/13)
        ix=rng.integers(0,N,n)
        tr=np.bincount(ix,weights=rng.uniform(.1,1,n)**2*rng.choice([-1.,1.],size=n),minlength=N)
        pitch=f*rng.uniform(.61,1.76)
        dur=decay*rng.uniform(.65,1.35)
        a=np.arange(round(sr*dur*7))/sr
        envelope=(1-exp(-a/.00032))*exp(-a/dur)
        grain=filt(rng.normal(size=len(a)),.46*pitch,min(.46*sr,pitch*2.3))
        if material=='water':
            grain+=.37*sin(2*pi*pitch*a*(1.+.41*a/dur))*exp(-a/dur)
        if material=='tin':
            grain+=.41*sin(2*pi*pitch*a)+.16*sin(2*pi*pitch*a*1.681)
        y+=fftconvolve(tr,grain*envelope)[:N]
    return normalize(y)
wet=.83+.127*sin(t*.91)+.086*sin(t*1.97)+.035*smooth(2.4)+.25*bell(6.9,1.8)
gust=.45+.79*bell(3.51,1.75)+1.19*bell(10.78,2.31)+.9*bell(17.35,2.18)
for ch,level in [(fl,1.),(fr,1.),(center,.44),(bl,.81),(br,.85)]:
    rain=.39*noise(240,1150)+.41*noise(680,5000)+.219*noise(3200,10100)
    rain+=.32*patter(1700,1900,.0034,'water')+.205*patter(480,3910,.003,'leaf')
    rain*=wet+.054*smooth(5)
    wind=.34*noise(57,263)+.25*noise(158,550)+.085*noise(780,1960)
    wind*=gust+.084*smooth(2.8)
    out[ch]+=level*(rain+wind)
    out[ch]+=.13*patter(24,1460,.0058,'water')*(.68+.31*sin(.84*t+ch))
# Running water follows the inside wall. The right shoulder has ringing metalwork.
out[fl]+=.38*patter(114,1180,.0054,'water')*(.36+bell(3.35,1.03)+bell(11.34,1.71)+bell(18.44,1.61))
out[bl]+=.19*patter(73,1820,.0036,'water')*wet
out[fr]+=.16*patter(45,2240,.0057,'tin')*(.54+bell(6.12,1.9)+.63*bell(15.5,1.17))
out[br]+=.12*patter(38,2710,.0051,'tin')*(.78+bell(8.5,1.74))
# Droplets released by wind hitting the leaves and the wheel arches.
for ch,tau in [(bl,1.55),(fl,3.47),(br,7.28),(fr,8.19),(bl,10.96),(fr,13.14),(fl,18.4)]:
    for _ in range(8):
        a=np.arange(int(sr*.074))/sr
        offset=round(sr*(tau+rng.uniform(0,.61)))
        frequency=rng.uniform(570.,1460.)
        ripple=np.sin(2*pi*frequency*a*(1+4.8*a))*np.exp(-a/.0057)
        crackle=filt(rng.normal(size=len(a)),455,5230)*np.exp(-a/.011)
        out[ch,offset:offset+len(a)]+=rng.uniform(.35,1.78)*(ripple+crackle)
# Early reflections off the rock face, then the diffuse tail.
for ch in [fl,fr,center,bl,br]:
    m=out[ch].copy()
    wall=lag(m,rng.uniform(.012,.027))*.16+lag(m,rng.uniform(.034,.058))*.091
    out[fl if ch in (fr,center) else bl if ch==br else fr]+=filt(wall,111,4680)
    tx=np.arange(int(sr*.93))/sr
    ir=filt(rng.normal(size=len(tx)),240,3490)*exp(-tx*5.62)*(tx>.071)
    ir/=np.sqrt(np.sum(ir*ir))
    out[ch]+=.124*fftconvolve(m,ir)[:N]
out[sub]=filt(out[sub],26,89,4)
# Binaural virtual loudspeakers. Frequency-dependent head shadow, interaural
# time difference and a short delayed pinna reflection for each direction.
binaural=np.zeros((2,N))
for idx,angle in enumerate([-32,32,0,0,-112,112]):
    pan=np.sin(np.deg2rad(angle))
    for ear,side in enumerate([-1,1]):
        far=max(0,-pan*side)
        db=out[idx]
        shadow=filt(db,19,1640,1)
        db=(db*(1.-.69*far)+shadow*.54*far)
        if idx in (bl,br):
            db=.61*db+.29*filt(db,42,5230)+.13*lag(db,.00049)
        db=lag(db,.00066*far)
        binaural[ear]+=db*np.sqrt(.52+.42*pan*side)*[1.,1.,.89,.72,.76,.76][idx]

# Phase-independent equal-power crossfade, removing the first/bottom overlap.
k=sr*2
a=binaural.T
q=np.linspace(0,pi/2,k)[:,None]
loop=np.vstack([a[k:-k], a[-k:]*cos(q)+a[:k]*sin(q)])
mix=.91*np.tanh(loop*.086)
print('rain RMS',np.std(mix))
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-b:a','256k',str(folder/'rain.mp3')],input=mix.astype('float32').tobytes(),check=True)
