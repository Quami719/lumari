import test from 'node:test';import assert from 'node:assert/strict';import {notificationTiming,notificationConcurrency,atlasStellarConfig} from '../src/atlas-activity.js';import {activityRates,createStellarScheduler} from '../src/stellar-scheduler.js';import {acknowledgeStellarActivity,validateStellarActivity} from '../src/stellar-events.js';import {stellarAppearance} from '../src/stellar-activity.js';
import {STELLAR} from '../src/stellar-activity.js';
const epoch=1800000000000,config=atlasStellarConfig(),candidate=(i=0)=>({id:'s'+i,eventId:'event-'+i,type:'chart',at:epoch,initial:1,distance:55,x:i*100,y:0,visible:true});
test('notification intervals slow continuously across age bands until cutoff',()=>{
 const hourMs=3600000;
 const expectedMeans=[[0,6.5],[.5,6.5],[1,8],[1.125,14],[1.25,20],[6,24],[24,38],[48,65],[72,120]];
 for(const [hours,seconds] of expectedMeans){
  assert.ok(Math.abs(notificationTiming(hours*hourMs).meanSeconds-seconds)<.001);
 }
 for(const hours of [1,6,24,48,72]){
  const boundary=hours*hourMs;
  assert.ok(Math.abs(notificationTiming(boundary-1).meanSeconds-notificationTiming(boundary+1).meanSeconds)<.001);
 }
 assert.equal(notificationTiming(96*hourMs).cutoff,true);
 assert.equal(activityRates([{...candidate(),acknowledged:true}],epoch,config).sceneRate,0);
 assert.equal(activityRates([candidate()],epoch+97*hourMs,config).sceneRate,0);
});
test('population concurrency uses ceilings and reduces for constrained execution',()=>{for(const [n,limit] of [[1,1],[25,1],[100,3],[500,5],[2000,8],[10000,12]])assert.equal(notificationConcurrency(n),limit);assert.ok(notificationConcurrency(1000,{performanceScale:.5})<notificationConcurrency(1000));});
test('fresh isolated Sparks repeat independently every five to eight seconds',()=>{
 const secondStarts=[];
 for(let i=0;i<8;i++){
  const scheduler=createStellarScheduler(config),starts=[];
  for(let elapsed=0;elapsed<=45000;elapsed+=50){
   const {started}=scheduler.update([candidate(i)],epoch+elapsed,{visiblePopulation:1});
   starts.push(...started.map(event=>event.at-epoch));
  }
  assert.equal(starts[0],0);
  assert.ok(starts.length>=6);
  for(let j=1;j<starts.length;j++){
   const interval=starts[j]-starts[j-1];
   assert.ok(interval>=5000&&interval<=8050,`Unexpected repeat interval: ${interval} ms`);
  }
  secondStarts.push(starts[1]);
 }
 assert.ok(new Set(secondStarts).size>=5,'Fresh Sparks should have visibly different repeat intervals');
 const {meanSeconds,jitter}=notificationTiming(0);
 assert.equal(meanSeconds*(1-jitter),5);
 assert.equal(meanSeconds*(1+jitter),8);
});
test('fresh visible activity starts immediately, is staggered, respects density and never replays suspension',()=>{const list=Array.from({length:5},(_,i)=>candidate(i)),scheduler=createStellarScheduler(config),first=scheduler.update(list,epoch,{visiblePopulation:5});assert.equal(first.started.length,1);let peak=0;const events=[];for(let t=100;t<=120000;t+=100){const s=scheduler.update(list,epoch+t,{visiblePopulation:5});peak=Math.max(peak,s.activeCount);events.push(...s.started);}assert.equal(peak,1);assert.ok(events.length<=31);assert.ok(new Set(events.map(e=>e.id)).size>=4);scheduler.suspend();const resumed=scheduler.update(list,epoch+3600000,{visiblePopulation:5});assert.equal(resumed.started.length,0);const overlap=createStellarScheduler(config);for(let t=0;t<60000;t+=100){const s=overlap.update(list.map(c=>({...c,x:0})),epoch+t,{visiblePopulation:1000});assert.ok(s.activeCount<=1);}});
test('acknowledgment persists without changing activity time, identity, relationship weight or anchors',()=>{const spark={id:'a',position:[1,2,3],stellarActivity:{version:1,type:'chart',eventId:'chart:a',at:epoch,initial:1}},next=acknowledgeStellarActivity(spark,epoch+100);assert.equal(spark.stellarActivity.acknowledgedAt,undefined);assert.equal(next.stellarActivity.at,epoch);assert.equal(next.stellarActivity.eventId,spark.stellarActivity.eventId);assert.deepEqual(next.position,spark.position);assert.equal(validateStellarActivity(next.stellarActivity).acknowledgedAt,epoch+100);assert.equal(acknowledgeStellarActivity(next,epoch+200),next);assert.equal(acknowledgeStellarActivity({id:'old'},epoch).stellarActivity,undefined);assert.throws(()=>validateStellarActivity({...next.stellarActivity,acknowledgedAt:epoch-1}));});
test('Enhanced strengthens the same bounded halo while retaining weighted core dimensions',()=>{const args={distance:160,depth:160,height:844,worldRadius:1.5,activity:1,activityHalo:1,activityHaloScale:.5,ambient:false};const subtle=stellarAppearance(args,atlasStellarConfig({stellarActivity:'subtle'})),enhanced=stellarAppearance(args,config);assert.equal(subtle.coreWorldRadius,enhanced.coreWorldRadius);assert.ok(enhanced.haloRadiusPx>subtle.haloRadiusPx);assert.ok(enhanced.haloOpacity>subtle.haloOpacity);assert.ok(enhanced.haloOpacity<=1);assert.equal(atlasStellarConfig(),config);});
test('notification radius enhancement does not enlarge steady selected or established halos',()=>{for(const distance of [10,65,160,255])for(const selected of [false,true]){const args={distance,depth:distance,height:844,worldRadius:2,ambient:true,ambientWorldRadius:12,activity:0,activityHalo:0,selected},before=stellarAppearance(args,STELLAR),after=stellarAppearance(args,config);assert.equal(after.haloRadiusPx,before.haloRadiusPx);assert.equal(after.coreWorldRadius,before.coreWorldRadius);assert.equal(after.haloOpacity,before.haloOpacity);}});
