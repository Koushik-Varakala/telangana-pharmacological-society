'use client';

import Image from 'next/image';
import {useEffect, useState} from 'react';

export type HomeGallerySlide={id:string;src:string;caption:string|null;albumTitle:string};

export function HomeGalleryCarousel({slides}:{slides:HomeGallerySlide[]}){
  const [active,setActive]=useState(0);
  const [playing,setPlaying]=useState(true);
  const [hovered,setHovered]=useState(false);

  useEffect(()=>{
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){setPlaying(false);return}
    if(!playing||hovered||slides.length<2)return;
    const timer=window.setInterval(()=>setActive(index=>(index+1)%slides.length),5200);
    return ()=>window.clearInterval(timer);
  },[playing,hovered,slides.length]);

  const move=(direction:number)=>setActive(index=>(index+direction+slides.length)%slides.length);
  const slide=slides[active];

  return <div className="hero-visual home-gallery-visual" onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)}>
    {slide?<Image key={slide.id} className="home-gallery-image" src={slide.src} alt={slide.caption||`Photo from ${slide.albumTitle}`} fill unoptimized priority sizes="(max-width: 800px) 100vw, 55vw"/>:<div className="home-gallery-empty"><span className="eyebrow">Telangana Pharmacological Society</span><strong>Society moments</strong><p>Explore the Society’s events and programmes in the gallery.</p><a href="/gallery">Visit the gallery →</a></div>}
    {slides.length>1&&<div className="home-gallery-controls" aria-label="Homepage gallery carousel controls">
      <button type="button" onClick={()=>move(-1)} aria-label="Previous gallery photo">←</button>
      <div className="home-gallery-position" aria-live="polite">{String(active+1).padStart(2,'0')} <span>/</span> {String(slides.length).padStart(2,'0')}</div>
      <button type="button" onClick={()=>setPlaying(value=>!value)} aria-label={playing?'Pause photo carousel':'Play photo carousel'}>{playing?'Ⅱ':'▶'}</button>
      <button type="button" onClick={()=>move(1)} aria-label="Next gallery photo">→</button>
    </div>}
    {slides.length>1&&<div className="home-gallery-progress" aria-hidden="true"><span style={{width:`${((active+1)/slides.length)*100}%`}}/></div>}
  </div>;
}
