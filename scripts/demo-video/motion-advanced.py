"""Perspective, curved paper and shared-content motion study for JDLens."""
from __future__ import annotations
import argparse
from functools import lru_cache
import hashlib
import importlib.util
import json
import math
from pathlib import Path
import subprocess
import wave
import numpy as np
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parents[2]
BASE_PATH=Path(__file__).with_name('motion-anchor.py')
spec=importlib.util.spec_from_file_location('motion_anchor',BASE_PATH)
B=importlib.util.module_from_spec(spec);spec.loader.exec_module(B)
W,H=B.W,B.H
F=2400.

def ease(x):return B.smooth(x)
def lerp(a,b,p):return tuple(B.mix(x,y,p) for x,y in zip(a,b))

def matrix(angles):
    ax,ay,az=np.radians(angles)
    rx=np.array([[1,0,0],[0,np.cos(ax),-np.sin(ax)],[0,np.sin(ax),np.cos(ax)]])
    ry=np.array([[np.cos(ay),0,np.sin(ay)],[0,1,0],[-np.sin(ay),0,np.cos(ay)]])
    rz=np.array([[np.cos(az),-np.sin(az),0],[np.sin(az),np.cos(az),0],[0,0,1]])
    return rz@ry@rx

def project(points,center,rotation):
    world=(matrix(rotation)@np.asarray(points).T).T+np.asarray(center)
    assert np.all(F-world[:,2]>300), 'Plane crossed camera'
    scale=F/(F-world[:,2])
    return np.column_stack(((world[:,0]-W/2)*scale+W/2,(world[:,1]-H/2)*scale+H/2))

def warp(canvas,texture,quad,opacity=1):
    if opacity<=0:return
    q=np.asarray(quad);lo=np.floor(q.min(axis=0)).astype(int)-2;hi=np.ceil(q.max(axis=0)).astype(int)+2
    width,height=hi-lo
    if width<2 or height<2:return
    if width>W*3 or height>H*3:raise ValueError('Unexpected projection bounds')
    dest=q-lo
    source=[(0,0),(texture.width,0),(texture.width,texture.height),(0,texture.height)]
    rows=[];values=[]
    for (x,y),(u,v) in zip(dest,source):
        rows.extend([[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]])
        values.extend([u,v])
    coeff=np.linalg.solve(np.asarray(rows),np.asarray(values))
    patch=texture.transform((int(width),int(height)),Image.Transform.PERSPECTIVE,tuple(coeff),Image.Resampling.BICUBIC)
    if opacity<.999:patch.putalpha(patch.getchannel('A').point(lambda v:round(v*opacity)))
    canvas.alpha_composite(patch,(int(lo[0]),int(lo[1])))

def plane(canvas,texture,center,scale=1,rotation=(0,0,0),opacity=1,bend=0):
    pw,ph=texture.width*scale,texture.height*scale
    if abs(bend)<.025:
        quad=project([(-pw/2,-ph/2,0),(pw/2,-ph/2,0),(pw/2,ph/2,0),(-pw/2,ph/2,0)],center,rotation)
        warp(canvas,texture,quad,opacity);return
    # A cylinder projected in strips keeps the same glyph texture through the peel.
    radius=pw/bend
    def surface(x,y):return (radius*math.sin(x/radius),y,radius*(math.cos(x/radius)-1))
    strips=10
    for i in range(strips):
        x0=max(0,math.floor(texture.width*i/strips)-1)
        x1=min(texture.width,math.ceil(texture.width*(i+1)/strips)+1)
        left=(x0-texture.width/2)*scale;right=(x1-texture.width/2)*scale
        quad=project([surface(left,-ph/2),surface(right,-ph/2),surface(right,ph/2),surface(left,ph/2)],center,rotation)
        warp(canvas,texture.crop((x0,0,x1,texture.height)),quad,opacity)

def kinetic(canvas,lines,t,start,end,x=150,y=302,size=96):
    leaving=ease((t-end)/.7)
    for row,value in enumerate(lines):
        layer=Image.new('RGBA',(1350,142),(0,0,0,0));cursor=0
        glyph_font=B.font('serif_cn',size);baseline=glyph_font.getmetrics()[0]+8
        for i,char in enumerate(value):
            p=ease((t-start-row*.11-i*.018)/.65)
            if p>0:
                ImageDraw.Draw(layer).text((cursor,baseline+98*(1-p)-128*leaving),char,font=glyph_font,fill=B.rgba('accent' if row==len(lines)-1 and len(lines)>2 else 'ink'),anchor='ls')
            cursor+=glyph_font.getlength(char)
        canvas.alpha_composite(layer,(round(x-55*leaving),round(y+row*126)))

def mother_pose(t):
    enter=ease((t-.3)/1.6);flatten=ease((t-4.25)/1.75);recede=ease((t-6.1)/2.6);returning=ease((t-11.1)/3.3)
    center=lerp((1360,595,-420),(1320,555,0),enter)
    center=lerp(center,(1240,565,310),flatten)
    center=lerp(center,(1640,560,-200),recede)
    center=lerp(center,(372,637,-60),returning)
    scale=B.mix(B.mix(.83,.95,flatten),.59,recede)
    scale=B.mix(scale,.43,returning)
    rot=lerp((-8,-18,7),(-3,10,0),flatten)
    rot=lerp(rot,(0,-7,0),recede);rot=lerp(rot,(0,0,0),returning)
    return center,scale,rot

def custom_pose(t):
    p=ease((t-11.65)/3.45)
    return lerp((1630,686,-500),(1420,596,0),p),B.mix(.78,.88,p),lerp((14,-43,-7),(0,0,0),p)

def row_center(parent,index):
    center,scale,rot=parent
    offset=np.array([0,(-160+137*index)*scale,0])
    return tuple(np.asarray(center)+matrix(rot)@offset)

@lru_cache(maxsize=2)
def custom_shell():
    shell=B.document('custom').copy()
    # This is an empty destination surface; all body glyphs arrive on the shared tiles.
    d=ImageDraw.Draw(shell);d.rectangle((106,243,610,808),fill=B.rgba('sheet'))
    for n in range(2):B.line(shell,[(116,64+197+n*137+114),(602,64+197+n*137+114)],width=1)
    return shell

def tile(index,shape,selection,arrival):
    canvas=Image.new('RGBA',(534,154),(0,0,0,0))
    d=ImageDraw.Draw(canvas)
    paper=np.array(B.rgba('sheet')[:3]);accent=np.array(B.rgba('accent_soft')[:3])
    color=tuple(np.round(paper+(accent-paper)*selection*shape).astype(int))+(255,)
    if shape:
        d.rounded_rectangle((0,0,533,153),radius=round(10*shape),fill=color,outline=B.rgba('accent' if selection>.4 else 'rule',255*shape),width=2)
    row=B.ROWS[index]
    B.text(canvas,row[0],24,32,23,'body_bold')
    B.text(canvas,row[1],24,75,20)
    B.text(canvas,row[2],24,110,18,color='muted')
    if arrival>.85 and shape>.4:
        B.check(canvas,508,43,selection,selection>.01)
    return canvas

def path(a,b,p,zlift=300,bias=0):
    a=np.array(a);b=np.array(b);u=1-p
    c=a+(b-a)*.30+np.array([bias,-70,zlift])
    d=a+(b-a)*.70+np.array([-bias,45,zlift*.7])
    return tuple(u**3*a+3*u*u*p*c+3*u*p*p*d+p**3*b)

def motion_frame(t):
    canvas=B.BG.copy()
    opening=1-ease((t-4.4)/.8)
    if opening>0:
        B.text(canvas,'JDLens',150,162,53,'brand',opacity=ease(t/.8)*opening)
        B.lens(canvas,402,191,.65,ease(t/.8)*opening)
        kinetic(canvas,['每一个机会，','都值得一份','适合的简历。'],t,.22,4.4)
        B.text(canvas,'真实经历，适合你的表达。',154,747,27,color='muted',opacity=ease((t-1.4)/.7)*opening)
        trace=ease((t-1.95)/.6)*(1-ease((t-4.1)/.6))
        if trace:B.line(canvas,[(151,697),(151+550*trace,697)],'accent',2)
    if t<6.2:
        flatten=ease((t-4.25)/1.75)
        for i in [2,1]:
            p=ease((t-.35-i*.13)/1.6)
            c=lerp((1410+32*i,630+28*i,-600-100*i),(1360+35*i,569+14*i,-110*i),p)
            c=lerp(c,mother_pose(t)[0],flatten)
            plane(canvas,B.document('plain'),c,.80,lerp((-8,12*i,-14+i*4),(0,0,0),flatten),p*(1-flatten)*.75)
    mp=mother_pose(t)
    plane(canvas,B.document('mother'),*mp[:2],rotation=mp[2],opacity=ease((t-.35)/.8))
    kinetic(canvas,['一份母版，','留住完整的你。'],t,4.95,6.7,y=348,size=90)
    kinetic(canvas,['经历，按需组合。'],t,6.7,11.3,y=154,size=96)
    kinetic(canvas,['生成。然后，自动保存。'],t,12.3,30,y=153,size=83)
    if t>7.4 and t<11.1:
        B.text(canvas,'你的经历，由你来选。',151,315,27,color='muted',opacity=ease((t-7.4)/.65)*(1-ease((t-10.7)/.5)))
    if t>11.65:
        cp=custom_pose(t)
        plane(canvas,custom_shell(),*cp[:2],rotation=cp[2],opacity=ease((t-11.65)/.7))
    draw=[]
    for i in range(4):
        start=6.10+i*.17
        arrival=ease((t-start)/2.22)
        if t<start:continue
        source_parent=mother_pose(start);source=row_center(source_parent,i)
        dest=((500 if i%2==0 else 1110),(500 if i<2 else 757),60)
        c=path(source,dest,arrival,330,85 if i%2==0 else -50)
        scale=B.mix(source_parent[1],1.01,arrival)
        roll=lerp(source_parent[2],(0,0,0),arrival)
        roll=tuple(np.asarray(roll)+np.array([-18,42*(1 if i%2 else -1),-8])*math.sin(math.pi*arrival))
        bend=1.25*math.sin(math.pi*arrival)
        selected_at={0:8.8,2:9.23,3:9.66}.get(i,100)
        selection=ease((t-selected_at)/.28)
        outgoing=ease((t-(11.10+i*.15))/3.9)
        shape=arrival
        opacity=1
        if outgoing:
            if i==1:
                target=row_center(mother_pose(15.7),1);target_scale=mother_pose(15.7)[1]
                opacity=1-ease((outgoing-.78)/.22)
            else:
                slot={0:0,2:1,3:2}[i]
                target=row_center(custom_pose(15.7),slot);target_scale=custom_pose(15.7)[1]
            c=path(c,target,outgoing,400,-100 if i==0 else 100)
            scale=B.mix(scale,target_scale,outgoing)
            roll=lerp(roll,(0,0,0),outgoing)
            roll=tuple(np.asarray(roll)+np.array([9,38,-7])*math.sin(math.pi*outgoing))
            bend=1.10*math.sin(math.pi*outgoing)
            shape*=1-ease((outgoing-.73)/.27)
        texture=tile(i,shape,selection,arrival)
        draw.append((c[2],texture,c,scale,roll,opacity,bend))
    for _,texture,c,scale,rot,opacity,bend in sorted(draw,key=lambda item:item[0]):
        plane(canvas,texture,c,scale,rot,opacity,bend)
    if t>15.25:
        end=ease((t-15.25)/.8)
        B.text(canvas,'母版保持原样',254,868,25,color='muted',opacity=end)
        B.text(canvas,'技术研发 · 投递版',1205,992,28,color='accent',opacity=end)
        B.check(canvas,1633,221,end)
        B.text(canvas,'已自动保存',1455,205,24,color='accent',opacity=end)
    return canvas.convert('RGB')

def soundtrack(out,duration):
    B.score(duration,out)
    with wave.open(str(out),'rb') as w:audio=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32767
    sr=48000;rng=np.random.default_rng(17)
    for start in [6.15,11.15]:
        n=round(.7*sr);u=np.arange(n)/sr
        noise=np.convolve(rng.normal(0,1,n),np.ones(35)/35,'same')
        sound=.07*noise*np.sin(np.linspace(0,np.pi,n))**2
        a=round(start*sr);audio[a:a+n]+=sound
    for start,freq in [(8.8,880),(9.23,1046.5),(9.66,1174.7),(15.4,1318.5)]:
        n=round(.4*sr);u=np.arange(n)/sr
        sound=.027*np.sin(2*np.pi*freq*u)*(1-np.exp(-u*75))*np.exp(-u*12)
        a=round(start*sr);audio[a:a+n]+=sound
    audio=np.clip(audio*1.10,-.9,.9)
    with wave.open(str(out),'wb') as w:w.setparams((1,2,sr,0,'NONE','not compressed'));w.writeframes(np.round(audio*32767).astype('<i2').tobytes())

def main():
    p=argparse.ArgumentParser();p.add_argument('--out',required=True);p.add_argument('--ffmpeg',required=True);p.add_argument('--fps',type=int,default=60);p.add_argument('--duration',type=float,default=18);args=p.parse_args()
    if args.fps not in (30,60) or args.duration!=18:raise ValueError('18-second motion study only')
    out=(ROOT/args.out).resolve()
    if not out.is_relative_to((ROOT/'temp/release-demo-zh').resolve()) or out.exists():raise ValueError('Fresh owned output required')
    out.mkdir(parents=True);audio=out/'original-score.wav';soundtrack(audio,args.duration)
    video=out/'jdlens-advanced-motion.zh-CN.mp4'
    command=[args.ffmpeg,'-hide_banner','-loglevel','warning','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(args.fps),'-i','pipe:0','-i',str(audio),'-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-t','18',str(video)]
    with (out/'encode.log').open('wb') as log:
        encoder=subprocess.Popen(command,stdin=subprocess.PIPE,stdout=subprocess.DEVNULL,stderr=log)
        try:
            for n in range(round(args.duration*args.fps)):
                t=n/args.fps;picture=motion_frame(t);encoder.stdin.write(picture.tobytes())
                if n%args.fps==0:print(json.dumps({'renderedSeconds':t,'of':18,'fps':args.fps}),flush=True)
            encoder.stdin.close();code=encoder.wait(timeout=60)
            if code:raise RuntimeError('Encoding failed')
        except BaseException:encoder.kill();encoder.wait();raise
    receipt={'kind':'ADVANCED STYLE ANCHOR / NOT FULL FILM','video':str(video),'videoSha256':hashlib.sha256(video.read_bytes()).hexdigest(),'sourceSha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),'baseSourceSha256':hashlib.sha256(BASE_PATH.read_bytes()).hexdigest(),'durationSeconds':18,'fps':args.fps,'size':[W,H],'frames':round(18*args.fps),'motion':['3D perspective projection','cylindrical paper-strip mesh','shared row glyphs reflow into destination','per-character mask reveal'],'syntheticOnly':True,'userAestheticAccepted':False}
    (out/'render-receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(receipt))

if __name__=='__main__':main()
