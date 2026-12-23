import {normalizeAppearance} from "./characters.js?v=life1";
import {normalizePractice} from "./childhood.js?v=life1";
/**
 * Persisted village resident identities, home assignments and life events.
 * Relationships in Phase 3 are factual shared histories, not invented kinship.
 */
import {BUILDINGS,VILLAGE_START_CAPACITY} from "./settlement.js?v=20261222homes";
import {upgradedHutBeds} from "./village-development.js?v=20261222homes";
import {validVillagerJob,VILLAGER_JOBS} from "./villager-jobs.js?v=20261114jobs2";
import {normalizeCargo,normalizeHaulPosition,transferCargo} from "./villager-hauling.js?v=20261114haul1";
import {normalizedEnergy,normalizedResting} from "./villager-routines.js?v=20261115life1";
import {normalizedHunger,normalizedLastMeal} from "./villager-nutrition.js?v=20261115food1";

export const NATURAL_DEATH_AGE=100;
export const DECEASED_HISTORY_LIMIT=100;
export const CAMP_HOME="camp";
export const CAMP_RESIDENT_BEDS=VILLAGE_START_CAPACITY-1; // Founder uses one of five camp places.
const LEGACY=[["Tala","female"],["Bren","male"],["Kira","female"],["Oren","male"]];
const VALID_ID=/^(born:\d+|legacy:resident:\d+|tribe:-?\d+,-?\d+:member:\d+)$/;
const text=(value,max)=>String(value??"").trim().slice(0,max);
const safeYear=(value,fallback=-12000)=>{
 const n=Number(value);
 return Number.isFinite(n)&&Math.abs(n)<1000000?Math.trunc(n):fallback;
};
export function legacyResidents(count){
 const n=Math.max(0,Math.min(60,Math.floor(Number(count)||0)));
 return Array.from({length:n},(_,i)=>({
  id:"legacy:resident:"+i,
  name:LEGACY[i]?.[0]||"Settler "+(i+2),
  sex:LEGACY[i]?.[1]||(i%2?"male":"female"),
  age:24+i%18,originTribeId:null,recruitment:"legacy",role:"resident",
  joinedYear:-12000,homeId:null,job:"idle",energy:100,resting:false,hunger:100,lastMeal:null,cargo:{},haulPosition:null,memories:[]
 }));
}
export function normalizeResidents(raw,max=100){
 if(!Array.isArray(raw))return [];
 const used=new Set(),result=[];
 for(const resident of raw){
  if(!resident||typeof resident!=="object"||Array.isArray(resident))continue;
  const id=text(resident.id,110);
  if(!VALID_ID.test(id)||used.has(id))continue;
  const name=text(resident.name,60);
  if(!name)continue;
  used.add(id);
  const age=Number(resident.age),year=safeYear(resident.joinedYear);
  const practice=normalizePractice(resident.practice);
  const fromTribe=id.startsWith("tribe:");
  const born=id.startsWith("born:");
  const recruitment=born?"born":fromTribe?"peaceful":"legacy";
  const memories=Array.isArray(resident.memories)?resident.memories.filter(m=>m&&typeof m==="object"&&!Array.isArray(m)).slice(-16)
    .map(m=>({year:safeYear(m.year,year),text:text(m.text,180)})).filter(m=>m.text):[];
  const parentIds=[...new Set((Array.isArray(resident.parentIds)?resident.parentIds:[])
   .filter(id=>typeof id==="string"&&(VALID_ID.test(id)||/^founder:\d+$/.test(id))&&id!==resident.id))];
  const kinParents=parentIds.slice(0,2);
  const partnerId=typeof resident.partnerId==="string"&&(VALID_ID.test(resident.partnerId)||/^founder:\d+$/.test(resident.partnerId))&&
   resident.partnerId!==id?resident.partnerId:null;
  const householdId=typeof resident.householdId==="string"&&
   /^(?:house:\d+|tribe:-?\d+,-?\d+:family:\d+)$/.test(resident.householdId)?resident.householdId:null;
  const rememberedHome=resident.homeId===CAMP_HOME?CAMP_HOME:
   typeof resident.homeId==="string"&&resident.homeId.length<=70?resident.homeId:null;
  result.push({
   id,name,sex:resident.sex==="female"?"female":"male",
   ...(born?{appearance:normalizeAppearance(resident.appearance||{}),bornAt:Number(resident.bornAt)||year,
    ...(resident.named?{named:true}:{})}:{}),
   age:Number.isFinite(age)?Math.max(born?0:1,Math.min(120,Math.floor(age))):25,
   originTribeId:fromTribe?id.slice(0,id.indexOf(":member:")):null,
   originTribeName:fromTribe?text(resident.originTribeName,80):"",
   recruitment,role:fromTribe&&(resident.role==="leader"||id.endsWith(":member:0"))?"formerLeader":"resident",
   joinedYear:year,homeId:rememberedHome,
   ...(resident.practice||age<18?{practice}:{}),
   parentIds:kinParents,partnerId,householdId,
   familyRole:["parent","child"].includes(resident.familyRole)?resident.familyRole:"individual",
   headOfHousehold:resident.headOfHousehold===true,
   job:age<18?"idle":validVillagerJob(resident.job)?resident.job:"idle",
   energy:normalizedEnergy(resident.energy),
   resting:normalizedResting(resident.resting,normalizedEnergy(resident.energy)),
   hunger:normalizedHunger(resident.hunger),lastMeal:normalizedLastMeal(resident.lastMeal),
   cargo:normalizeCargo(resident.cargo),haulPosition:normalizeHaulPosition(resident.haulPosition),memories
  });
  if(result.length>=Math.max(0,max))break;
 }
 return result;
}
export function housingUnits(village){
 const homes=[{id:CAMP_HOME,label:"Communal camp",capacity:CAMP_RESIDENT_BEDS}];
 let index=0;
 for(const building of village?.buildings||[]){
  if(building.kind!=="family")continue;
  index++;
  homes.push({id:building.id,label:"Hut "+index,capacity:upgradedHutBeds(building),
   x:building.x,z:building.z});
 }
 const residents=village?.residents||[];
 // A family's spare Hut beds stay reserved. Existing mixed homes remain
 // valid on load, but cannot accept unrelated newcomers.
 return homes.map(home=>{
  const occupants=residents.filter(r=>r.homeId===home.id);
  const reserved=home.id!==CAMP_HOME&&occupants.some(r=>r.householdId);
  return {...home,occupied:occupants.length,reserved,
   free:reserved?0:home.capacity-occupants.length};
 });
}

export function refreshHeads(village){
 const groups=new Map();
 for(const p of village.residents){
  if(!p.householdId)continue;
  if(!groups.has(p.householdId))groups.set(p.householdId,[]);
  groups.get(p.householdId).push(p);
 }
 for(const members of groups.values()){
  const head=members.find(p=>p.headOfHousehold&&p.age>=18)||
   members.reduce((a,b)=>a.age>=b.age?a:b);
  for(const p of members)p.headOfHousehold=p===head;
 }
}

function household(village,person){
 return person.householdId?village.residents.filter(p=>p.householdId===person.householdId):[person];
}

export function canMoveHome(village,person,unit){
 const group=household(village,person);
 const moving=group.filter(p=>p.homeId!==unit.id).length;
 const beds=(village.expecting||[]).filter(e=>e.householdId===person.householdId).length;
 if(!moving||unit.occupied+moving+beds>unit.capacity||beds&&unit.id===CAMP_HOME)return false;
 if(unit.id===CAMP_HOME)return true;
 if(!person.householdId)return unit.free>0;
 return !village.residents.some(p=>p.homeId===unit.id&&p.householdId!==person.householdId);
}

// Seeded tribes currently have at most one family. Try each empty Hut
// before camp, leaving enough usable beds for every independent arrival.
export function arrivalPlan(village,members){
 const homes=housingUnits(village).sort((a,b)=>
  Number(a.id===CAMP_HOME)-Number(b.id===CAMP_HOME)||a.capacity-b.capacity);
 const family=members.filter(p=>p.householdId);
 const singles=members.filter(p=>!p.householdId);
 const choices=family.length?homes.filter(h=>h.free>=family.length&&
  (h.id===CAMP_HOME||!h.occupied)):[null];
 for(const target of choices){
  const plan=new Map(family.map(p=>[p.id,target.id]));
  let i=0;
  for(const h of homes){
   const free=h!==target?h.free:h.id===CAMP_HOME?h.free-family.length:0;
   for(let bed=0;bed<free&&i<singles.length;bed++)plan.set(singles[i++].id,h.id);
  }
  if(i===singles.length)return plan;
 }
 return null;
}

export function normalizeHomes(village){
 refreshHeads(village);
 const units=housingUnits({...village,residents:[]});
 const remaining=new Map(units.map(h=>[h.id,h.capacity]));
 const waiting=[];
 for(const p of village.residents){
  if(remaining.get(p.homeId)>0)remaining.set(p.homeId,remaining.get(p.homeId)-1);
  else {p.homeId=null;waiting.push(p)}
 }
 // Repair only missing or invalid assignments. Preserve every valid
 // legacy bed, including deliberately separated or mixed households.
 for(const p of waiting){
  if(p.homeId)continue;
  const group=household(village,p).filter(r=>!r.homeId);
  const homes=housingUnits(village);
  const preferred=[...homes.slice(1),homes[0]];
  const home=preferred.find(h=>h.capacity-h.occupied>=group.length&&
   (h.id===CAMP_HOME||(!p.householdId?h.free>0:
    !village.residents.some(r=>r.homeId===h.id&&r.householdId!==p.householdId))));
  if(home)for(const r of group)r.homeId=home.id;
  else {
   const fallback=preferred.find(h=>h.occupied<h.capacity);
   if(!fallback)throw Error("Village capacity is smaller than its resident roster");
   p.homeId=fallback.id;
  }
 }
}

export function houseCampResidents(village,year){
 if(!village?.stockpile||!Array.isArray(village.residents))return 0;
 const campers=village.residents.filter(r=>r.homeId===CAMP_HOME)
  .sort((a,b)=>Number(!!b.householdId)-Number(!!a.householdId));
 let moved=0;
 for(const p of campers){
  if(p.homeId!==CAMP_HOME)continue;
  const group=household(village,p);
  const unit=housingUnits(village).find(h=>h.id!==CAMP_HOME&&
   group.every(r=>r.homeId===CAMP_HOME||r.homeId===h.id)&&canMoveHome(village,p,h));
  const count=group.filter(r=>r.homeId===CAMP_HOME).length;
  if(unit&&moveResidentHome(village,p.id,unit.id,year))moved+=count;
 }
 return moved;
}

export function moveResidentHome(village,id,newHomeId,year){
 const person=village?.residents?.find(r=>r.id===id);
 if(!person)return false;
 const homes=housingUnits(village),unit=homes.find(h=>h.id===newHomeId);
 if(!unit||!canMoveHome(village,person,unit))return false;
 for(const r of household(village,person)){
  if(r.homeId===unit.id)continue;
  const old=homes.find(h=>h.id===r.homeId)?.label||"Communal camp";
  r.homeId=unit.id;
  r.memories=[...(r.memories||[]),{year:safeYear(year),text:"Moved from "+old+" to "+unit.label+"."}].slice(-16);
 }
 return true;
}
export function assignResidentJob(village,id,job,year){
 if(!validVillagerJob(job))return false;
 const person=(village?.residents||[]).find(r=>r.id===id);
 if(!person||person.job===job||(person.age<18&&job!=="idle"))return false;
 person.job=job;
 person.memories.push({year:safeYear(year),
  text:job==="idle"?"Stopped working and returned to village life.":
   "Began working as "+VILLAGER_JOBS[job].name.toLowerCase()+"."});
 person.memories=person.memories.slice(-16);
 return true;
}
export function residentConnections(village,id){
 const person=(village?.residents||[]).find(r=>r.id===id);
 if(!person)return {clanmates:[],housemates:[]};
 const others=village.residents.filter(r=>r.id!==id);
 return {
  clanmates:person.originTribeId?others.filter(r=>r.originTribeId===person.originTribeId):[],
  housemates:others.filter(r=>r.homeId===person.homeId)
 };
}

/** Relationships of kin are stable identities, not a housemate guess. */
export function residentFamily(village,id,hero=null){
 const people=new Map((village?.residents||[]).map(person=>[person.id,person]));
 if(hero?.sourceResidentId)people.set(hero.sourceResidentId,{
  id:hero.sourceResidentId,name:hero.name,age:hero.age,
  sex:hero.appearance?.sex||"male",parentIds:hero.parentIds||[],partnerId:null,isLeader:true
 });
 const person=people.get(id);
 if(!person)return {parents:[],children:[],partner:null,headOfHousehold:false};
 const parents=(person.parentIds||[]).map(parentId=>people.get(parentId))
  .filter(Boolean);
 const children=[...people.values()].filter(other=>
  other.id!==id&&(other.parentIds||[]).includes(id));
 const partner=people.get(person.partnerId)||null;
 return {parents,children,partner,
  headOfHousehold:person.headOfHousehold===true,
  householdId:person.householdId||null};
}

/** Persist a bounded memorial without keeping deceased people in live housing. */
export function normalizeDeceasedResidents(raw){
 if(!Array.isArray(raw))return [];
 const seen=new Set(),result=[];
 for(const record of raw.slice(-DECEASED_HISTORY_LIMIT)){
  if(!record||typeof record!=="object"||Array.isArray(record))continue;
  const id=text(record.id,110),name=text(record.name,60);
  if(!VALID_ID.test(id)||!name||seen.has(id))continue;
  seen.add(id);
  result.push({id,name,age:NATURAL_DEATH_AGE,
   year:safeYear(record.year),cause:"old age"});
 }
 return result;
}
/** Advance everyone on the same calendar, vacating beds at their 100th year. */
export function ageVillageResidents(village,years,year,progress=0){
 if(!village||!Array.isArray(village.residents)||!Number.isSafeInteger(years)||years<0)return [];
 const deceased=[],living=[];
 for(const person of village.residents){
  const before=person.age;
  person.age=Number.isFinite(person.bornAt)?Math.max(before,Math.floor(year+progress-person.bornAt+1e-8)):
   Math.max(1,Math.floor(person.age)+years);
  for(const [age,note] of [[13,"Became a teen and can practice with adult workers."],
    [18,"Reached adulthood and can take a village job."]]){
   if(before<age&&person.age>=age){
    person.memories=[...(person.memories||[]),{year:safeYear(year-person.age+age),text:note}].slice(-16);
   }
  }
  if(person.age>=NATURAL_DEATH_AGE){
   if(village.stockpile)transferCargo(person.cargo,village.stockpile);
   deceased.push({id:person.id,name:person.name,age:NATURAL_DEATH_AGE,
    year:safeYear(year),cause:"old age"});
  }else living.push(person);
 }
 village.residents=living;
 refreshHeads(village);
 village.deceased=normalizeDeceasedResidents([...(village.deceased||[]),...deceased]);
 return deceased;
}
