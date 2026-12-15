import {STELLAR} from './stellar-activity.js';
import {atlasPreferences} from './atlas-preferences.js';
export const ATLAS_ACTIVITY=Object.freeze({
 ranges:[
  {untilHours:1,seconds:[5,8]},
  {untilHours:6,seconds:[16,24]},
  {untilHours:24,seconds:[24,38]},
  {untilHours:48,seconds:[38,65]},
  {untilHours:72,seconds:[65,120]},
 ],
 timingEdgeFraction:.05,timingTransitionHours:.25,cutoffHours:96,immediateWindowMs:30000,quietGapSeconds:.8,haloIntensityGain:1.8,haloRadiusGain:1.35,
});
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function notificationTiming(ageMs){
 const hours=Math.max(0,ageMs/3600000);
 let previousRange;
 for(const range of ATLAS_ACTIVITY.ranges){
  if(hours<range.untilHours){
   const [minimum,maximum]=range.seconds;
   const startHour=previousRange?.untilHours??0;
   const span=range.untilHours-startHour,progress=(hours-startHour)/span;
   const edge=Math.min(ATLAS_ACTIVITY.timingEdgeFraction,ATLAS_ACTIVITY.timingTransitionHours/span);
   const middle=(minimum+maximum)/2;
   // Start at the previous band's upper end so even non-adjacent ranges
   // slow down continuously. Fresh notifications start with the full spread.
   const startSeconds=previousRange?.seconds[1]??minimum;
   const emergence=previousRange?smooth(progress/edge):1;
   const departure=smooth((progress-(1-edge))/edge);
   const mean=startSeconds+(middle-startSeconds)*emergence+(maximum-middle)*departure;
   const lowerBound=startSeconds+(minimum-startSeconds)*emergence;
   const jitter=Math.max(0,Math.min(mean-lowerBound,maximum-mean)/mean);
   return {meanSeconds:mean,jitter:previousRange?Math.min(.2,jitter):jitter,cutoff:false};
  }
  previousRange=range;
 }
 return {meanSeconds:120*2**((hours-72)/6),jitter:.2,cutoff:hours>=ATLAS_ACTIVITY.cutoffHours};
}
export function notificationConcurrency(visiblePopulation,{capabilityScale=1,performanceScale=1}={}){const n=Math.max(0,visiblePopulation),steps=[[25,1],[100,3],[500,5],[2000,8],[10000,12]];let lowN=0,low=1,target=12;for(const [highN,high] of steps){if(n<=highN){target=low+(high-low)*smooth((n-lowN)/Math.max(1,highN-lowN));break;}lowN=highN;low=high;}return Math.max(1,Math.min(12,Math.ceil(target*Math.min(1,Math.max(.25,capabilityScale))*Math.min(1,Math.max(.25,performanceScale)))));}
const configurations=new Map();
const notificationRays=Object.freeze({
 nightSkyColor:0xe5edff,
 nearOpacityFactor:.32,
 nearRadiusPx:9,
 overviewRadiusPx:17,
 coreClearancePx:5,
});
export function atlasStellarConfig(settings={}){const level=atlasPreferences(settings).stellarActivity;if(configurations.has(level))return configurations.get(level);const gain=level==='enhanced'?1:level==='standard'?.65:.35,config=Object.freeze({...STELLAR,notificationRecurrence:true,dynamicConcurrency:true,maximumSimultaneous:12,maximumSceneRate:1,sceneBurstCapacity:1,activityCutoffMs:ATLAS_ACTIVITY.cutoffHours*3600000,baselineHaloRadiusPx:STELLAR.haloRadiusPx,notificationHaloGain:1+(ATLAS_ACTIVITY.haloIntensityGain-1)*gain,haloRadiusPx:STELLAR.haloRadiusPx*(1+(ATLAS_ACTIVITY.haloRadiusGain-1)*gain),transientHaloRadiusPx:STELLAR.transientHaloRadiusPx*(1+(ATLAS_ACTIVITY.haloRadiusGain-1)*gain),maximumTransientLuminosity:STELLAR.maximumTransientLuminosity+.04*gain,notificationImmediateWindowMs:ATLAS_ACTIVITY.immediateWindowMs,notificationQuietGapSeconds:ATLAS_ACTIVITY.quietGapSeconds,farHalo:STELLAR.farHalo+.12*gain,notificationRays});configurations.set(level,config);return config;}
