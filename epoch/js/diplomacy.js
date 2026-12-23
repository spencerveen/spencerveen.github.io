import {runRoute} from "./civilization.js?v=ages1";
import {ITEMS} from "./inventory.js?v=20261114fish1";
import {payStockpile,stockpileSpace} from "./stockpile.js?v=20261114development1";
import {seededRandom} from "./characters.js?v=20261113m";

const fresh=()=>({relation:"Independent",rank:1,losses:0});
export const embassy=(v,id)=>v.nations?.[id]||fresh();
export const hostile=(v,id)=>["War","Protectorate"].includes(embassy(v,id).relation);
const troops=v=>v.residents.filter(p=>p.age>=18&&p.energy>=40&&p.hunger>=45&&
 ["hunter","woodcutter","stonegatherer"].includes(p.job)).length;
const resistance=(t,n)=>12+4*t.members.filter(p=>p.age>=18).length+4*n.rank;
const intent=(n)=>["Charge","Guard","Regroup"][(n.round||0)%3];
function store(d,id,n,news){
 (d.village.nations??={})[id]=n;
 return news;
}
export function foreignAction(state,id,action){
 const d=state.data,v=d.village,pile=v.stockpile,progress=state.tribeProgress(id);
 if(!pile||!progress||progress.record.status!=="active"||d.survival.gameOver)return null;
 const {tribe:t,trust}=progress,n={...embassy(v,id)},r=n.relation;
 const save=message=>store(d,id,{...n,name:t.name},t.name+" · "+message);
 if(action==="ally"&&r==="Independent"&&trust>=65){
  n.relation="Ally";d.culture+=3;
  return save("Alliance established. Both settlements remain independent.");
 }
 if(action==="exchange"&&r==="Ally"&&n.tradeYear!==d.year&&
    stockpileSpace(pile)>=1&&payStockpile(pile,{wood:3})){
  pile.items.stone=(pile.items.stone||0)+4;
  n.tradeYear=d.year;
  return save("Traded three timber for four stone.");
 }
 if(action==="declare"&&r==="Independent"&&d.hero.age>=18&&d.equipment.weapon&&n.ceasefire!==d.year){
  n.relation="War";n.round=0;n.resolve=resistance(t,n);
  n.oldTrust=trust;d.tribes[id].trust=0;
  return save("War declared. Defend against raids or negotiate peace.");
 }
 if(action==="peace"&&r==="War"&&payStockpile(pile,{berries:6})){
  n.relation="Independent";n.ceasefire=d.year;
  d.tribes[id].trust=Math.max(0,n.oldTrust-20);
  return save("Truce signed for six berries.");
 }
 if(action==="release"&&r==="Protectorate"){
  n.relation="Independent";n.ceasefire=d.year;
  d.tribes[id].trust=n.oldTrust||0;
  return save("The territory is independent again.");
 }
 if(r!=="War"||!["strike","brace","flank"].includes(action))return null;
 const weapon=ITEMS[d.equipment.weapon]?.combat;
 if(!weapon||d.hero.age<18)return null;
 const stance=intent(n),cost=action==="brace"?4:weapon.stamina+(action==="flank"?4:0);
 if(!state.spendStamina(cost,"attack"))return null;
 const support=Math.min(6,troops(v))+Math.min(3,v.civilization?.bronze||0);
 const damage=action==="brace"?2:weapon.damage+support+(action==="flank"?3:0);
 const dealt=stance==="Guard"&&action!=="flank"?Math.ceil(damage/2):damage;
 const incoming=stance==="Charge"?12:stance==="Guard"?4:0;
 n.resolve=Math.max(0,n.resolve-dealt);n.round++;
 const hit=n.resolve===0||action==="brace"?0:incoming;
 if(action!=="brace")state.wearEquippedTool();
 if(!n.resolve){
  n.relation="Protectorate";
  return save("The defenders yielded. You control the territory and receive annual tribute.");
 }
 const result=save("Defender resolve −"+dealt+". Your health −"+hit+".");
 if(hit)state.damageHero(hit,"battle at "+t.name);
 return result;
}
export function yearAbroad(d){
 const v=d.village,pile=v.stockpile,events=[];
 if(!pile)return events;
 for(const [id,record] of Object.entries(d.tribes)){
  if(!record.discovered||record.status!=="active")continue;
  const n={...embassy(v,id)},name=n.name||"A neighboring tribe";
  if(n.relation==="War"){
   const defense=troops(v)+(v.civilization?.bronze||0)+(v.buildings.some(b=>b.kind==="council")?2:0);
   const lost=Math.min(pile.items.berries||0,Math.max(0,4+n.rank-defense));
   pile.items.berries=(pile.items.berries||0)-lost;
   n.losses+=lost;
   events.push(lost?name+" raided "+lost+" berries.":"Your settlement held off a raid.");
  }else if(n.relation==="Protectorate"){
   const tribute=Math.min(2+n.rank,stockpileSpace(pile));
   pile.items.wood=(pile.items.wood||0)+tribute;
   events.push(name+" delivered "+tribute+" timber in tribute.");
  }else{
   if(n.relation==="Ally"){
    d.culture++;
    const delivery=runRoute(d,id,n);
    if(delivery)events.push(name+" · "+delivery);
   }
   if(n.rank<3&&seededRandom(d.year+":"+id)()<.22)n.rank++;
  }
  (v.nations??={})[id]=n;
 }
 return events;
}
export function embassyView(state,progress,esc){
 const d=state.data,v=d.village,t=progress.tribe,n=embassy(v,t.id);
 const button=(key,label,disabled=false)=>'<button type="button" data-action="foreign-'+key+'" '+(disabled?"disabled":"")+'>'+esc(label)+'</button>';
 const armed=!!ITEMS[d.equipment.weapon]?.combat;
 let body="";
 if(!v.stockpile)body="<p>Found a camp before negotiating.</p>";
 else if(n.relation==="Ally")body='<p>Receive one Culture each year. Trade once per year or invite them to join you at full trust.</p>'+
  button("exchange",n.tradeYear===d.year?"Traded this year":"Trade 3 wood for 4 stone",n.tradeYear===d.year);
 else if(n.relation==="Protectorate")body='<p>You control this territory. Annual tribute · '+(2+n.rank)+' timber, subject to storage.</p>'+button("release","Grant independence");
 else if(n.relation==="War")body='<p>Resolve '+n.resolve+' · Next move '+intent(n)+' · Support '+troops(v)+'</p>'+
  '<p>Health '+Math.ceil(d.survival.health)+' · Stamina '+Math.floor(d.survival.stamina)+'</p>'+
  '<p>Brace against a charge. Flank a guard. Strike while they regroup. Leave the encounter to recover.</p>'+
  button("strike","Strike",!armed)+button("brace","Brace · avoid damage",!armed)+button("flank","Flank · costs 4 extra stamina",!armed)+button("peace","Offer peace · 6 stored berries");
 else body=button("ally","Form alliance · 65 trust",progress.trust<65)+
  '<details><summary>Military options</summary><p>War costs trust and risks injury, death and annual raids. Equip a weapon first. Victory claims this territory without relocating the population.</p>'+
  button("declare","Declare war",!armed||d.hero.age<18||n.ceasefire===d.year)+'</details>';
 return '<div class="entry"><h3>'+esc(n.relation)+' · Settlement level '+n.rank+'</h3>'+body+'</div>';
}
