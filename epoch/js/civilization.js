import {payStockpile,stockpileSpace} from "./stockpile.js?v=20261114development1";
import {seededRandom} from "./characters.js?v=20261113m";

const eras=["Stone Age","Neolithic Age","Bronze Age"];
export const eraName=v=>eras[v.civilization?.era]||eras[0];
function requirements(d){
 const v=d.village,c=v.civilization||{};
 return c.era===2?[]:c.era===1?[
  ["Oral Tradition",d.civics.includes("oral")],
  ["Improved Toolmaker’s Shelter",v.buildings.some(b=>b.kind==="lore"&&b.level>=2)],
  ["Two harvests",(c.harvests||0)>=2],
  ["Smelt a bronze ingot",c.ingots>=1],
  ["Spend 18 Knowledge",d.knowledge>=18]
 ]:[
  ["Research Early Agriculture",d.technologies.includes("farming")],
  ["Harvest a berry crop",c.harvests>=1],
  ["Population of four",v.population>=4],
  ["Spend 10 Knowledge",d.knowledge>=10]
 ];
}
const specialties=[
 ["wood","stone","Quarry"],["stone","wood","Forestry"],["wood","berries","Orchards"]
];
const market=(d,id)=>specialties[Math.floor(seededRandom(d.worldSeed+":market:"+id)()*specialties.length)];
const levels=["","Camp","Village","Town"];
export function runRoute(d,id,n){
 if(!n.route||n.relation!=="Ally"||n.tradeYear===d.year)return;
 const [give,take]=market(d,id),v=d.village,p=v.stockpile;
 const qty=3+n.rank+(v.civilization?.era===2?1:0);
 if(stockpileSpace(p)<qty-3||!payStockpile(p,{[give]:3}))
  return n.delivery="Caravan delayed. Check supplies and free storage.";
 p.items[take]+=qty;n.tradeYear=d.year;
 return n.delivery="Delivered "+qty+" "+take+" for 3 "+give+".";
}
export function govern(d,action,id){
 const v=d.village,p=v.stockpile;
 if(!p||!v.buildings.some(b=>b.kind==="council")||d.survival.gameOver)return;
 const c=v.civilization??={era:0};
 if(action==="advance"&&c.era!==2&&requirements(d).every(([,ok])=>ok)){
  d.knowledge-=c.era?18:10;
  c.era=(c.era||0)+1;
  return "Your people entered the "+eraName(v)+".";
 }
 if(!c.era)return;
 if(action==="prospect"&&payStockpile(p,{stone:8,wood:2})){
  c.copper=(c.copper||0)+3;c.tin=(c.tin||0)+1;
  return "Ore sorted · 3 copper and 1 tin.";
 }
 if(action==="smelt"&&c.copper>=3&&c.tin>=1&&payStockpile(p,{wood:4})){
  c.copper-=3;c.tin--;c.ingots=(c.ingots||0)+1;
  return "Cast a bronze ingot.";
 }
 if(action==="forge"&&c.era===2&&c.ingots>0&&!(c.bronze>=3)){
  c.ingots--;c.bronze=(c.bronze||0)+1;
  return "Bronze equipment strengthens your warriors and village guard.";
 }
 const n=v.nations?.[id],r=d.tribes[id];
 if(action==="route"&&r?.discovered&&r.status==="active"&&n?.relation==="Ally"){
  n.route=!n.route;
  return n.route?"Annual trade begins next spring.":"Trade route suspended.";
 }
}
export function councilView(state,esc){
 const d=state.data,v=d.village,c=v.civilization||{},i=v.stockpile.items;
 const button=(id,label,lock=false,key="")=>'<button class="game-button" data-action="nation-'+id+'" data-id="'+esc(key)+'" '+(lock?"disabled":"")+'>'+label+'</button>';
 const steps=requirements(d);
 let html='<div class="entry"><h3>'+eraName(v)+' · '+Math.floor(d.knowledge)+' Knowledge</h3><p>'+i.wood+' wood · '+i.stone+' stone · '+i.berries+' berries · '+(c.harvests||0)+' harvests</p>';
 if(steps.length)html+='<p>'+steps.map(([title,ok])=>(ok?"✓ ":"○ ")+title).join("<br>")+'</p>'+
  button("advance","Enter the "+eras[(c.era||0)+1],steps.some(([,ok])=>!ok));
 html+='<p>'+(c.era===2?"Bronze caravans bring one extra item.":c.era?"Bronze unlocks stronger guards and larger deliveries.":"The Neolithic Age adds four berries per harvest and unlocks metalworking and caravans.")+'</p></div>';
 if(c.era)html+='<div class="entry"><h3>Metalworking</h3><p>'+(c.copper||0)+' copper · '+(c.tin||0)+' tin · '+(c.ingots||0)+' bronze ingots</p>'+
  button("prospect","Sort ore · 8 stone and 2 wood",i.stone<8||i.wood<2)+
  button("smelt","Cast ingot · 3 copper, 1 tin and 4 wood",!c.tin||c.copper<3||i.wood<4)+
  (c.era===2?button("forge","Equip guards · 1 ingot ("+(c.bronze||0)+"/3)",!c.ingots||c.bronze>=3):"")+"</div>";
 html+='<div class="entry"><h3>Known settlements</h3><p>Visit a leader and earn 65 trust to ally. Caravans trade each spring and share the annual limit with direct exchanges.</p></div>';
 for(const [id,r] of Object.entries(d.tribes)){
  if(!r.discovered||r.status!=="active")continue;
  const t=state.tribeDefinition(id);if(!t)continue;
  const n=v.nations?.[id]||{rank:1,relation:"Independent"},[give,take,industry]=market(d,id);
  html+='<div class="entry"><h3>'+esc(t.name)+' · '+levels[n.rank]+'</h3><p>'+esc(n.relation)+' · '+industry+' · X '+Math.round(t.x)+' Z '+Math.round(t.z)+'</p>';
  if(n.relation==="Ally"&&c.era)html+='<p>Send 3 '+give+' for '+(3+n.rank+(c.era===2?1:0))+' '+take+'. '+esc(n.delivery||"")+'</p>'+button("route",n.route?"Suspend route":"Start route",false,id);
  html+="</div>";
 }
 return html+button("back","Return to Council Lodge");
}
