"""Continuous paper, glyph and camera choreography after the approved anchor."""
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

import cv2
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
FOUNDATION = Path(__file__).with_name('commercial-film.py')
spec = importlib.util.spec_from_file_location('film_foundation', FOUNDATION)
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)
A, B, S = F.A, F.B, F.S
W, H = B.W, B.H
FPS, SECONDS = 60, 70
ANCHOR_SHA = F.ANCHOR_SHA
FOUNDATION_SHA = '3e6ac4a61f7c141d392599935a6a8845bc27efbe50b870138203d5af47b8f224'
CHAPTERS = [(0,18,'批准开场'), (18,24.5,'镜头进入原文'),
    (24.5,34,'同一文字交换方向重点'), (34,45,'岗位取景、事实、表达和采用'),
    (45,54,'纸张翻阅与命名'), (54,64,'折纸、记录轨迹与面试对话'),
    (64,70,'纸带收为取景字标')]


def opacity(t, start, end, enter=.7, leave=.6):
    return S((t-start)/enter)*(1-S((t-end)/leave))


@lru_cache(maxsize=128)
def words(value, size=56, color='ink', role='body'):
    width = math.ceil(B.font(role, size).getlength(value))+32
    height=sum(B.font(role,size).getmetrics())+20 if role=='brand' else size+34
    canvas = Image.new('RGBA', (width, height), (0,0,0,0))
    if role=='brand':
        ImageDraw.Draw(canvas).text((16,B.font(role,size).getmetrics()[0]+4),value,
            font=B.font(role,size),fill=B.rgba(color),anchor='ls')
    else:B.text(canvas, value, 16, 10, size, role, color)
    return canvas


def word_plane(canvas, value, center, scale=1, rotation=(0,0,0),
               color='ink', size=56, alpha=1, bend=0, role='body'):
    A.plane(canvas, words(value,size,color,role), center, scale,
            rotation=rotation, opacity=alpha, bend=bend)


@lru_cache(maxsize=8)
def paper(width=1280, height=340):
    canvas = F.surface(width,height)
    return canvas


def caption(canvas, value, t, start, end, x=150, y=150, size=88):
    F.kinetic(canvas,[value],t,start,end,x=x,y=y,size=size)


def mother(canvas, t, alpha=1):
    p = S((t-18)/4.5)
    center = A.lerp((372,637,-60),(166,755,-120),p)
    scale = B.mix(.43,.22,p)
    A.plane(canvas,B.document('mother'),center,scale,opacity=alpha)
    if t<26 or t>=45:
        label_alpha=1-S((t-24.8)/.9) if t<26 else 1
        B.text(canvas,'母版保留',105,895,28,color='muted',opacity=p*alpha*label_alpha)


def opening_tail(t):
    canvas=B.BG.copy();p=S((t-18)/3.2)
    mother(canvas,t)
    cp=(A.lerp((1420,596,0),(1330,600,35),p),B.mix(.88,.94,p),(0,0,0))
    peel=S((t-20.3)/3.3)
    A.plane(canvas,A.custom_shell(),cp[0],cp[1],opacity=1-peel)
    for index,slot in [(0,0),(2,1),(3,2)]:
        if index!=0:
            A.plane(canvas,A.tile(index,0,0,1),A.row_center(cp,slot),cp[1],opacity=1-peel)
    start=A.row_center(cp,0)
    center=A.path(start,(970,665,80),peel,390,-80)
    scale=B.mix(cp[1],2.18,peel)
    A.plane(canvas,A.tile(0,peel,0,1),center,scale,
            rotation=(9*math.sin(math.pi*peel),-31*math.sin(math.pi*peel),-4*peel),
            bend=1.1*math.sin(math.pi*peel))
    caption(canvas,'生成。然后，自动保存。',t,12.3,18.3,y=153,size=83)
    caption(canvas,'原文，就能生成。',t,19.2,24.2)
    B.text(canvas,'无需 JD，方向和 AI 都可以跳过。',150,948,32,color='muted',
           opacity=opacity(t,21.7,24.2))
    alpha=1-S((t-18.7)/.7)
    B.text(canvas,'已自动保存',1455,205,24,color='accent',opacity=alpha)
    B.text(canvas,'技术研发 · 投递版',1205,992,28,color='accent',opacity=alpha)
    B.text(canvas,'母版保持原样',254,868,25,color='muted',opacity=alpha)
    return canvas


def orbital_arc(canvas, progress, center=(990,651), alpha=1):
    layer=Image.new('RGBA',canvas.size,(0,0,0,0))
    pts=[]
    for u in np.linspace(0,max(.001,progress),100):
        angle=-math.pi*.8+math.pi*1.7*u
        pts.append((center[0]+720*math.cos(angle),center[1]+280*math.sin(angle)))
    B.line(layer,pts,'accent',2,.55*alpha);canvas.alpha_composite(layer)


def direction_scene(t):
    canvas=B.BG.copy();mother(canvas,t)
    arrival=S((t-24.5)/1.2);switch=S((t-28.8)/2.5)
    tilt=B.mix(-4,3,switch)
    orbital_arc(canvas,S((t-25)/2.7))
    A.plane(canvas,paper(),(970,665,60),B.mix(.92,1,arrival),
            rotation=(0,B.mix(-7,7,switch),tilt),
            bend=.8*math.sin(math.pi*switch))
    caption(canvas,'同一段经历，换个重点。',t,24.7,33.7,size=84)
    arc=math.sin(math.pi*switch)
    a=(968-370*arc,B.mix(635,738,switch),95+65*arc)
    b=(968+370*arc,B.mix(746,609,switch),95+65*arc)
    grow=B.mix(.84,1,arrival)*(1-.13*arc)
    for value,center,scale,primary in [
        (B.ROWS[0][1],a,B.mix(1.10,.91,switch)*grow,1-switch),
        (B.ROWS[0][2],b,B.mix(.91,1.10,switch)*grow,switch)]:
        roll=(0,22*math.sin(math.pi*switch),tilt)
        word_plane(canvas,value,center,scale,roll,color='ink',size=58)
        word_plane(canvas,value,center,scale,roll,color='accent',size=58,alpha=primary)
    angle=B.mix(-.70,math.pi-.70,switch)
    point=(990+710*math.cos(angle),651+282*math.sin(angle))
    B.lens(canvas,*point,.95,arrival)
    B.text(canvas,'技术研发' if switch<.5 else '销售商务',point[0]-65,point[1]-63,
           34,color='accent',opacity=arrival)
    B.text(canvas,'方向与 AI，可选。',150,290,34,
           color='muted',opacity=opacity(t,26.2,33.7))
    B.text(canvas,'事实保持，由你核对。',150,338,32,
           color='muted',opacity=opacity(t,26.2,33.7))
    return canvas


def direction_intro(t):
    # Keep the same two facts visible while their card opens into a direction strip.
    canvas=B.BG.copy();mother(canvas,t);p=S((t-23.6)/2.1)
    old_center=(970,665,80);old_rotation=(0,0,-4);old_scale=2.18
    old_quad=A.project([(-534*old_scale/2,-154*old_scale/2,0),
        (534*old_scale/2,-154*old_scale/2,0),(534*old_scale/2,154*old_scale/2,0),
        (-534*old_scale/2,154*old_scale/2,0)],old_center,old_rotation)
    new_quad=A.project([(-640,-170,0),(640,-170,0),(640,170,0),(-640,170,0)],
        (970,665,60),(0,-7,-4))
    quad=old_quad*(1-p)+new_quad*p
    A.warp(canvas,paper(),quad)
    metadata=A.tile(0,1,0,1).copy()
    ImageDraw.Draw(metadata).rectangle((21,72,493,147),fill=B.rgba('sheet'))
    A.warp(canvas,metadata,quad,1-S(p/.4))
    for index,(value,old_size,old_y,destination,end_scale) in enumerate([
        (B.ROWS[0][1],20,75,(968,635,95),1.10),
        (B.ROWS[0][2],18,110,(968,746,95),.91)]):
        texture=words(value,58);ratio=old_size/58
        local=((24+(texture.width/2-16)*ratio-267)*old_scale,
               (old_y+(texture.height/2-10)*ratio-77)*old_scale,0)
        start=tuple(np.asarray(old_center)+A.matrix(old_rotation)@np.asarray(local))
        center=A.path(start,destination,p,75)
        scale=B.mix(ratio*old_scale,end_scale,p)
        rotation=(0,8*math.sin(math.pi*p),-4)
        word_plane(canvas,value,center,scale,rotation,size=58,
                   color='ink' if index==0 else 'muted')
        word_plane(canvas,value,center,scale,rotation,size=58,
                   color='accent' if index==0 else 'ink',alpha=p)
    caption(canvas,'原文，就能生成。',t,19.2,24.2)
    caption(canvas,'同一段经历，换个重点。',t,24.7,33.7,size=84)
    B.text(canvas,'无需 JD，方向和 AI 都可以跳过。',150,948,32,color='muted',
           opacity=opacity(t,21.7,24.2))
    orbital_arc(canvas,S((t-25)/2.7))
    arrival=S((t-24.5)/1.2);point=(990+710*math.cos(-.70),651+282*math.sin(-.70))
    B.lens(canvas,*point,.95,arrival)
    B.text(canvas,'技术研发',point[0]-65,point[1]-63,34,color='accent',opacity=arrival)
    return canvas


def lens_rect(canvas, box, amount=1):
    x,y,width,height=box;length=34
    layer=Image.new('RGBA',canvas.size,(0,0,0,0));d=ImageDraw.Draw(layer)
    for sx,sy in [(-1,-1),(1,-1),(-1,1),(1,1)]:
        cx=x+(width if sx==1 else 0);cy=y+(height if sy==1 else 0)
        d.line([(cx-sx*length*amount,cy),(cx,cy),(cx,cy-sy*length*amount)],
               fill=B.rgba('accent'),width=3)
    canvas.alpha_composite(layer)


def blended_words(old,new,progress,size=64):
    a=words(old,size);b=words(new,size)
    width=max(a.width,b.width);height=max(a.height,b.height)
    canvas=Image.new('RGBA',(width,height),(0,0,0,0))
    canvas.alpha_composite(a,((width-a.width)//2,round(-120*progress)))
    canvas.alpha_composite(b,((width-b.width)//2,round(120*(1-progress))))
    return canvas


def jd_scene(t, bridge=False):
    canvas=B.BG.copy();mother(canvas,t)
    enter=S((t-34)/1.35);seek=S((t-35.1)/2.3);rewrite=S((t-39)/2.7)
    if bridge:
        leave=S((t-33.3)/1.25)
        orbital_arc(canvas,1,alpha=1-leave)
        caption(canvas,'同一段经历，换个重点。',t,24.7,33.7,size=84)
        for value,y in [('方向与 AI，可选。',290),('事实保持，由你核对。',338)]:
            B.text(canvas,value,150,y,34 if y==290 else 32,color='muted',
                   opacity=opacity(t,26.2,33.7))
    caption(canvas,'从 JD，找到依据。',t,34.1,44.8,size=90)
    A.plane(canvas,paper(),(970,665,60),1,rotation=(0,7*(1-enter),3*(1-enter)),
            bend=.8*math.sin(math.pi*rewrite))
    B.text(canvas,'项目经历',430,535,32,color='muted',opacity=enter*(1-rewrite))
    for value,y,delay in [('需求沟通',370,34.1),('文档协作',445,34.6)]:
        p=S((t-delay)/1.45)
        center=A.path((1770,y+120,-250),(1380,y,40),p,130)
        departure=S((t-37.3)/1.1)
        center=A.path(center,(1080,620,130),departure,90)
        word_plane(canvas,value,center,B.mix(.88,1,p),rotation=(0,-30*(1-p),0),
                   color='accent',size=42,alpha=p*(1-departure))
    source_box=(1130,316,540,178);target_box=(400,525,1160,285)
    box=A.lerp(source_box,target_box,seek)
    if bridge:
        marker=(990+710*math.cos(math.pi-.70),651+282*math.sin(math.pi-.70))
        travel=S((t-33.3)/1.7)
        box=A.lerp((marker[0]-21*.95,marker[1]-21*.95,42*.95,42*.95),source_box,travel)
        lens_rect(canvas,box,B.mix(9*.95/34,S((t-34.4)/.75),travel))
        B.text(canvas,'销售商务',marker[0]-65,marker[1]-63,34,color='accent',opacity=1-leave)
        for value,center,scale,color in [(B.ROWS[0][1],(968,738,95),.91,'ink'),
                                        (B.ROWS[0][2],(968,609,95),1.10,'accent')]:
            center=A.path(center,(420,410,-190),leave,110)
            word_plane(canvas,value,center,scale*(1-.35*leave),rotation=(0,0,3),
                       color=color,size=58,alpha=1-leave)
    else:
        lens_rect(canvas,box,S((t-34.4)/.75)*(1-S((t-43)/1)))
    rise=S((t-39)/1.25)
    positions=[(B.mix(623,977,rewrite),B.mix(668,608,rise),90+90*math.sin(math.pi*rewrite)),
               (B.mix(1117,977,rewrite),B.mix(668,730,rise),90+90*math.sin(math.pi*rewrite))]
    for index,(old,new) in enumerate([('记录需求，','记录项目需求，'),
                                     ('维护项目文档','并维护相关文档。')]):
        texture=blended_words(old,new,rewrite)
        center=positions[index];scale=1;alpha=1
        if bridge:
            arrive=S((t-33.75)/1.25)
            center=A.path((166,755,-120),center,arrive,100,90)
            scale=B.mix(.16,1,arrive);alpha=arrive
        A.plane(canvas,texture,center,scale,opacity=alpha,
                rotation=(0,19*math.sin(math.pi*rewrite),-2*math.sin(math.pi*rewrite)),
                bend=.6*math.sin(math.pi*rewrite))
    B.text(canvas,'原文证据' if rewrite<.5 else '表达建议',430,478,32,
           color='accent',opacity=enter)
    line=S((t-37.5)/1.15)
    if line:
        B.line(canvas,[(418,789),(418+1060*line,789)],'accent',2,1-rewrite)
    confirm=S((t-42.2)/.65)
    if confirm:
        B.check(canvas,1620,582,confirm)
        B.text(canvas,'核对后，已采纳',1325,896,32,color='accent',opacity=confirm)
    B.text(canvas,'看证据。核对。再采用。',150,305,32,color='muted',
           opacity=opacity(t,37.7,44.8))
    return canvas


@lru_cache(maxsize=64)
def version(kind,name):
    canvas=F.named_document(kind,name).copy()
    if kind=='product':
        ImageDraw.Draw(canvas).rectangle((113,470,605,503),fill=B.rgba('sheet'))
        B.text(canvas,'记录项目需求，并维护相关文档。',116,476,18,color='muted')
    return canvas


def version_pose(kind,t):
    if kind=='tech':
        p=S((t-45)/1.8);back=S((t-47.4)/3.5)
        center=A.path((970,665,80),(1100,610,90),p,160)
        center=A.path(center,(495,690,-330),back,310,-210)
        return center,B.mix(B.mix(.78,.88,p),.46,back),(0,-28*back,-4*back),p
    if kind=='sales':
        p=S((t-47.6)/1.95);back=S((t-50.4)/2.8)
        center=A.path((1810,760,-500),(1150,610,100),p,390,-110)
        center=A.path(center,(920,690,-190),back,240,-180)
        return center,B.mix(B.mix(.56,.88,p),.60,back),(9*(1-p),-35*(1-p)-18*back,5*(1-p)),p
    p=S((t-50.7)/2.1)
    center=A.path((1790,750,-430),(1390,604,90),p,350,-100)
    return center,B.mix(.56,.83,p),(10*(1-p),-36*(1-p),5*(1-p)),p


def versions_scene(t):
    canvas=B.BG.copy();mother(canvas,t)
    morph=S((t-45)/1.8)
    if morph<1:
        A.plane(canvas,paper(),(970,665,60),1-morph*.4,
                rotation=(24*morph,-20*morph,3*morph),opacity=1-morph,
                bend=1.15*math.sin(math.pi*morph))
        for value,y in [('记录项目需求，',608),('并维护相关文档。',730)]:
            word_plane(canvas,value,(977, B.mix(y,650,morph),100),1-morph*.5,
                       alpha=1-morph,size=64)
    caption(canvas,'给它一个名字。',t,45.05,53.7,size=93)
    stack=[]
    for kind,name,start in [('tech','研发岗位',45),('sales','销售商务',47.6),
                             ('product','产品运营',50.7)]:
        if t<start:continue
        center,scale,rot,p=version_pose(kind,t)
        letters=min(len(name),max(0,math.floor((t-start-.35)*3.5)))
        stack.append((center[2],version(kind,name[:letters]),center,scale,rot,p))
    for _,texture,center,scale,rot,p in sorted(stack,key=lambda item:item[0]):
        A.plane(canvas,texture,center,scale,rotation=rot,opacity=p,
                bend=.8*math.sin(math.pi*p))
    current='研发岗位' if t<47.6 else ('销售商务' if t<50.7 else '产品运营')
    current_start=45 if t<47.6 else (47.6 if t<50.7 else 50.7)
    B.text(canvas,current,1020,954,38,color='accent',opacity=S((t-current_start-.8)/.6))
    B.text(canvas,'各自保存，母版不变。',150,966,31,color='muted',
           opacity=opacity(t,48.8,53.8))
    return canvas


@lru_cache(maxsize=2)
def envelope():
    canvas=F.surface(600,380);d=ImageDraw.Draw(canvas)
    d.polygon([(2,2),(300,218),(598,2)],fill=B.rgba('accent_soft'))
    d.line([(3,3),(300,218),(597,3)],fill=B.rgba('rule'),width=2)
    d.line([(3,377),(214,167)],fill=B.rgba('rule'),width=2)
    d.line([(597,377),(386,167)],fill=B.rgba('rule'),width=2)
    B.text(canvas,'PDF',231,272,44,'brand',color='accent')
    return canvas


def record_point(progress):
    return A.path((790,663,100),(1420,555,90),progress,40,290)


def record_path(canvas,progress):
    if progress<=0:return
    layer=Image.new('RGBA',canvas.size,(0,0,0,0))
    points=[record_point(u)[:2] for u in np.linspace(0,progress,110)]
    B.line(layer,points,'accent',3);canvas.alpha_composite(layer)


@lru_cache(maxsize=2)
def speech():
    canvas=Image.new('RGBA',(980,405),(0,0,0,0));d=ImageDraw.Draw(canvas)
    d.rounded_rectangle((2,2,977,365),radius=9,fill=B.rgba('sheet'),outline=B.rgba('rule'),width=2)
    d.polygon([(765,361),(817,402),(842,361)],fill=B.rgba('sheet'))
    d.line([(765,363),(817,402),(842,363)],fill=B.rgba('rule'),width=2)
    return canvas


def journey_scene(t):
    canvas=B.BG.copy();fold=S((t-54)/2.6);travel=S((t-57)/3.2);dialog=S((t-60.2)/2.0)
    if t<57:
        center=A.path((1390,604,90),(790,663,100),fold,240,-180)
        A.plane(canvas,version('product','产品运营'),center,B.mix(.83,.54,fold),
                rotation=(73*fold,-8*fold,-4*fold),opacity=1-S((fold-.62)/.38),
                bend=.85*math.sin(math.pi*fold))
        A.plane(canvas,envelope(),center,B.mix(.82,1,fold),
                rotation=(0,-12*(1-fold),-4*(1-fold)),opacity=S((fold-.22)/.5),
                bend=.6*math.sin(math.pi*fold))
        caption(canvas,'导出，然后继续前进。',t,54.1,57.4,size=85)
    else:
        record_path(canvas,travel)
        center=record_point(travel)
        center=A.path(center,(1050,618,60),dialog,190,-120)
        A.plane(canvas,envelope(),center,1-dialog*.15,
                rotation=(12*math.sin(math.pi*travel),-24*math.sin(math.pi*travel),-5*travel),
                opacity=1-dialog,bend=.7*math.sin(math.pi*travel))
        for u,value,start in [(0,'已投递',57.1),(.55,'跟进',58.55),(1,'面试准备',60.2)]:
            p=S((t-start)/.6)
            point=record_point(u)
            if p:
                B.lens(canvas,*point[:2],.75,p*(1-dialog))
                B.text(canvas,value,point[0]-50,point[1]+260,31,color='accent',opacity=p*(1-dialog))
        caption(canvas,'投递后，记录每一步。',t,57.35,60.35,size=85)
    if dialog:
        center=A.lerp(record_point(1),(1050,618,60),dialog)
        A.plane(canvas,speech(),center,B.mix(.6,1.15,dialog),
                rotation=(15*(1-dialog),-33*(1-dialog),-5*(1-dialog)),opacity=dialog,
                bend=1.0*math.sin(math.pi*dialog))
        caption(canvas,'把经历，讲给下一次机会。',t,60.7,63.8,size=82)
        word_plane(canvas,'如何介绍你的项目？',(1050,598,90),1.08,
                   size=62,alpha=S((t-61.7)/.7))
        B.text(canvas,'练习回答，查看反馈。',814,817,36,color='accent',
               opacity=S((t-62.2)/.6))
    return canvas


def outro(t):
    canvas=B.BG.copy();gather=S((t-64)/1.5)
    center=A.path((1050,618,60),(1260,355,50),gather,180,-120)
    closing=speech().copy()
    value='如何介绍你的项目？';x=(closing.width-B.font('body',62).getlength(value))/2
    B.text(closing,value,x,152,62)
    A.plane(canvas,closing,center,B.mix(1.15,.035,gather),
            rotation=(19*gather,-48*gather,10*gather),opacity=1-gather,
            bend=1.1*math.sin(math.pi*gather))
    mark=S((t-64.5)/1.2)
    B.lens(canvas,1260,355,B.mix(2.3,1.4,mark),mark)
    name='JDLens';font=B.font('brand',100);tracking=B.mix(26,0,S((t-64.6)/1.15))
    total=font.getlength(name)+(len(name)-1)*tracking;cursor=(W-total)/2
    for i,char in enumerate(name):
        p=S((t-64.6-i*.055)/.8)
        word_plane(canvas,char,(cursor+font.getlength(char)/2,347+65*(1-p),60),
                   rotation=(0,42*(1-p),0),size=100,role='brand',alpha=p)
        cursor+=font.getlength(char)+tracking
    for i,(value,start) in enumerate([('真实的经历。',65.7),('适合你的表达。',66.2)]):
        x=(W-B.font('serif_cn',84).getlength(value))/2
        caption(canvas,value,t,start,90,x=x,y=459+i*121,size=84)
    B.text(canvas,'从你的第一份母版开始。',767,826,32,color='accent',
           opacity=S((t-67.1)/.65))
    return canvas


def frame(t):
    if t<18:return A.motion_frame(t)
    if 23.6<=t<25.7:canvas=direction_intro(t)
    elif 33.3<=t<35:canvas=jd_scene(t,bridge=True)
    elif t<24.5:canvas=opening_tail(t)
    elif t<34:canvas=direction_scene(t)
    elif t<45:canvas=jd_scene(t)
    elif t<54:canvas=versions_scene(t)
    elif t<64:canvas=journey_scene(t)
    else:canvas=outro(t)
    return canvas.convert('RGB')


def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def soundtrack(out):
    F.soundtrack(out)
    with wave.open(str(out),'rb') as w:
        sr=w.getframerate();audio=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32767
    rng=np.random.default_rng(103)
    for start in [20.3,24.5,28.8,34.2,39,45,47.6,50.7,54.3,57,60.2,64]:
        n=round(.65*sr);noise=np.convolve(rng.normal(0,1,n),np.ones(39)/39,'same')
        a=round(start*sr);audio[a:a+n]+=.028*noise*np.sin(np.linspace(0,np.pi,n))**2
    assert np.max(np.abs(audio))<.9
    with wave.open(str(out),'wb') as w:
        w.setparams((1,2,sr,0,'NONE','not compressed'))
        w.writeframes(np.round(audio*32767).astype('<i2').tobytes())


def main():
    p=argparse.ArgumentParser();p.add_argument('--out',required=True)
    p.add_argument('--ffmpeg',required=True);p.add_argument('--anchor',required=True)
    args=p.parse_args();out=(ROOT/args.out).resolve();anchor=Path(args.anchor).resolve()
    if out.exists() or not out.is_relative_to((ROOT/'temp/release-demo-zh').resolve()):
        raise ValueError('Fresh owned output required')
    sources={'sourceSha256':sha(__file__),'foundationSourceSha256':sha(FOUNDATION),
        'advancedSourceSha256':sha(F.ADVANCED_PATH),'baseSourceSha256':sha(A.BASE_PATH)}
    if (sources['foundationSourceSha256']!=FOUNDATION_SHA or
        sources['advancedSourceSha256']!=F.ADVANCED_SHA or sources['baseSourceSha256']!=F.BASE_SHA or
        sha(anchor)!=ANCHOR_SHA):raise ValueError('Frozen foundation or approved anchor changed')
    out.mkdir(parents=True);audio=out/'original-cinematic-score.wav';soundtrack(audio)
    video=out/'jdlens-cinematic.zh-CN.mp4'
    command=[args.ffmpeg,'-hide_banner','-loglevel','warning','-f','rawvideo',
        '-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),
        '-i','pipe:0','-i',str(audio),'-map','0:v:0','-map','1:a:0','-c:v','libx264',
        '-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k',
        '-movflags','+faststart','-t',str(SECONDS),str(video)]
    capture=cv2.VideoCapture(str(anchor))
    assert int(capture.get(cv2.CAP_PROP_FRAME_COUNT))==1080
    with (out/'encode.log').open('wb') as log:
        encoder=subprocess.Popen(command,stdin=subprocess.PIPE,stdout=subprocess.DEVNULL,stderr=log)
        try:
            for n in range(FPS*SECONDS):
                t=n/FPS
                if n<1080:
                    ok,pixels=capture.read();assert ok
                    picture=Image.fromarray(cv2.cvtColor(pixels,cv2.COLOR_BGR2RGB))
                else:picture=frame(t)
                encoder.stdin.write(picture.tobytes())
                if n%FPS==0:print(json.dumps({'renderedSeconds':t,'of':SECONDS}),flush=True)
            encoder.stdin.close();code=encoder.wait(timeout=60)
            if code:raise RuntimeError('Encoding failed')
        except BaseException:encoder.kill();encoder.wait();raise
        finally:capture.release()
    if sources['sourceSha256']!=sha(__file__):raise ValueError('Source changed during encode')
    receipt=dict(kind='FULL CINEMATIC REVISION / SYNTHETIC PRODUCT ILLUSTRATION',
        **sources,video=str(video),videoSha256=sha(video),durationSeconds=SECONDS,
        fps=FPS,frames=FPS*SECONDS,size=[W,H],chapters=CHAPTERS,
        approvedAnchorSha256=ANCHOR_SHA,approvedAnchorFramesReused=1080,
        motion=['paragraph peel and camera approach','same glyphs reorder along arcs',
            'moving evidence lens and phrase reflow','depth carousel and naming',
            'paper folding envelope and record trajectory','envelope opens to dialogue',
            'dialogue folds into lens wordmark'],syntheticContentOnly=True,
        finalFilmHumanReviewPending=True,narration=False)
    (out/'render-receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(receipt,ensure_ascii=True),flush=True)


if __name__=='__main__':main()
