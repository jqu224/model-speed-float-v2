// Run with Playwright and a local Chromium installation.
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {join}=require('node:path');
const {chromium}=require('playwright');
(async()=>{
  const {globSync}=require('node:fs');
  const executablePath=process.env.CHROMIUM_PATH||globSync(join(require('node:os').homedir(),
    'Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-mac-*/chrome-headless-shell')).sort().at(-1);
  const browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto(pathToFileURL(join(__dirname,'index.html')).href);
    const phase=value=>page.waitForFunction(s=>window.reviewScene?.visit.state===s,value,{timeout:15000});
    await phase('street');
    const read=()=>page.evaluate(()=>{
      const {model,visit}=reviewScene;
      const stand=model.children.find(n=>n.userData.itemId==='entrance-sign');
      const [left,right]=['入口左门轴','入口右门轴'].map(name=>model.getObjectByName(name).rotation.y);
      const {position,rotation}=visit.camera;
      const signs=stand.children.filter(n=>Math.abs(n.position.x)>1).map(n=>n.getWorldPosition(new RoomKit.THREE.Vector3()));
      return {left,right,x:position.x,z:position.z,yaw:rotation.y,signs};
    });
    const start=await read();assert.equal(start.left,0);assert.ok(start.z>10);
    await page.click('#enter');await phase('entering');
    await page.waitForFunction(()=>reviewScene.model.getObjectByName('入口左门轴').rotation.y>.5);
    await phase('walk');
    const end=await read();
    assert.ok(end.left>1.4&&end.right< -1.4);
    assert.equal(end.signs.length,2);
    assert.ok(end.signs.every(p=>Math.abs(p.z-end.z)<.02));
    assert.ok(Math.abs(end.x-(end.signs[0].x+end.signs[1].x)/2)<.02);
    await page.keyboard.down('w');
    await page.waitForFunction(x=>reviewScene.visit.camera.position.x<x-.36,end.x);
    await page.keyboard.up('w');
    await page.mouse.move(500,365);await page.mouse.down();await page.mouse.move(365,340);await page.mouse.up();
    assert.ok(Math.abs((await read()).yaw-end.yaw)>.2);
    await page.keyboard.press('Escape');await phase('closed');
    assert.equal(await page.locator('#three canvas').count(),1);
    await page.click('#mode2');await page.waitForSelector('#plan svg');
    await page.setViewportSize({width:390,height:844});await page.click('#replay');
    await page.touchscreen.tap(195,410);await phase('entering');await page.tap('#skip');await phase('walk');
    await page.tap('[data-step="KeyW"]');assert.ok((await read()).x<end.x);
    await page.click('#again');await page.emulateMedia({reducedMotion:'reduce'});
    await page.click('#enter');assert.equal(await page.evaluate(()=>reviewScene.visit.state),'walk');
    await page.click('#overview');await phase('closed');
    assert.deepEqual(errors,[]);
    console.log('通过门轴开合、易拉宝中点、前进与拖动、手机触控、跳过、减少动态效果、返回模型和平面图');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
