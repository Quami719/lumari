import {test,expect} from '@playwright/test';
import {runtimeImportURL} from './runtime-import.js';
import {writeFile} from 'node:fs/promises';
test('distant bursts render four nova rays, fade smoothly nearby, pool sprites and remain steady with reduced motion',async({page})=>{
 await page.goto('/');await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();
 const rows=await page.evaluate(async runtimeURL=>{
  const THREE=await import(runtimeURL),{createAtlasScene,updateAtlasScene,updateStellarAppearance,disposeAtlasScene}=await import('/src/atlas-scene.js'),{activitySignal,STELLAR}=await import('/src/stellar-activity.js'),{chartActivity,activityPhaseId}=await import('/src/stellar-events.js');
  const {advanceToTwinkle}=await import('/tests/browser/stellar-clock.js');const at=1800000000000,spark={id:'nova-fixture',title:'Distant twinkle',type:'note',body:'',created:at,visits:[],position:[0,0,0]};spark.stellarActivity=chartActivity(spark);const start=activitySignal({id:activityPhaseId(spark),at,now:at}).nextAt,now=start+STELLAR.twinkleDurationMs/2,host=document.createElement('div');host.style.cssText='width:512px;height:512px';document.body.append(host);
  const camera=new THREE.PerspectiveCamera(45,1,.1,2000),renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true}),target=new THREE.WebGLRenderTarget(512,512);renderer.setSize(512,512);const rows=[];
  for(const theme of ['dark','light']){
   const scene=new THREE.Scene(),cache=createAtlasScene(scene,host),config={...STELLAR,novaBrightness:1},props={sparks:[spark],threads:[],constellations:[],theme,reducedMotion:false,stellarConfig:config};updateAtlasScene(cache,props,null,null);camera.position.set(0,0,255);camera.lookAt(0,0,0);camera.updateMatrixWorld();renderer.setClearColor(theme==='dark'?0x0b0c0e:0xf9f9f7);const peak=advanceToTwinkle(updateStellarAppearance,cache,camera,512,1,at,spark.id),pulse=peak.state;renderer.setRenderTarget(target);renderer.render(scene,camera);const previousPixels=new Uint8Array(512*512*4);renderer.readRenderTargetPixels(target,0,0,512,512,previousPixels);
   const node=cache.renderedSparks.get(spark.id),before={nova:cache.novaSprites[0].material.opacity,core:node.sphere.material.opacity,halo:node.sprite.material.opacity,radius:node.sphere.scale.x};
   config.novaBrightness=STELLAR.novaBrightness;updateStellarAppearance(cache,camera,512,1,peak.now);renderer.render(scene,camera);const pixels=new Uint8Array(512*512*4);renderer.readRenderTargetPixels(target,0,0,512,512,pixels);
   const after={nova:cache.novaSprites[0].material.opacity,core:node.sphere.material.opacity,halo:node.sprite.material.opacity,radius:node.sphere.scale.x};let pixelIncrease=0;for(let i=0;i<pixels.length;i+=4)pixelIncrease+=theme==='dark'?pixels[i]-previousPixels[i]:previousPixels[i]-pixels[i];
   const contrast=(x,y)=>{let sum=0,count=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const offset=((Math.round(y)+dy)*512+Math.round(x)+dx)*4;sum+=theme==='dark'?pixels[offset]-11:249-pixels[offset];count++;}return sum/count;};
   let axes=0,diagonals=0;for(const radius of [7,9,11]){const d=radius/Math.sqrt(2);for(const sign of [-1,1]){axes+=contrast(255.5+sign*radius,255.5)+contrast(255.5,255.5+sign*radius);diagonals+=contrast(255.5+sign*d,255.5+d)+contrast(255.5+sign*d,255.5-d);}}axes/=12;diagonals/=12;
   renderer.setRenderTarget(null);renderer.render(scene,camera);const image=renderer.domElement.toDataURL('image/png'),pool=cache.novaSprites[0],farCount=cache.novaSprites.filter(sprite=>sprite.visible).length;
   updateStellarAppearance(cache,camera,512,1,peak.now+4000);const restingCount=cache.novaSprites.filter(sprite=>sprite.visible).length;advanceToTwinkle(updateStellarAppearance,cache,camera,512,1,peak.now+4000,spark.id);const reused=cache.novaSprites[0]===pool&&cache.novaSprites.length===1;
   updateAtlasScene(cache,{...props,reducedMotion:true},null,null);const reduced=updateStellarAppearance(cache,camera,512,1,peak.now),staticCount=cache.novaSprites.filter(sprite=>sprite.visible).length;
   camera.position.z=65;camera.updateMatrixWorld();updateStellarAppearance(cache,camera,512,1,peak.now);const nearCount=cache.novaSprites.filter(sprite=>sprite.visible).length;camera.position.z=500;camera.updateMatrixWorld();updateStellarAppearance(cache,camera,512,1,peak.now);const beyondCount=cache.novaSprites.filter(sprite=>sprite.visible).length;
   rows.push({theme,before,after,pixelIncrease,axes,diagonals,pulse,farCount,restingCount,reused,reduced,staticCount,nearCount,beyondCount,image});disposeAtlasScene(cache);
  }target.dispose();renderer.dispose();host.remove();return rows;
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 for(const row of rows){await writeFile(test.info().outputPath(row.theme+'-nova.png'),Buffer.from(row.image.split(',')[1],'base64'));delete row.image;}
 await test.info().attach('nova-rendering',{body:JSON.stringify(rows,null,2),contentType:'application/json'});
 for(const row of rows){expect(row.after.nova/row.before.nova).toBeCloseTo(2,6);expect(row.after.core).toBe(row.before.core);expect(row.after.halo).toBe(row.before.halo);expect(row.after.radius).toBe(row.before.radius);expect(row.pixelIncrease).toBeGreaterThan(0);expect(row.axes-row.diagonals).toBeGreaterThan(.5);expect(row.pulse.animating).toBe(true);expect(row.farCount).toBe(1);expect(row.restingCount).toBe(0);expect(row.reused).toBe(true);expect(row.reduced.animating).toBe(false);expect(row.staticCount).toBe(1);expect(row.nearCount).toBe(0);expect(row.beyondCount).toBe(0);}
});

test('Atlas notifications draw short rays up close and longer rays at overview distance',async({page})=>{
 await page.goto('/');
 await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).waitFor();
 const results=await page.evaluate(async runtimeURL=>{
  const THREE=await import(runtimeURL);
  const {createAtlasScene,updateAtlasScene,updateStellarAppearance,disposeAtlasScene}=await import('/src/atlas-scene.js');
  const {chartActivity}=await import('/src/stellar-events.js');
  const {advanceToTwinkle}=await import('/tests/browser/stellar-clock.js');
  const at=1800000000000,size=321,center=(size-1)/2;
  const spark={id:'atlas-twinkle',title:'Twinkle',type:'note',body:'',created:at,visits:[],position:[0,0,0]};
  spark.stellarActivity=chartActivity(spark);
  const host=document.createElement('div');
  host.style.cssText=`width:${size}px;height:${size}px`;
  document.body.append(host);
  const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
  renderer.setSize(size,size);
  const target=new THREE.WebGLRenderTarget(size,size);
  const camera=new THREE.PerspectiveCamera(45,1,.1,2000);
  function moveCamera(distance){
   camera.position.set(0,0,distance);
   camera.lookAt(0,0,0);
   camera.updateMatrixWorld();
  }
  function readPixels(scene){
   renderer.setRenderTarget(target);
   renderer.render(scene,camera);
   const pixels=new Uint8Array(size*size*4);
   renderer.readRenderTargetPixels(target,0,0,size,size,pixels);
   return pixels;
  }
  const results=[];
  for(const theme of ['dark','light'])for(const batch of [true,false]){
   const scene=new THREE.Scene(),cache=createAtlasScene(scene,host);
   const props={sparks:[spark],threads:[],constellations:[],theme,reducedMotion:false,refinementConfig:{spatial:false,batch}};
   updateAtlasScene(cache,props,null,null);
   renderer.setClearColor(theme==='dark'?0x0b0c0e:0xf9f9f7);
   moveCamera(65);
   const resting=updateStellarAppearance(cache,camera,size,1,at);
   const restingRays=cache.novaSprites.filter(sprite=>sprite.visible).length;
   const peak=advanceToTwinkle(updateStellarAppearance,cache,camera,size,1,at,spark.id);
   const views=[];
   for(const [view,distance] of [['very-close',15],['close',65],['middle',165],['overview',255]]){
    moveCamera(distance);
    updateStellarAppearance(cache,camera,size,1,peak.now);
    const ray=cache.novaSprites.find(sprite=>sprite.visible);
    const pixelsPerWorld=size/(2*Math.tan(Math.PI/8)*distance);
    const rayRadius=ray.scale.x*pixelsPerWorld/2;
    const coreRadius=cache.renderedSparks.get(spark.id).sphere.scale.x*pixelsPerWorld;
    const withRays=readPixels(scene);
    const color=ray.material.color.getHex();
    let image;
    if(batch&&(view==='close'||view==='overview')){
     renderer.setRenderTarget(null);
     renderer.render(scene,camera);
     image=renderer.domElement.toDataURL('image/png');
    }
    // Keep the same event phase and halo while removing just the ray layer.
    ray.visible=false;
    if(batch)cache.batch.update(camera,size,cache.stellarProjection);
    const haloOnly=readPixels(scene);
    const sampleRadius=Math.round((coreRadius+rayRadius)/2),diagonal=Math.round(sampleRadius/Math.SQRT2);
    const axes=[[sampleRadius,0],[-sampleRadius,0],[0,sampleRadius],[0,-sampleRadius]];
    const diagonals=[[diagonal,diagonal],[-diagonal,diagonal],[diagonal,-diagonal],[-diagonal,-diagonal]];
    const delta=(x,y,channel)=>{
     const offset=((center+y)*size+center+x)*4+channel;
     return (theme==='dark'?1:-1)*(withRays[offset]-haloOnly[offset]);
    };
    const channel=theme==='dark'?2:0;
    views.push({view,rayRadius,coreRadius,color,image,
     axes:axes.map(([x,y])=>delta(x,y,channel)),
     diagonal:Math.max(...diagonals.map(([x,y])=>delta(x,y,channel))),
     red:delta(sampleRadius,0,0),blue:delta(sampleRadius,0,2),
    });
   }
   moveCamera(65);
   updateAtlasScene(cache,{...props,reducedMotion:true},null,null);
   const reducedMotion=updateStellarAppearance(cache,camera,size,1,peak.now);
   const steadyRays=cache.novaSprites.filter(sprite=>sprite.visible).length;
   results.push({theme,batch,views,restingRays,resting,steadyRays,reducedMotion});
   disposeAtlasScene(cache);
  }
  target.dispose();
  renderer.dispose();
  host.remove();
  return results;
 },await runtimeImportURL(page,'/src/Atlas.jsx','/three.js'));
 for(const {theme,batch,views,restingRays,resting,steadyRays,reducedMotion} of results){
  const [veryClose,close,middle,overview]=views;
  expect(close.rayRadius).toBeLessThan(middle.rayRadius);
  expect(middle.rayRadius).toBeLessThan(overview.rayRadius);
  expect(veryClose.rayRadius).toBeLessThan(overview.rayRadius);
  expect(restingRays).toBe(0);
  expect(resting.animating).toBe(true);
  expect(reducedMotion.animating).toBe(false);
  expect(steadyRays).toBe(1);
  for(const {view,coreRadius,rayRadius,color,axes,diagonal,red,blue,image} of views){
   const description=`${theme}, ${batch?'batch':'sprites'}, ${view}`;
   if(image)await test.info().attach(`${theme}-${view}-twinkle`,{body:Buffer.from(image.split(',')[1],'base64'),contentType:'image/png'});
   expect(rayRadius-coreRadius,description).toBeGreaterThan(4.9);
   expect(color,description).toBe(theme==='dark'?0xe5edff:0x17191b);
   expect(Math.min(...axes),description).toBeGreaterThan(diagonal+2);
   if(theme==='dark')expect(blue,description).toBeGreaterThan(red);
  }
 }
});
