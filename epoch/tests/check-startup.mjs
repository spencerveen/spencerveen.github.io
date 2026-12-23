import assert from "node:assert/strict";

// Minimal title DOM. Simulate an unreachable CDN and a retry without
// starting a WebGL engine or writing to a real browser save slot.
const elements=new Map(),requests=[],saves=new Map();
globalThis.localStorage={getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)};
const element=()=>({
 classList:{remove(){}},contains:()=>false,querySelectorAll:()=>[],
 addEventListener(name,fn){this[name]=fn},focus(){},removeAttribute(){},remove(){}
});
globalThis.document={
 body:{children:[]},
 head:{append(tag){requests.push(tag.src);queueMicrotask(()=>tag.onerror())}},
 createElement:element,
 getElementById(id){
  if(!elements.has(id))elements.set(id,element());
  return elements.get(id);
 }
};
await import("../js/boot.js");
const root=document.getElementById("start-screen");
assert.match(root.innerHTML,/New Game/);
const click=menu=>root.click({target:{closest:()=>({dataset:{menu,slot:"1"}})}});
await click("new");
await click("pick-new");
assert.match(root.innerHTML,/Begin Your Story/);
assert.equal(requests.length,0);
for(let i=1;i<=2;i++){
 await click("begin");
 assert.match(root.innerHTML,/3D engine unavailable/);
 assert.equal(requests.length,i);
 assert(!saves.has("epoch.stoneage.slot.1"));
}
console.log("PASS title, creator, blocked engine, retry and empty save protection");
