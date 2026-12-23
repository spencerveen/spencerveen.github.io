import {randomAppearance,seededRandom,normalizeAppearance} from "./characters.js?v=20261113m";
import {housingUnits,refreshHeads} from "./residents.js?v=life1";
import {availableVillageMeals,firstVillageMeal} from "./villager-nutrition.js?v=20261115food1";
import {relationshipKey,areCloseKin} from "./relationships.js?v=life1";

export const leaderId=d=>d.hero.sourceResidentId||"founder:"+d.generation;
export const now=d=>d.year+d.calendarProgress;
const roster=d=>[...d.village.residents,{...d.hero,id:leaderId(d),sex:d.hero.appearance.sex,leader:true}];
const remember=(p,year,text)=>{
 if(!p||p.leader)return;
 p.memories=[...(p.memories||[]),{year,text}].slice(-16);
};
export function recordKin(d){
 const v=d.village;
 v.ancestors??={};
 for(const p of roster(d)){
  v.ancestors[p.id]={name:p.name,parentIds:p.parentIds||[],sex:p.sex};
 }
}
export function partner(v,id){
 for(const bond of Object.values(v.relationships||{})){
  if(bond.partnerYear==null)continue;
  if(bond.a===id)return bond.b;
  if(bond.b===id)return bond.a;
 }
 return null;
}
export function eligible(d,p){
 const id=leaderId(d);
 return p&&p.age>=18&&d.hero.age>=18&&!partner(d.village,id)&&!partner(d.village,p.id)&&
  !areCloseKin({...d.hero,id},p,d.village);
}
function spendFood(v,n){
 if(availableVillageMeals(v.stockpile)<n)return false;
 for(let i=0;i<n;i++)v.stockpile.items[firstVillageMeal(v.stockpile).id]--;
 return true;
}
function together(v,a,b){
 const pair=[a,b].filter(p=>!p.leader);
 const unit=housingUnits(v).find(h=>h.id!=="camp"&&pair.every(p=>p.homeId===h.id)&&
  v.residents.filter(p=>p.homeId===h.id).every(p=>pair.includes(p)||
   (p.householdId&&pair.some(q=>q.householdId===p.householdId))));
 if(unit)return unit;
 if(pair.some(p=>p.householdId&&v.residents.some(r=>r.age<18&&r.parentIds?.includes(p.id))))return null;
 return housingUnits(v).find(h=>h.id!=="camp"&&!h.occupied);
}
function formHousehold(d,a,b,unit){
 const v=d.village;
 const members=[a,b].filter(p=>!p.leader);
 const original=members.find(p=>p.homeId===unit.id&&p.householdId)?.householdId;
 const id=original||"house:"+(v.nextHouse=(v.nextHouse||0)+1);
 for(const p of members){
  p.homeId=unit.id;p.householdId=id;p.partnerId=p===a?b.id:a.id;
  if(p.familyRole==="individual")p.familyRole="parent";
 }
 refreshHeads(v);
}
export function familyAction(d,action,id,name){
 const v=d.village,p=v.residents.find(p=>p.id===id),hero=roster(d).at(-1);
 if(!p||d.survival.gameOver)return null;
 if(action==="name"&&p.parentIds?.includes(hero.id)&&p.recruitment==="born"){
  const value=String(name||"").replace(/[<>\x00-\x1f]/g,"").trim().slice(0,24);
  if(!value||p.named)return null;
  p.name=value;p.named=true;recordKin(d);
  return "You named your child "+value+".";
 }
 if(action==="leave"&&p.age>=18&&p.householdId&&!partner(v,id)&&
    !v.residents.some(c=>c.age<18&&c.parentIds?.includes(id))&&!v.expecting?.some(e=>e.parents.includes(id))){
  const hut=housingUnits(v).find(h=>h.id!=="camp"&&!h.occupied);
  if(!hut)return null;
  p.homeId=hut.id;p.householdId=null;p.headOfHousehold=false;refreshHeads(v);
  return p.name+" moved into "+hut.label+".";
 }
 if(action==="baby"&&partner(v,hero.id)===id)return conceive(d,hero,p);
 if(!eligible(d,p))return null;
 const key=relationshipKey(hero.id,id),bond=v.relationships[key];
 if(action==="visit"){
  v.visits??={};
  const previous=v.visits[key];
  if(Number.isFinite(previous)&&now(d)-previous<.2||!spendFood(v,1))return null;
  v.visits[key]=now(d);
  const friendship=v.relationships[key]??={a:hero.id,b:id,affinity:0,socialPoints:0,talkSeconds:0,sharedYears:0,friendYear:null,partnerYear:null};
  friendship.affinity=Math.min(100,friendship.affinity+16);
  friendship.socialPoints+=16;
  if(friendship.affinity>=18)friendship.friendYear??=d.year;
  remember(p,d.year,"Shared a meal with "+hero.name+".");
  return "Shared a meal with "+p.name+".";
 }
 if(action==="marry"&&bond?.affinity>=48){
  const hut=together(v,hero,p);
  if(!hut)return null;
  formHousehold(d,hero,p,hut);
  bond.partnerYear=d.year;
  recordKin(d);
  remember(p,d.year,"Married "+hero.name+".");
  return hero.name+" and "+p.name+" married.";
 }
 return null;
}
export function birthBlock(d,a,b){
 const v=d.village;
 if(!a||!b||a.age<18||b.age<18||a.sex===b.sex||areCloseKin(a,b,v))return "Requires two unrelated adult parents, one female and one male.";
 if((a.sex==="female"?a:b).age>44)return "Pregnancy is available through age 44.";
 if([a,b].some(p=>v.expecting?.some(e=>e.parents.includes(p.id))))return "Already expecting.";
 if([a,b].some(p=>now(d)<v.recovering?.[p.id]))return "Recovering after a birth.";
 const unit=housingUnits(v).find(h=>h.id!=="camp"&&h.id===b.homeId);
 if(!unit||!b.householdId||(!a.leader&&(a.homeId!==unit.id||a.householdId!==b.householdId)))return "Move the household into a shared Hut.";
 if(unit.occupied>=unit.capacity||v.residents.length+(v.expecting?.length||0)>=60)return "No room for another child.";
 if(availableVillageMeals(v.stockpile)<v.population+4)return "Store at least "+(v.population+4)+" meals.";
 if([a,b].some(p=>(p.leader?d.survival.hunger:p.hunger)<50))return "Both parents need to be fed.";
 return "";
}
function conceive(d,a,b){
 if(birthBlock(d,a,b))return null;
 const v=d.village;
 spendFood(v,4);
 (v.expecting??=[]).push({parents:[a.id,b.id],due:now(d)+.75,
  mother:a.sex==="female"?a.id:b.id,householdId:b.householdId,homeId:b.homeId,
  traits:[a,b].map(p=>p.appearance||randomAppearance("epoch:villager:"+p.id,p.sex))});
 recordKin(d);
 return a.name+" and "+b.name+" are expecting a child.";
}
export function yearlyFamilies(d){
 const v=d.village,events=[];
 if(!v.residents.length)return events;
 recordKin(d);
 for(const p of v.residents){
  const {mood}=wellbeing(v,p);
  if(mood>=80){
   d.culture++;
   remember(p,d.year,"Helped pass on village traditions during a happy year.");
  }else if(mood<30){
   remember(p,d.year,"Struggled with hunger, fatigue or isolation.");
  }
  if(p.age>=60&&p.job!=="idle"&&mood>=50){
   d.knowledge++;
   remember(p,d.year,"Shared years of experience with younger workers.");
  }
 }
 for(const bond of Object.values(v.relationships)){
  if(bond.partnerYear==null)continue;
  const a=v.residents.find(p=>p.id===bond.a),b=v.residents.find(p=>p.id===bond.b);
  if(!a||!b||areCloseKin(a,b,v))continue;
  if(!a.householdId||a.householdId!==b.householdId){
   const unit=together(v,a,b);
   if(!unit)continue;
   formHousehold(d,a,b,unit);
   events.push(a.name+" and "+b.name+" established a household.");
  }
  if(seededRandom(d.worldSeed+":"+d.year+":"+bond.a)()<.45){
   const news=conceive(d,a,b);
   if(news)events.push(news);
  }
 }
 return events;
}
const names=["Ila","Koa","Miro","Ari","Yara","Niko","Lumi","Sora","Rin","Una","Zia","Oli"];
export function deliver(d){
 const v=d.village,events=[];
 if(!v.expecting?.length)return events;
 v.expecting=v.expecting.filter(e=>{
  if(e.due>now(d)+1e-8)return true;
  const parents=roster(d).filter(p=>e.parents.includes(p.id));
  if(!parents.some(p=>p.id===e.mother))return false;
  const home=parents.find(p=>!p.leader)?.homeId||e.homeId;
  const unit=housingUnits(v).find(h=>h.id===home);
  if(!unit||unit.id==="camp"||unit.occupied>=unit.capacity||v.residents.length>=60)return true;
  const id="born:"+(v.bornCount=(v.bornCount||0)+1);
  const rng=seededRandom(d.worldSeed+":"+id),sex=rng()<.5?"female":"male";
  const name=names[Math.floor(rng()*names.length)];
  const look=randomAppearance(id,sex);
  for(const key of ["skin","hairColor","eyes","height","build"])look[key]=e.traits[rng()<.5?0:1][key];
  look.beard=0;
  const child={id,name,sex,appearance:normalizeAppearance(look),age:0,bornAt:e.due,
   parentIds:e.parents,partnerId:null,householdId:e.householdId,familyRole:"child",headOfHousehold:false,
   homeId:unit.id,originTribeId:null,originTribeName:"",recruitment:"born",role:"resident",
   joinedYear:d.year,job:"idle",practice:{},energy:100,hunger:100,resting:false,lastMeal:null,
   cargo:{},haulPosition:null,memories:[{year:d.year,text:"Born in "+unit.label+"."}]};
  v.residents.push(child);v.population=v.residents.length+1;
  v.recovering??={};
  for(const p of parents){
   v.recovering[p.id]=e.due+2;
   remember(p,d.year,"Welcomed "+name+" into the family.");
  }
  events.push(name+" was born in "+unit.label+".");
  refreshHeads(v);recordKin(d);
  return false;
 });
 return events;
}

export function wellbeing(v,p){
 const trait=["Sociable","Industrious","Homebody","Curious"][Math.floor(seededRandom(p.id)()*4)];
 const home=p.homeId!=="camp",friends=Object.values(v.relationships||{}).filter(b=>
  (b.a===p.id||b.b===p.id)&&b.friendYear!=null).length;
 const liked=trait==="Sociable"?friends>0:trait==="Industrious"?p.job!=="idle":
  trait==="Homebody"?home:Object.keys(p.practice||{}).length>0;
 const mood=Math.round((p.energy+p.hunger)*.30+(home?12:0)+Math.min(18,friends*6)+(liked?10:0));
 return {trait,mood};
}

export function familyView(d,p,esc){
 const v=d.village,hero=roster(d).at(-1),mate=partner(v,p.id);
 const {trait,mood}=wellbeing(v,p);
 const button=(act,label)=>'<button class="game-button" data-action="family-'+act+'" data-id="'+esc(p.id)+'">'+esc(label)+'</button>';
 const e=v.expecting?.find(e=>e.parents.includes(p.id));
 const bond=v.relationships[relationshipKey(hero.id,p.id)];
 let html='<div class="entry"><h3>'+trait+' · Happiness '+mood+'%</h3>';
 html+='<p>Food, energy, housing, friendship and personality affect happiness. At 80% or more, this resident contributes one Culture each year.</p>';
 if(p.age>=60)html+='<p>Elder · Contributes one Knowledge each year while employed and at least 50% happy.</p>';
 if(e)html+='<p>Expecting a child in '+Math.max(0,Math.ceil((e.due-now(d))*12))+' months. One bed reserved.</p>';
 if(p.parentIds?.includes(hero.id)&&p.recruitment==="born"&&!p.named)
  html+='<label>Child’s name <input id="child-name" maxlength="24" value="'+esc(p.name)+'"></label>'+button("name","Confirm name");
 if(mate===hero.id){
  const reason=birthBlock(d,hero,p);
  html+='<p>Your partner · '+esc(p.name)+'</p>'+(reason?'<p>'+esc(reason)+'</p>':button("baby","Start a family · 4 meals"));
 }else if(eligible(d,p)){
  const last=v.visits?.[relationshipKey(hero.id,p.id)];
  html+='<p>Bond with you · '+(bond?.affinity||0)+' / 48 to marry</p>';
  if(bond?.affinity>=48)html+=button("marry","Marry and establish a household");
  else if(Number.isFinite(last)&&now(d)-last<.2)html+='<p>Share another meal in '+Math.ceil((.2-now(d)+last)*432)+' seconds of play.</p>';
  else html+=button("visit","Share a meal · 1 stored food");
 }
 if(!mate&&p.age>=18&&p.householdId&&!v.residents.some(c=>c.age<18&&c.parentIds?.includes(p.id)))
  html+=button("leave","Move out into an empty Hut");
 return html+'</div>';
}
export function familyBook(d,esc){
 const v=d.village;
 const active=roster(d),all={...v.ancestors};
 active.forEach(p=>all[p.id]=p);
 const name=id=>esc(all[id]?.name||"Unknown");
 const card=p=>{
  const other=partner(v,p.id);
  const children=Object.entries(all).filter(([,q])=>q.parentIds?.includes(p.id)).map(([id])=>name(id));
  return '<div class="entry"><h3>'+esc(p.name)+' · '+p.age+'</h3>'+
   (p.parentIds?.length?'<p>Parents · '+p.parentIds.map(name).join(" &amp; ")+'</p>':'')+
   (other?'<p>Partner · '+name(other)+'</p>':'')+
   (children.length?'<p>Children · '+children.join(", ")+'</p>':'')+
   (p.leader?'<p>Village leader</p>':'<button class="resident-link" data-action="view-resident" data-id="'+esc(p.id)+'">Open profile</button>')+'</div>';
 };
 return '<p>Share meals through a resident’s profile to grow closer. A couple needs a Hut and food for a baby. Children can inherit leadership as adults.</p>'+
  active.reverse().map(card).join("")+'<h3>Previous generations</h3>'+
  d.lineage.map(x=>'<p>'+esc(x.name)+' · Generation '+Number(x.gen)+'</p>').join("")+
  '<h3>Recent events</h3>'+d.history.slice(0,10).map(x=>'<p>'+esc(x)+'</p>').join("");
}
