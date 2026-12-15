import {useEffect,useMemo,useRef,useState} from 'react';
import Atlas from './Atlas.jsx';
import Garden from './garden/OrganicGarden.jsx';
import {atlasPreferences} from './atlas-preferences.js';
import {gardenPreferences} from './garden/preferences.js';
import {gardenWeights} from './garden-composition.js';
import {createGardenPlanCache} from './garden-presentation.js';
import {exampleCollection} from './examples.js';
import {buildConstellations,buildThreads,placeSpark} from './engine.js';
import {privatePrivacy} from './privacy.js';
import {chartActivity} from './stellar-events.js';

const SAMPLE_CHART = {
 id:'sample-charted-thought',
 title:'Coastal light in a quiet courtyard',
 body:'Salt air moves through the concrete courtyard. Evening light opens the walls to the horizon.',
};

function useReducedMotion(){
 const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>{
  const query=matchMedia('(prefers-reduced-motion: reduce)');
  const change=()=>setReduced(query.matches);
  query.addEventListener('change',change);
  return()=>query.removeEventListener('change',change);
 },[]);
 return reduced;
}

function SampleChart({onChart,onCancel}){
 return <form id="sample-chart-panel" className="public-demo-panel public-chart-panel" aria-labelledby="sample-chart-title" onInput={event=>event.currentTarget.elements.body.setCustomValidity('')} onSubmit={event=>{
  event.preventDefault();
  const form=event.currentTarget;
  const fields=new FormData(form);
  const title=fields.get('title').trim(),body=fields.get('body').trim();
  if(!title&&!body){
   form.elements.body.setCustomValidity('Enter a title or a thought to chart.');
   form.elements.body.reportValidity();
   return;
  }
  onChart(title||body.split('\n')[0].slice(0,80),body);
 }}>
  <div>
   <h3 id="sample-chart-title">Chart a thought</h3>
   <p>Try the example below or change the words. When you Chart it, the thought becomes a Spark and Lumari looks for Threads to related Sparks.</p>
  </div>
  <div className="public-chart-fields">
   <label>Title <span>(optional)</span><input name="title" defaultValue={SAMPLE_CHART.title} maxLength={300}/></label>
   <label>Thought<textarea name="body" defaultValue={SAMPLE_CHART.body} maxLength={20000} rows={3}/></label>
   <div className="public-chart-actions"><button type="button" onClick={onCancel}>Cancel</button><button className="public-primary" type="submit">Chart thought <span className="public-chart-icon" aria-hidden="true"/></button></div>
  </div>
 </form>;
}

function SampleSettings({settings,atlasAvailable,onChange}){
 const {layout}=gardenPreferences(settings);
 const {chromaticAffinity,chromaticSaturation}=atlasPreferences(settings);
 const percent=Math.round(chromaticSaturation*100);
 return <section id="sample-settings-panel" className="public-demo-panel public-settings-panel" aria-label="Sample settings">
  <div>
   <label className="public-settings-label" htmlFor="sample-garden-layout"><span>Garden layout</span></label>
   <p id="sample-garden-hint">Organic fits Sparks into interlocking shapes. Traditional uses rectangular cards.</p>
   <select id="sample-garden-layout" aria-describedby="sample-garden-hint" value={layout} onChange={event=>onChange('garden',{gardenLayout:event.target.value})}>
    <option value="organic">Organic</option><option value="traditional">Traditional</option>
   </select>
  </div>
  {atlasAvailable&&<div>
   <label className="public-settings-label public-affinity"><span>Chromatic affinity</span><input type="checkbox" role="switch" checked={chromaticAffinity} aria-describedby="sample-affinity-hint" onChange={event=>onChange('atlas',{chromaticAffinity:event.target.checked})}/></label>
   <p id="sample-affinity-hint">Related Sparks in the Atlas share subtle hues. Adjust saturation to bring out their regional color.</p>
   <label className="public-saturation" htmlFor="sample-saturation"><span>Chromatic saturation</span><output aria-hidden="true">{percent}%</output><input id="sample-saturation" type="range" min="0" max="200" step="5" value={percent} aria-valuetext={`${percent}%`} disabled={!chromaticAffinity} onChange={event=>onChange('atlas',{chromaticSaturation:Number(event.target.value)/100})}/></label>
  </div>}
 </section>;
}

// The walkthrough uses the same renderers and relationship engine as the app.
// Sample content and preferences live only in this component.
export default function PublicSample({theme}){
 const [base]=useState(()=>exampleCollection());
 const [charted,setCharted]=useState(null);
 const [settings,setSettings]=useState({});
 const [view,setView]=useState('atlas');
 const [panel,setPanel]=useState(null);
 const [selected,setSelected]=useState(null);
 const [scope,setScope]=useState(null);
 const [atlasUnavailable,setAtlasUnavailable]=useState(false);
 const [visible,setVisible]=useState(false);
 const [plans]=useState(createGardenPlanCache);
 const atlas=useRef(),garden=useRef(),host=useRef(),stage=useRef(),chartButton=useRef(),settingsButton=useRef();
 const reducedMotion=useReducedMotion();
 const collection=useMemo(()=>charted?{...base,sparks:[...base.sparks,charted]}:base,[base,charted]);
 const threads=useMemo(()=>buildThreads(collection),[collection]);
 const constellations=useMemo(()=>buildConstellations(collection.sparks,threads),[collection,threads]);
 const weights=useMemo(()=>gardenWeights(collection.sparks,threads),[collection,threads]);
 const sparks=useMemo(()=>scope?collection.sparks.filter(spark=>scope.ids.includes(spark.id)):collection.sparks,[collection,scope]);
 const sparksById=useMemo(()=>new Map(sparks.map(spark=>[spark.id,spark])),[sparks]);
 const spark=sparksById.get(selected);
 const related=spark?threads.flatMap(thread=>{
  const id=thread.source===spark.id?thread.target:thread.target===spark.id?thread.source:null;
  const neighbor=sparksById.get(id);
  return neighbor?[neighbor]:[];
 }).slice(0,3):[];

 useEffect(()=>{
  const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.01});
  observer.observe(stage.current);
  return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  if(selected)host.current.querySelector('.public-detail-top button')?.focus({preventScroll:true});
 },[selected]);

 function closePanel(){
  setPanel(null);
  (panel==='chart'?chartButton:settingsButton).current?.focus({preventScroll:true});
 }
 function clearView(){
  setSelected(null);
  setScope(null);
  atlas.current?.reset();
 }
 function reset(){
  setCharted(null);
  setSettings({});
  setPanel(null);
  clearView();
  host.current.querySelector('.public-sample-garden')?.scrollTo(0,0);
 }
 function select(id,position){
  setSelected(id);
  if(view==='atlas')atlas.current?.centerOn(id,position);
  if(id===selected)host.current.querySelector('.public-detail-top button')?.focus({preventScroll:true});
 }
 function closeDetails(){
  setSelected(null);
  if(spark===charted)chartButton.current?.focus({preventScroll:true});
  else if(view==='garden')garden.current?.reveal(selected,{focus:true});
  else stage.current.querySelector('canvas')?.focus({preventScroll:true});
 }
 function chart(title,body){
  const thought={id:SAMPLE_CHART.id,type:'note',title,body,source:'Sample thought',privacy:privatePrivacy(),created:Date.now(),visits:[]};
  const incomingThreads=buildThreads({...base,sparks:[...base.sparks,thought]},{affectedIds:[thought.id]});
  const position=placeSpark(thought,base.sparks,incomingThreads);
  setCharted({...thought,position,stellarActivity:chartActivity(thought)});
  setScope(null);
  setPanel(null);
  select(thought.id,position);
 }

 return <div className="public-preview" ref={host} onKeyDown={event=>{
  if(event.key==='Escape'&&panel&&!event.defaultPrevented){event.preventDefault();closePanel();}
 }}>
  <div className="public-preview-bar">
   <span className="public-sample-label">{sparks.length} sample Sparks</span>
   <div className="public-view-switch" role="group" aria-label="Sample collection view">
    <button aria-pressed={view==='atlas'} disabled={atlasUnavailable} onClick={()=>setView('atlas')}>Atlas</button>
    <button aria-pressed={view==='garden'} onClick={()=>setView('garden')}>Garden</button>
   </div>
   <div className="public-preview-actions">
    <button ref={chartButton} className="public-demo-action" aria-expanded={charted?undefined:panel==='chart'} aria-controls={panel==='chart'?'sample-chart-panel':undefined} onClick={()=>{
     if(charted){setPanel(null);setScope(null);select(charted.id,charted.position);}
     else setPanel(panel==='chart'?null:'chart');
    }}>{charted?'Show charted Spark':<><span className="public-chart-icon" aria-hidden="true"/>Try Chart</>}</button>
    <button ref={settingsButton} className="public-demo-action" aria-expanded={panel==='settings'} aria-controls={panel==='settings'?'sample-settings-panel':undefined} onClick={()=>setPanel(panel==='settings'?null:'settings')}>Settings</button>
    <button className="public-reset" onClick={reset} aria-label="Reset sample collection">Reset</button>
   </div>
  </div>
  <div className="public-preview-stage" ref={stage}>
   {panel==='chart'&&<SampleChart onChart={chart} onCancel={closePanel}/>}
   {panel==='settings'&&<SampleSettings settings={settings} atlasAvailable={!atlasUnavailable} onChange={(next,change)=>{
    setSettings(previous=>({...previous,...change}));
    setView(next);
    setSelected(null);
   }}/>}
   {!atlasUnavailable&&<Atlas ref={atlas} sparks={collection.sparks} threads={threads} constellations={constellations} selected={selected} focusedIds={scope?.ids??null} theme={theme} settings={settings} reducedMotion={reducedMotion} active={view==='atlas'&&visible} panMode={false} onSelect={select} onDismiss={()=>setSelected(null)} onClearSelection={clearView} onConstellation={constellation=>{
    setSelected(null);
    setScope(constellation);
    atlas.current?.focus(constellation.position,constellation.ids);
   }} onError={()=>{setAtlasUnavailable(true);setView('garden');}}/>}
   {view==='garden'&&<div className="garden-content public-sample-garden"><Garden ref={garden} sparks={sparks} threads={threads} weights={weights} settings={settings} reducedMotion={reducedMotion} transition={false} selectedId={selected} planCache={plans} compositionKey={'sample|'+(scope?.id??'all')} project={()=>null} onOpen={select}/></div>}
   {scope&&!spark&&<div className="public-sample-scope"><span>{scope.label}</span><button onClick={clearView} aria-label="Show all sample Sparks">Show all</button></div>}
   {spark&&<aside className="public-spark-detail" aria-label="Sample Spark details" onKeyDown={event=>{
    if(event.key==='Escape'){event.preventDefault();closeDetails();}
   }}>
    <div className="public-detail-top"><span>{spark===charted?'Charted in this sample':'A sample Spark'}</span><button onClick={closeDetails} aria-label="Close sample Spark details">×</button></div>
    {spark.image&&<img className="public-detail-image" src={spark.image} alt={spark.title}/>}
    <h3>{spark.title}</h3><p>{spark.body}</p><span className="public-detail-source">{spark.source}</span>
    {!!related.length&&<div className="public-thread-note"><h4>Follow a Thread</h4><ul>{related.map(neighbor=><li key={neighbor.id}><button onClick={()=>select(neighbor.id)}>{neighbor.title}</button></li>)}</ul></div>}
    {spark===charted&&!related.length&&<p className="public-thread-note">No sample Threads yet. Connections can emerge as a collection grows.</p>}
   </aside>}
   {view==='atlas'&&!spark&&!scope&&<p className="public-orbit-hint">Drag to explore · Scroll or pinch to approach · Select a Spark</p>}
  </div>
  <div className="public-preview-caption"><span>Sample changes last until you reload or reset.</span>{atlasUnavailable&&<span role="status">The Garden is available while 3D is unavailable.</span>}</div>
  <span className="public-screen-reader" role="status">{charted?'Sample Spark charted.':''}</span>
 </div>;
}
