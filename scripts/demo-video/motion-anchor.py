"""Original, deterministic JDLens motion-design anchor; no product or browser data."""
from __future__ import annotations
import argparse
import hashlib
import json
import math
from pathlib import Path
import subprocess
import wave
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
TOKENS = {
    'paper': '#F6F4EE', 'sheet': '#FFFEFA', 'ink': '#262724',
    'muted': '#777971', 'rule': '#DEDED5', 'accent': '#B4492C',
    'accent_soft': '#F1E3D8', 'shadow': '#514438',
    'serif_cn': 'C:/Windows/Fonts/simsun.ttc',
    'body': 'C:/Windows/Fonts/msyh.ttc',
    'body_bold': 'C:/Windows/Fonts/msyhbd.ttc',
    'brand': 'C:/Windows/Fonts/georgia.ttf',
}
W, H = 1920, 1080
ROWS = [
    ('互联网经历', '维护 TypeScript 批处理', '对接企业客户需求'),
    ('建筑经历', '整理设计图纸', '核对现场记录'),
    ('项目经历', '需求归档工具', '记录需求，维护项目文档'),
    ('技能', 'TypeScript / Node.js', '工程实践与沟通'),
]

def smooth(x):
    x=max(0.,min(1.,x)); return x*x*x*(x*(x*6-15)+10)

def mix(a,b,x): return a+(b-a)*x

def rgba(key,alpha=255):
    value=TOKENS[key].lstrip('#')
    return tuple(int(value[i:i+2],16) for i in (0,2,4))+(max(0,min(255,round(alpha))),)

@lru_cache(maxsize=160)
def font(role,size): return ImageFont.truetype(TOKENS[role],size)

def text(canvas,value,x,y,size=32,role='body',color='ink',opacity=1):
    if opacity<=0: return
    f=font(role,size)
    if opacity>=.999:
        ImageDraw.Draw(canvas).text((round(x),round(y)),value,font=f,fill=rgba(color),anchor='lt')
    else:
        left,top,right,bottom=f.getbbox(value,anchor='lt')
        layer=Image.new('RGBA',(right-left+8,bottom-top+8),(0,0,0,0))
        ImageDraw.Draw(layer).text((4-left,4-top),value,font=f,fill=rgba(color,255*opacity),anchor='lt')
        canvas.alpha_composite(layer,(round(x+left-4),round(y+top-4)))

def line(canvas,xy,color='rule',width=2,opacity=1):
    ImageDraw.Draw(canvas).line(xy,fill=rgba(color,255*opacity),width=width)

def headline(canvas,lines,t,start,end,x=150,y=305,size=96,accent_last=False):
    leaving=1-smooth((t-end)/.65)
    for i,value in enumerate(lines):
        arrival=smooth((t-start-i*.13)/.9)
        if arrival*leaving<=0: continue
        layer=Image.new('RGBA',(1200,160),(0,0,0,0))
        text(layer,value,0,8,size,'serif_cn','accent' if accent_last and i==len(lines)-1 else 'ink',arrival*leaving)
        canvas.alpha_composite(layer,(round(x-26*(1-arrival)-36*(1-leaving)),round(y+i*126+30*(1-arrival))))

def lens(canvas,x,y,scale=1,opacity=1):
    if opacity<=0:return
    layer=canvas if opacity>=.999 else Image.new('RGBA',canvas.size,(0,0,0,0))
    d=ImageDraw.Draw(layer); c=rgba('accent',255*opacity); a=21*scale; b=12*scale
    for sx,sy in [(-1,-1),(1,-1),(-1,1),(1,1)]:
        d.line([(x+sx*a,y+sy*b),(x+sx*a,y+sy*a),(x+sx*b,y+sy*a)],fill=c,width=max(1,round(3*scale)))
    if layer is not canvas:canvas.alpha_composite(layer)

def check(canvas,x,y,amount,selected=True):
    d=ImageDraw.Draw(canvas);r=12
    d.ellipse((x-r,y-r,x+r,y+r),fill=rgba('accent' if selected and amount>.05 else 'sheet'),outline=rgba('accent' if selected else 'rule'),width=2)
    if selected:
        first=min(1.,amount*2);second=max(0.,(amount-.5)*2)
        points=[(x-5,y),(x-1,y+4),(x+6,y-5)]
        p=(mix(points[0][0],points[1][0],first),mix(points[0][1],points[1][1],first))
        d.line([points[0],p],fill=rgba('sheet'),width=3)
        if second:
            q=(mix(points[1][0],points[2][0],second),mix(points[1][1],points[2][1],second))
            d.line([points[1],q],fill=rgba('sheet'),width=3)

@lru_cache(maxsize=16)
def document(kind):
    # Paint at 2x, then transform the whole object; glyphs remain clean during motion.
    s=2;pad=64;pw=590;ph=804
    mask=Image.new('L',((pw+pad*2)*s,(ph+pad*2)*s),0)
    ImageDraw.Draw(mask).rounded_rectangle((pad*s,(pad+16)*s,(pad+pw)*s,(pad+ph+16)*s),radius=7*s,fill=25)
    mask=mask.filter(ImageFilter.GaussianBlur(20*s))
    sheet=Image.new('RGBA',mask.size,rgba('shadow',0));sheet.putalpha(mask)
    face=Image.new('RGBA',(pw*s,ph*s),rgba('sheet'))
    d=ImageDraw.Draw(face)
    d.rounded_rectangle((1,1,pw*s-2,ph*s-2),radius=5*s,outline=rgba('rule'),width=2)
    title='事实母版' if kind=='mother' else ('技术研发 · 投递版' if kind=='custom' else '个人简历')
    text(face,'林知远',52*s,57*s,36*s,'body_bold')
    text(face,title,52*s,113*s,22*s,color='accent' if kind!='plain' else 'muted')
    line(face,[(52*s,165*s),((pw-52)*s,165*s)],'ink',2)
    indexes=[0,1,2,3] if kind!='custom' else [0,2,3]
    for n,index in enumerate(indexes):
        y=(197+n*137)*s;row=ROWS[index]
        text(face,row[0],52*s,y,23*s,'body_bold')
        text(face,row[1],52*s,y+43*s,20*s)
        text(face,row[2],52*s,y+78*s,18*s,color='muted')
        if n<len(indexes)-1:line(face,[(52*s,y+114*s),((pw-52)*s,y+114*s)],width=2)
    lens(face,(pw-75)*s,77*s,1.1*s)
    sheet.alpha_composite(face,(pad*s,pad*s))
    return sheet.resize((pw+pad*2,ph+pad*2),Image.Resampling.LANCZOS)

def stamp(canvas,layer,cx,cy,scale=1,angle=0,opacity=1):
    if opacity<=0 or scale<=0: return
    img=layer.resize((max(1,round(layer.width*scale)),max(1,round(layer.height*scale))),Image.Resampling.BICUBIC)
    if abs(angle)>.01: img=img.rotate(angle,Image.Resampling.BICUBIC,expand=True)
    if opacity<1:img.putalpha(img.getchannel('A').point(lambda v:round(v*opacity)))
    canvas.alpha_composite(img,(round(cx-img.width/2),round(cy-img.height/2)))

@lru_cache(maxsize=32)
def content_card(index,selected=False):
    card=Image.new('RGBA',(426,198),(0,0,0,0))
    d=ImageDraw.Draw(card)
    d.rounded_rectangle((13,14,413,184),radius=10,fill=rgba('shadow',12))
    d.rounded_rectangle((9,8,409,178),radius=9,fill=rgba('accent_soft' if selected else 'sheet'),outline=rgba('accent' if selected else 'rule'),width=2)
    row=ROWS[index]
    text(card,row[0],35,33,26,'body_bold')
    text(card,row[1],35,82,22)
    text(card,row[2],35,121,18,color='muted')
    check(card,370,45,1 if selected else 0,selected)
    return card

def bezier(a,b,amount,bend):
    u=1-amount;c=((a[0]+b[0])/2+bend,(a[1]+b[1])/2-85)
    return (u*u*a[0]+2*u*amount*c[0]+amount*amount*b[0],u*u*a[1]+2*u*amount*c[1]+amount*amount*b[1])

def background():
    rng=np.random.default_rng(7)
    base=np.empty((H,W,3),dtype=np.uint8)
    grain=rng.choice([-1,0,0,0,0,1],(H,W))
    for i,c in enumerate(rgba('paper')[:3]):base[:,:,i]=np.clip(c+grain,0,255)
    return Image.fromarray(base).convert('RGBA')

BG=background()

def frame(t):
    canvas=BG.copy()
    merge=smooth((t-4.3)/1.9)
    opening=1-smooth((t-5)/.8)
    if opening>0:
        text(canvas,'JDLens',150,164,53,'brand',opacity=smooth(t/.8)*opening)
        lens(canvas,402,191,.65,smooth(t/.8)*opening)
        headline(canvas,['每一个机会，','都值得一份','适合的简历。'],t,.25,4.9,accent_last=True)
        text(canvas,'真实经历，适合你的表达。',155,745,27,color='muted',opacity=smooth((t-1.4)/1.0)*opening)
    if t<10.9:
        for i in [2,1]:
            entry=smooth((t-.25-i*.14)/1.25)
            cx=1304+mix(58*i,0,merge)+36*(1-entry)
            cy=554+mix(22*i,0,merge)+44*(1-entry)
            stamp(canvas,document('plain'),cx,cy,.91,(i*8-19)*(1-merge),entry*(1-merge)*.85)
        stamp(canvas,document('mother'),1304+14*(1-merge),554,.91,5*(1-merge),smooth((t-.38)/1.2))
        headline(canvas,['一份母版，','留住完整的你。'],t,5.5,9.85,y=354,size=93)
        text(canvas,'工作经历 · 项目 · 教育 · 技能',156,669,27,color='muted',opacity=smooth((t-6.4)/.7)*(1-smooth((t-10)/.7)))
    else:
        rearrange=smooth((t-14.6)/2.25)
        shrink=smooth((t-10.9)/.9)
        mcx=mix(mix(1304,1500,shrink),395,rearrange)
        mcy=mix(560,591,rearrange)
        mscale=mix(mix(.91,.72,shrink),.44,rearrange)
        stamp(canvas,document('mother'),mcx,mcy,mscale,0,1)
        headline(canvas,['经历，按需组合。'],t,10.6,14.6,y=157,size=96)
        headline(canvas,['生成。然后，自动保存。'],t,15.0,30,y=158,size=83)
        if rearrange>.02:
            stamp(canvas,document('custom'),1475,591,.73,0,smooth((t-15.2)/1.0))
            text(canvas,'母版保持原样',276,828,26,color='muted',opacity=rearrange)
            text(canvas,'技术研发 · 投递版',1238,920,29,color='accent',opacity=smooth((t-16.2)/.8))
        for i in range(4):
            arrive=smooth((t-10.7-i*.17)/1.55)
            start=(1320,393+i*102)
            dest=((625 if i%2==0 else 1060),(480 if i<2 else 716))
            cx,cy=bezier(start,dest,arrive,100 if i%2==0 else 40)
            scl=mix(.66,.92,arrive)
            selected=i!=1 and t>13.15+i*.19
            fly=smooth((t-14.7-i*.12)/1.95)
            if i==1:
                target=(395,577);out=1-fly
            else:
                target=(1475,{0:447,2:574,3:701}[i]);out=1-smooth((fly-.75)/.25)
            if fly:
                cx,cy=bezier((cx,cy),target,fly,90)
                scl=mix(scl,.81,fly)
            stamp(canvas,content_card(i,selected),cx,cy,scl,-3*(1-arrive),arrive*out)
        save=smooth((t-16.7)/.5)
        if save:
            check(canvas,1570,272,save)
            text(canvas,'已自动保存',1399,257,23,color='accent',opacity=save)
    return canvas.convert('RGB')

def score(duration,out):
    sr=48000;audio=np.zeros(round(duration*sr),np.float64)
    def note(start,freq,seconds,volume):
        n=min(round(seconds*sr),len(audio)-round(start*sr))
        if n<=0:return
        u=np.arange(n)/sr
        env=(1-np.exp(-u*18))*np.exp(-u*.9)
        sound=np.sin(2*np.pi*freq*u)+.22*np.sin(2*np.pi*freq*2*u)+.055*np.sin(2*np.pi*freq*3*u)
        audio[round(start*sr):round(start*sr)+n]+=volume*env*sound
    for start,notes in [(0,[130.81,196,246.94]),(4.3,[110,164.81,220]),(10.7,[130.81,196,261.63]),(14.7,[146.83,196,246.94])]:
        for i,freq in enumerate(notes):note(start+i*.16,freq,4.5,.065)
    for start,freq in [(1.2,523.25),(2.5,659.25),(5.9,523.25),(7.7,392),(11.6,659.25),(13.2,783.99),(13.6,659.25),(14.0,523.25),(17.0,987.77)]:note(start,freq,1.3,.025)
    rng=np.random.default_rng(13)
    for start in [4.4,10.8,14.8]:
        n=round(.55*sr);noise=rng.normal(0,1,n);noise=np.convolve(noise,np.ones(25)/25,'same');env=np.sin(np.linspace(0,np.pi,n))**2
        index=round(start*sr);end=min(len(audio),index+n);audio[index:end]+=.03*noise[:end-index]*env[:end-index]
    audio*=np.minimum(1,np.arange(len(audio))/(sr*.15))*np.minimum(1,(len(audio)-1-np.arange(len(audio)))/(sr*.9))
    assert np.max(np.abs(audio))<.9
    with wave.open(str(out),'wb') as target:
        target.setparams((1,2,sr,0,'NONE','not compressed'))
        target.writeframes(np.round(audio*32767).astype('<i2').tobytes())

def main():
    p=argparse.ArgumentParser();p.add_argument('--out',required=True);p.add_argument('--ffmpeg',required=True);p.add_argument('--duration',type=float,default=18);p.add_argument('--fps',type=int,default=30);args=p.parse_args()
    out=(ROOT/args.out).resolve()
    if not out.is_relative_to((ROOT/'temp/release-demo-zh').resolve()) or out.exists():raise ValueError('Use a fresh owned evidence directory')
    if not 17.8<=args.duration<=18.2 or args.fps not in (30,60):raise ValueError('This renderer is the 18-second style anchor')
    out.mkdir(parents=True);audio=out/'original-score.wav';score(args.duration,audio)
    dest=out/'jdlens-commercial-style.zh-CN.mp4'
    command=[args.ffmpeg,'-hide_banner','-loglevel','warning','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(args.fps),'-i','pipe:0','-i',str(audio),'-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-t',str(args.duration),str(dest)]
    count=round(args.duration*args.fps)
    with (out/'encode.log').open('wb') as log:
        encoder=subprocess.Popen(command,stdin=subprocess.PIPE,stdout=subprocess.DEVNULL,stderr=log)
        try:
            for n in range(count):
                picture=frame(n/args.fps);encoder.stdin.write(picture.tobytes())
                if n in {0,round(2.5*args.fps),round(7.8*args.fps),round(12.8*args.fps),count-1}:picture.save(out/f'frame-{n:04}.png')
                if n%args.fps==0:print(json.dumps({'renderedSeconds':n/args.fps,'of':args.duration}),flush=True)
            encoder.stdin.close();code=encoder.wait(timeout=60)
            if code:raise RuntimeError('Encoding failed')
        except BaseException:encoder.kill();encoder.wait();raise
    receipt={'kind':'STYLE ANCHOR / NOT FULL PROMOTIONAL FILM','duration':args.duration,'fps':args.fps,'size':[W,H],'frames':count,'video':str(dest),'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'originalMusic':True,'syntheticContentOnly':True,'tokens':TOKENS,'sourceSha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),'approval':'warm-white theme explicitly selected by user; first-chapter aesthetic review pending'}
    (out/'render-receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(receipt,ensure_ascii=True))

if __name__=='__main__':main()
