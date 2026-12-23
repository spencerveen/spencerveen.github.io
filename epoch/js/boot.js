// Keep the title and save picker usable even when the 3D CDN is offline.
function script(url,label){
 return new Promise((resolve,reject)=>{
  const tag=document.createElement("script");
  const timer=setTimeout(fail,20000);
  function finish(){
   clearTimeout(timer);
   tag.onload=tag.onerror=null;
  }
  function fail(){
   finish();
   tag.remove();
   reject(new Error(label+" unavailable. Check your connection and try again."));
  }
  tag.src=url;
  tag.onload=()=>{finish();resolve()};
  tag.onerror=fail;
  document.head.append(tag);
 });
}

async function launch(options){
 if(!globalThis.BABYLON?.Engine)
  await script("https://cdn.babylonjs.com/babylon.js","3D engine");
 if(!globalThis.BABYLON?.GLTFFileLoader)
  await script("https://cdn.babylonjs.com/loaders/babylonjs.loaders.min.js","Character loader");
 let timer,game;
 try{
  game=await Promise.race([
   import("./main.js?v=20261222homes"),
   new Promise((_,reject)=>{timer=setTimeout(reject,20000)})
  ]);
 }catch(error){
  console.error(error);
  throw Error("World files unavailable. Reload the page to retry.");
 }finally{clearTimeout(timer)}
 await game.startEpoch(options);
}

function showRetry(){
 document.getElementById("boot-retry")?.removeAttribute("hidden");
}
try{
 const {TitleScreen}=await import("./title-screen.js?v=20261222homes");
 new TitleScreen({onStart:launch});
}catch(error){
 console.error(error);
 showRetry();
}
