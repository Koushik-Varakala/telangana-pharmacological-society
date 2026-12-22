import Image from 'next/image';
import {PageIntro} from '@/components/page-intro';
import {objectives} from '@/lib/content';

export const metadata={title:'About the Society',description:'Learn about the Telangana Pharmacological Society, its purpose, mission, vision and nine aims and objectives.',alternates:{canonical:'/about'}};

export default function AboutPage(){
  return <>
    <PageIntro eyebrow="About the Society" title="Advancing Pharmacology Across Telangana." description="A professional community for those who study, teach and advance the science of pharmacology and therapeutics."/>
    <section className="about-feature"><div className="about-image"><Image src="/images/pharmacology-fieldnote.svg" alt="Pharmacology field note illustrating a medicine, receptor interaction and dose-response curve" fill priority sizes="(max-width: 800px) 100vw, 70vw"/></div><aside className="about-index"><span className="eyebrow">On this page</span><a href="#introduction">Who we are</a><a href="#mission">Vision & mission</a><a href="#priorities">Our priorities</a><div className="index-note">Science, education and better health across Telangana.</div></aside></section>
    <section className="section" id="introduction"><div className="wrap editorial"><div><span className="eyebrow">Who we are</span><h2>Pharmacology connects discovery to care.</h2></div><div><p>The Telangana Pharmacological Society is a professional community focused on pharmacology research, therapeutic practice and medical education.</p><p>It brings together people who study, teach and advance pharmacology, supporting the exchange of knowledge across academic and healthcare settings.</p></div></div></section>
    <section className="mission-band" id="mission"><div className="wrap mission-grid"><article><span className="eyebrow eyebrow-light">Our vision</span><h2>A stronger pharmacology community contributing to better health.</h2></article><article><span className="eyebrow eyebrow-light">Our mission</span><h2>Support research, learning and the thoughtful use of medicines.</h2></article></div></section>
    <section className="section section-tint" id="priorities"><div className="wrap"><div className="section-heading"><div><span className="eyebrow">Our shared priorities</span><h2>Aims & objectives</h2></div><span className="section-index">09 OBJECTIVES</span></div><ol className="objective-cards">{objectives.map((item,index)=><li key={item}><span>{String(index+1).padStart(2,'0')}</span><p>{item}</p></li>)}</ol></div></section>
    <section className="section"><div className="wrap formation-grid"><div><span className="eyebrow">Society registration</span><h2>Registered in Telangana.</h2></div><div><p>The Telangana Pharmacological Society is registered under the Telangana Societies Registration Act, 2001.</p><span className="formation-date">REGISTRATION NO. 267 OF 2026</span></div></div></section>
  </>;
}
