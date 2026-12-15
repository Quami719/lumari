import {test,expect} from '@playwright/test';

test.beforeEach(async({page})=>{
 await page.addInitScript(()=>{window.__publicDatabaseOpens=0;const open=indexedDB.open.bind(indexedDB);indexedDB.open=(...args)=>{window.__publicDatabaseOpens++;return open(...args);};});
});

test('published introduction has a real Atlas and Garden, both themes and isolated sample selection',async({page})=>{
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:5196/')&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))external.push(r.url());});
 await page.goto('/');await expect(page.getByRole('heading',{name:'A constellation of you.'})).toBeVisible();await expect(page.getByRole('heading',{name:'Meaning grows through attention.'})).toBeVisible();
 await page.getByRole('link',{name:'Explore a sample',exact:false}).click();await expect(page.locator('.public-preview canvas')).toBeVisible();await expect(page.locator('.constellation-label:visible').first()).toBeVisible();await page.screenshot({path:test.info().outputPath('night-atlas.png'),fullPage:true});
 await page.locator('.constellation-label:visible').first().click();await expect(page.getByRole('button',{name:'Show all sample Sparks'})).toBeVisible();await page.getByRole('button',{name:'Reset sample collection'}).click();await expect(page.getByText('40 sample Sparks',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Garden',exact:true}).click();await expect(page.locator('.public-sample-garden .organic-garden')).toHaveAttribute('data-spark-count','40');await expect(page.locator('.public-sample-garden .organic-spark').first()).toBeVisible();await page.locator('.public-sample-garden .content-card').first().click();await expect(page.getByRole('complementary',{name:'Sample Spark details'})).toBeVisible();await page.getByRole('button',{name:'Close sample Spark details'}).click();
 await page.getByRole('button',{name:'Switch sample to Ink'}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','light');await page.screenshot({path:test.info().outputPath('ink-garden.png'),fullPage:true});
 await page.getByRole('button',{name:'Atlas',exact:true}).click();await page.getByRole('button',{name:'Reset sample collection'}).click();expect(await page.evaluate(()=>window.__publicDatabaseOpens)).toBe(0);expect(errors).toEqual([]);expect(external).toEqual([]);
});

test('phone-sized introduction supports reduced motion, sample cards and keyboard navigation',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');await page.getByRole('heading',{name:'A constellation of you.'}).waitFor();await page.getByRole('link',{name:'Skip to the interactive sample'}).focus();await expect(page.getByRole('link',{name:'Skip to the interactive sample'})).toBeFocused();await page.keyboard.press('Enter');await expect(page).toHaveURL(/#explore$/);
 await page.getByRole('link',{name:'Explore a sample',exact:false}).click();await page.getByRole('button',{name:'Garden',exact:true}).click();await expect(page.locator('.public-sample-garden .organic-garden')).toHaveAttribute('data-spark-count','40');await expect(page.locator('.public-sample-garden .organic-spark').first()).toBeVisible();await page.locator('.public-sample-garden .content-card').first().focus();await page.keyboard.press('Enter');await expect(page.getByRole('complementary',{name:'Sample Spark details'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:test.info().outputPath('mobile-sample.png'),fullPage:true});expect(await page.evaluate(()=>window.__publicDatabaseOpens)).toBe(0);
});

test('sample Chart adds a connected Spark and sample settings update the shared views',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/#explore');
 const principles=page.getByRole('region',{name:'Lumari principles'});
 await expect(principles.getByRole('heading')).toHaveText(['Chart what moves you.','Let connections emerge.','Be entirely yourself.']);
 await expect(principles.getByText(/^0[123]$/)).toHaveCount(0);

 const stage=page.locator('.public-preview-stage');
 const stageDimensions=()=>stage.evaluate(element=>({top:element.offsetTop,height:element.offsetHeight}));
 const beforeSettings=await stageDimensions();
 await page.getByRole('button',{name:'Settings',exact:true}).click();
 const drawer=stage.getByRole('region',{name:'Sample settings'});
 await expect(drawer).toBeVisible();
 expect(await stageDimensions()).toEqual(beforeSettings);
 const [gardenHeading,affinityHeading]=await drawer.locator('.public-settings-label > span').evaluateAll(labels=>labels.map(label=>label.getBoundingClientRect().top));
 expect(gardenHeading).toBe(affinityHeading);
 const affinity=page.getByRole('switch',{name:'Chromatic affinity'});
 const saturation=page.getByRole('slider',{name:'Chromatic saturation'});
 await expect(affinity).toBeChecked();
 await saturation.fill('175');
 await expect(saturation).toHaveAttribute('aria-valuetext','175%');
 await affinity.uncheck();
 await expect(saturation).toBeDisabled();
 await affinity.check();
 const layout=page.getByLabel('Garden layout');
 const garden=page.locator('.public-sample-garden .organic-garden-view');
 await layout.selectOption('traditional');
 await expect(garden).toHaveAttribute('data-garden-layout','traditional');
 await layout.selectOption('organic');
 await expect(garden).toHaveAttribute('data-garden-layout','organic');
 await expect(garden.locator('.organic-spark').first()).toBeVisible();

 const tryChart=page.getByRole('button',{name:'Try Chart',exact:true});
 await expect(tryChart.locator('.public-chart-icon')).toHaveCSS('mask-image',/chart-compact-neutral\.svg/);
 await tryChart.click();
 await expect(stage.getByRole('form',{name:'Chart a thought'})).toBeVisible();
 expect(await stageDimensions()).toEqual(beforeSettings);
 await page.getByLabel('Title (optional)').fill('Coastal light after dusk');
 await page.screenshot({path:test.info().outputPath('chart-walkthrough.png'),fullPage:true});
 await page.getByRole('button',{name:'Chart thought'}).click();
 const detail=page.getByRole('complementary',{name:'Sample Spark details'});
 await expect(detail.getByRole('heading',{name:'Coastal light after dusk'})).toBeVisible();
 await expect(detail.getByText('Charted in this sample')).toBeVisible();
 await expect(page.getByText('41 sample Sparks',{exact:true})).toBeVisible();
 await expect(garden.locator('.organic-garden')).toHaveAttribute('data-spark-count','41');
 const neighbor=detail.getByRole('list').getByRole('button').first();
 const neighborTitle=await neighbor.textContent();
 await neighbor.click();
 await expect(detail.getByRole('heading',{name:neighborTitle,exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Atlas',exact:true}).click();
 await page.getByRole('button',{name:'Show charted Spark'}).click();
 await expect(detail.getByRole('heading',{name:'Coastal light after dusk'})).toBeVisible();
 await page.getByRole('button',{name:'Reset sample collection'}).click();
 await expect(detail).toHaveCount(0);
 await expect(page.getByText('40 sample Sparks',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Try Chart',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Settings',exact:true}).click();
 await expect(saturation).toHaveValue('100');
 expect(await page.evaluate(()=>window.__publicDatabaseOpens)).toBe(0);
});

test('opening the introduction never replaces a saved personal collection',async({page})=>{
 await page.goto('/?app=1');await page.getByRole('banner').getByRole('button',{name:'Chart',exact:true}).click();await page.getByLabel('Title optional',{exact:true}).fill('Synthetic owner-only continuity check');await page.getByRole('dialog').getByRole('button',{name:'Chart',exact:true}).click();await page.getByText('Charted.',{exact:true}).waitFor();
 await page.goto('/');await expect(page.getByText('40 sample Sparks',{exact:true})).toBeVisible();await expect(page.getByText('Synthetic owner-only continuity check',{exact:true})).toHaveCount(0);expect(await page.evaluate(()=>window.__publicDatabaseOpens)).toBe(0);
 await page.getByRole('banner').getByRole('link',{name:'Open Lumari',exact:false}).click();await page.getByLabel('Search your Sparks',{exact:true}).fill('Synthetic owner-only continuity check');await expect(page.locator('.search-results').getByRole('button',{name:'Synthetic owner-only continuity check',exact:true})).toBeVisible();
});

test('the sample remains usable through Garden when WebGL is unavailable',async({page})=>{
 await page.addInitScript(()=>{const getContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return String(kind).startsWith('webgl')?null:getContext.call(this,kind,...args);};});
 await page.goto('/');await expect(page.getByRole('button',{name:'Garden',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.getByRole('button',{name:'Atlas',exact:true})).toBeDisabled();await expect(page.locator('.public-sample-garden .organic-garden')).toHaveAttribute('data-spark-count','40');await expect(page.locator('.public-sample-garden .organic-spark').first()).toBeVisible();expect(await page.evaluate(()=>window.__publicDatabaseOpens)).toBe(0);
});
