// Shared street-to-hall camera path for the survey and the game.
globalThis.houseEntryPath=(()=>{
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  function ease(x){const t=clamp(x,0,1);return t*t*(3-2*t)}
  const duration=5.45;
  function pose(camera,seconds,end,open){
    const move=ease((seconds-.48)/4.46),wide=clamp((1.4-camera.aspect)/.95,0,1);
    const door=ease(seconds/1.18);
    open(door);
    camera.fov=47+wide*14+(19-wide*6)*move;
    camera.updateProjectionMatrix();
    const arc=Math.sin(move*Math.PI);
    camera.position.set(-.47*(1-move)+end.x*move+.24*arc,1.58-.01*move+.047*arc,
      (15.95+wide*1.4)*(1-move)+end.z*move);
    const yaw=-.076*(1-move)+.054*arc+1.05*ease((seconds-3.58)/1.87);
    const pitch=.083*(1-move)-.065*move-.168*arc;
    camera.rotation.set(pitch,yaw,0,"YXZ");
  }
  function landing(sign){
    return {x:sign.x,y:0,z:sign.z-.23,yaw:1.05};
  }
  return {duration,pose,landing};
})();
