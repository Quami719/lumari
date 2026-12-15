import {useEffect,useState} from 'react';
import PublicSample from './PublicSample.jsx';
import './public-home.css';

function Arc(){return <span aria-hidden="true" className="public-arc"/>;}

export default function PublicHome(){
 const [theme,setTheme]=useState('dark');
 useEffect(()=>{
  const previous=document.documentElement.dataset.theme;
  document.documentElement.dataset.theme=theme;
  return()=>{
   if(previous)document.documentElement.dataset.theme=previous;
   else delete document.documentElement.dataset.theme;
  };
 },[theme]);

 return <div className="public-home">
  <a className="public-skip" href="#explore">Skip to the interactive sample</a>
  <header className="public-header">
   <a href="#" className="public-wordmark" aria-label="Lumari home"><Arc/><span>Lumari</span></a>
   <nav aria-label="Main navigation"><a className="public-philosophy-link" href="#philosophy">The philosophy</a><a className="public-open" href="?app=1">Open Lumari <span aria-hidden="true">↗</span></a></nav>
  </header>
  <main>
   <section className="public-hero">
    <p className="public-eyebrow">A quiet place for your curiosity</p>
    <h1>A constellation<br/>of you.</h1>
    <div className="public-hero-bottom"><p>A thought, an image, a corner of the internet.<br/>Keep what catches your attention. Give its connections room to emerge.</p><a className="public-primary" href="#explore">Explore a sample <span aria-hidden="true">↓</span></a></div>
   </section>
   <section className="public-explore" id="explore" aria-labelledby="public-explore-title">
    <div className="public-section-intro">
     <div><p className="public-eyebrow">Take a look around</p><h2 id="public-explore-title">One collection. Many ways to see.</h2></div>
     <button className="public-theme" aria-label={theme==='dark'?'Switch sample to Ink':'Switch sample to Night Sky'} onClick={()=>setTheme(t=>t==='dark'?'light':'dark')}>{theme==='dark'?'Night Sky':'Ink'} <span aria-hidden="true">◐</span></button>
    </div>
    <p className="public-explore-intro">To save something in Lumari, open Chart and choose Thought, Website, or Image. Try charting a thought below, then look for its Threads in the Atlas or find it in the Garden.</p>
    <PublicSample theme={theme}/>
    <div className="public-view-notes"><p><strong>Atlas</strong> lets you move through a living constellation of related Sparks.</p><p><strong>Garden</strong> fits the same Sparks into an organic, interlocking layout. Open Settings to compare layouts or adjust color in the Atlas.</p></div>
   </section>
   <section className="public-philosophy" id="philosophy" aria-labelledby="public-philosophy-title">
    <p className="public-eyebrow">The philosophy</p>
    <h2 id="public-philosophy-title">Meaning grows<br/>through attention.</h2>
    <div className="public-philosophy-copy"><p>Some things stay with you before you know why. A line from a poem. The light in a photograph. An idea you keep returning to.</p><p>Lumari gives those things a place to gather. Each one becomes a Spark. Threads emerge between them, and Constellations take shape as your collection grows. An older Spark can find new meaning through a connection you hadn’t seen before.</p><p>You can add your own Context, or simply keep something because it moves you. There is room to explore at your own pace.</p></div>
   </section>
   <section className="public-principles" aria-label="Lumari principles">
    <article><h3>Chart what moves you.</h3><p>A thought, an image, a page worth returning to. Collect deliberately, with a little room for the unexpected.</p></article>
    <article><h3>Let connections emerge.</h3><p>Follow a Thread across ideas, images and moments. Rediscovery gives something familiar a new place in your thinking.</p></article>
    <article><h3>Be entirely yourself.</h3><p>Your collection begins private and stays on your device. Local processing and personal Context leave space for your own thoughts.</p></article>
   </section>
   <section className="public-invitation">
    <Arc/><h2>Make room for<br/>your next Spark.</h2><p>Start with what catches your attention.<br/>Connections will find their own way.</p><a className="public-primary" href="?app=1">Open Lumari <span aria-hidden="true">↗</span></a><p className="public-invitation-note">Local-first. Private by default. No account required.</p>
   </section>
  </main>
  <footer className="public-footer"><span>Lumari · A constellation of you.</span><div><a href="https://github.com/Quami719/lumari">View source</a><a href="https://github.com/Quami719/lumari/blob/main/docs/PRIVACY.md">Privacy principles</a></div></footer>
 </div>;
}
