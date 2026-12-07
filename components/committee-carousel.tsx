'use client';

import {useCallback, useEffect, useRef, useState} from 'react';

type CommitteeMember={id:string;name:string;role:string;photoUrl:string};

export function CommitteeCarousel({members}:{members:CommitteeMember[]}){
  const track=useRef<HTMLDivElement>(null);
  const [paused,setPaused]=useState(false);
  const [interacting,setInteracting]=useState(false);

  const move=useCallback((direction:1|-1)=>{
    const element=track.current;
    if(!element)return;
    const card=element.querySelector<HTMLElement>('.committee-slide');
    const distance=card?card.offsetWidth+14:element.clientWidth*.75;
    const atEnd=element.scrollLeft+element.clientWidth>=element.scrollWidth-8;
    const atStart=element.scrollLeft<=8;
    const behavior=window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
    if(direction===1&&atEnd)element.scrollTo({left:0,behavior});
    else if(direction===-1&&atStart)element.scrollTo({left:element.scrollWidth,behavior});
    else element.scrollBy({left:distance*direction,behavior});
  },[]);

  useEffect(()=>{
    const element=track.current;
    if(!element||members.length<2)return;
    const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
    if(reducedMotion.matches)return;
    const timer=window.setInterval(()=>{
      if(!paused&&!interacting)move(1);
    },4800);
    return ()=>window.clearInterval(timer);
  },[members.length,paused,interacting,move]);

  return <section className="committee-ribbon" aria-label="Elected committee">
    <div className="wrap committee-ribbon-inner">
      <div className="committee-ribbon-heading">
        <span className="eyebrow">Society leadership</span>
        <h2>Meet the elected committee</h2>
        <a href="/executive-committee">View all <span aria-hidden="true">→</span></a>
      </div>
      <div className="committee-carousel" onMouseEnter={()=>setInteracting(true)} onMouseLeave={()=>setInteracting(false)} onFocusCapture={()=>setInteracting(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setInteracting(false)}}>
        <div className="committee-track" ref={track} role="list" aria-label="Elected committee members">
          {members.map((member,index)=><a className="committee-slide" role="listitem" href="/executive-committee" key={member.id} aria-label={`${member.name}, ${member.role}`}>
            {member.photoUrl?<img src={member.photoUrl} alt="" loading={index<3?'eager':'lazy'}/>:<span className="committee-initials" aria-hidden="true">{member.name.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]).join('')}</span>}
            <span className="committee-person-copy"><strong>{member.name}</strong><small>{member.role}</small></span>
          </a>)}
        </div>
        {members.length>1&&<div className="committee-controls">
          <button type="button" onClick={()=>move(-1)} aria-label="Previous committee members">←</button>
          <button type="button" onClick={()=>setPaused(value=>!value)} aria-label={paused?'Resume automatic committee slideshow':'Pause automatic committee slideshow'}>{paused?'Play':'Pause'}</button>
          <button type="button" onClick={()=>move(1)} aria-label="Next committee members">→</button>
        </div>}
      </div>
    </div>
  </section>;
}
