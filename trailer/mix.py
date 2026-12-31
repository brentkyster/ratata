# Mixes the voice, the game's own recorded sounds and drum-like hits made from them. python mix.py <film dir> <voice dir> <out.wav>
import sys,json,re,subprocess,os,numpy as np
D,VD,OUT=sys.argv[1:4]; R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR=48000; N=30*SR; rng=np.random.default_rng(4)
def rd(f,ch=1): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ar',str(SR),'-ac',str(ch),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
E=json.loads(subprocess.run(['node','--input-type=module','-e',"import {CUTS,VOICE,FLASH,END} from '%s/trailer/edit.js'; import {TAKES} from '%s/src/data/sfx.js'; console.log(JSON.stringify({CUTS,VOICE,FLASH,END,TAKES}))"%(R,R)],capture_output=True,text=True,check=True).stdout)
B=rd(R+'/src/assets/sfx.mp3'); S={c['id']:c['at'] for c in E['CUTS']}; fx=np.zeros((N,2)); vo=np.zeros(N); last={}
def rate(x,r): return np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x)
def low(x,hz):
    F=np.fft.rfft(x,len(x)+4800); f=np.fft.rfftfreq(len(x)+4800,1/SR); return np.fft.irfft(F/(1+(f/hz)**4)**.5)[:len(x)]
def take(n,k=None):
    T=E['TAKES'][n]; k=rng.integers(len(T)) if k is None else k%len(T); a,l=T[k]; return B[int(a*SR):int((a+l+.02)*SR)]
def put(x,t,g=1,pan=0):
    i=int(t*SR); x=x[:max(0,N-i)]; 
    if i<0 or not len(x): return
    fx[i:i+len(x),0]+=x*g*min(1,1-pan); fx[i:i+len(x),1]+=x*g*min(1,1+pan)
def sfx(n,t,g=1,r=1,pan=0,k=None): put(rate(take(n,k),r),t,g,pan)
# what the game itself played, at the frame it played it
VOL=dict(step=.35,coin=.45,horn=.7)
for c in E['CUTS']:
    L=json.load(open(f"{D}/{c['id']}.json")); a=round(c['from']*30)
    for i in range(a,min(len(L),a+round(c['len']*30))):
        for n,v,p in L[i][0]:
            t=c['at']+(i-a)/30
            if n not in E['TAKES'] or t-last.get(n,-9)<.05: continue
            last[n]=t; sfx(n,t,VOL.get(n,.8)*(1 if n=='step' else min(1.3,v)),p,rng.uniform(-.25,.25))
# trailer hits: the game's thumps and whooshes, slowed down
def hit(t,g=1): put(low(rate(take('boom',0),.55),420),t,1.5*g); put(rate(take('stomp',0),.6),t,.8*g)
def sweep(t,g=.5,r=1): w=rate(take('whoosh',0),r); put(w,t-len(w)/SR*.55,g)
hit(.0,.7); hit(S['hungry'],.7); hit(S['hunted'],.8)
for i in range(3): put(low(rate(take('stomp',i),.7),700),S['hunted']+.35+i*.5,.5+.18*i)
sfx('meow',S['hunted']+1.5,.75,.72,k=0); sfx('heart',.35,.8); sfx('heart',1.65,.8); hit(S['life'],.9)
for i in range(8): sfx('step',S['life']+.1+i*.27,.3,.9)
for k in ['born','cheese','cat','pizza','giant']: sweep(S[k],.45,1.15); hit(S[k],.5)
for i in range(3): sfx('squeak',S['born']+.25+i*.42,.35,1.25,(-.5,.5,0)[i])
sfx('cheese',S['cheese']+.05,.6)
sweep(S['swing'],.7,.9); hit(S['swing'],1)
# a stomping beat under the fast part: low thumps, footsteps between
b=.5; t=S['swing']; i=0
while t<S['dress']-.01:
    put(low(rate(take('stomp',i),.62),500),t,.75); sfx('step',t+b/2,.5,.8,.4); sfx('snap' if i%2 else 'click',t+b/2,.13 if i%2 else .3,.8,-.35); i+=1; t+=b
sfx('grow',S['frenzy'],.6); sfx('scream',S['frenzy']+.08,.35)
for k in ['dash','frenzy','car','boss','dress']: sweep(S[k],.4,1.2)
hit(S['frenzy'],.8); hit(S['boss'],.8); hit(S['end'],.6); sfx('star',S['end']+.05,.4)
for i in range(6): put(low(rate(take('land',i),.7),1500),E['END']['logo']+.05+i*.045,.6)
hit(E['END']['logo']+.32,1.0); sfx('buy',E['END']['free']+.02,.5); sfx('squeak',29.2,.6)
# the night: soft air under everything, from filtered noise
n=rng.standard_normal((N,2)); n=np.stack([low(n[:,k],260) for k in (0,1)],1); n/=np.abs(n).max(); fx+=n*.05*(1+.4*np.sin(np.arange(N)/SR*.9))[:,None]
for k,t in E['VOICE']:
    v=rd(f'{VD}/{k}.wav'); on=np.where(np.sqrt(np.convolve(v**2,np.ones(960)/960,'same'))>.008)[0]; v=v[:min(len(v),on[-1]+3000)]; fd=min(1500,len(v)); v[-fd:]*=np.linspace(1,0,fd); lv=np.sqrt((v[np.abs(v)>.02]**2).mean()); i=int(t*SR); e=min(N,i+len(v)); vo[i:e]+=v[:e-i]*(.17/lv); print(k,'%.2f-%.2f'%(t,e/SR))
# sound effects step back while the narrator speaks
env=np.convolve(np.abs(vo),np.ones(9600)/9600,'same'); duck=1-.62*np.clip(env/.03,0,1); mix=fx*duck[:,None]*.8+vo[:,None]*1.15
mix[-int(.4*SR):]*=np.linspace(1,0,int(.4*SR))[:,None]; mix=np.tanh(mix*1.1)/1.1; print('peak',np.abs(mix).max(),'voice/effects dB while speaking',20*np.log10(np.sqrt((vo[env>.03]**2).mean()*1.15**2)/np.sqrt(((fx*duck[:,None]*.8)[env>.03]**2).mean())))
p=subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',OUT],input=mix.astype(np.float32).tobytes(),check=True)
