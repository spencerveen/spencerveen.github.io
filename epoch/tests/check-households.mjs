import assert from "node:assert/strict";
import {arrivalPlan,housingUnits,moveResidentHome,normalizeHomes,
 houseCampResidents,ageVillageResidents} from "../js/residents.js";
import {GameState} from "../js/state.js";
import {UI} from "../js/ui.js";
import {LEGACY_HOME} from "../js/stockpile.js";

const person=(id,homeId,age=20,householdId=null)=>({id,age,homeId,householdId,memories:[],cargo:{}});
const family=[person("a","camp",39,"family"),person("b","camp",31,"family"),person("c","camp",7,"family")];
const single=person("s","camp");
const v={stockpile:{items:{}},buildings:[{kind:"family",id:"hut"},{kind:"family",id:"big",level:2}],
 residents:[single,...family]};
normalizeHomes(v);
assert.deepEqual(housingUnits(v).map(h=>h.capacity),[4,4,6]);
assert(family[0].headOfHousehold);
assert.equal(houseCampResidents(v,1),4);
assert.equal(single.homeId,"big");
assert(family.every(p=>p.homeId==="hut"));
assert.equal(housingUnits(v)[1].free,0);
const before=structuredClone(v);
assert(!moveResidentHome(v,single.id,"hut",2));
assert(!moveResidentHome(v,"c","big",2));
assert.deepEqual(v,before);
assert(moveResidentHome(v,"c","camp",2));
assert(family.every(p=>p.homeId==="camp"));
family[0].homeId="hut";
normalizeHomes(v);
assert.deepEqual(family.map(p=>p.homeId),["hut","camp","camp"]);
assert.equal(houseCampResidents(v,3),2);
assert(family.every(p=>p.homeId==="hut"));
family[0].age=99;
ageVillageResidents(v,1,4);
assert(family[1].headOfHousehold);
assert.equal(v.residents.filter(p=>p.headOfHousehold).length,1);

const village={buildings:v.buildings,residents:[person("1","hut"),person("2","big"),person("3","camp"),person("4","camp")]};
assert.equal(arrivalPlan(village,family),null,"scattered beds cannot split a family");
village.residents.pop();
assert.equal(arrivalPlan(village,family).get("a"),"camp");
village.residents.shift();
assert.equal(arrivalPlan(village,[single,...family]).get("a"),"hut");

globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
const state=new GameState({slot:1,newGame:true});
const ui=Object.assign(Object.create(UI.prototype),{state});
assert.equal(ui.objective().target,"found");
assert(state.foundStockpile(LEGACY_HOME.x,LEGACY_HOME.z));
assert.equal(ui.objective().target,"stockpile");
state.data.village.buildings.push({kind:"lore",id:"building_1"});
assert.equal(ui.objective().target,"lore");
state.data.civics.push("community");
assert(!ui.objective().complete,"an early civic cannot hide missing technologies");
state.data.technologies.push("fire","tools");
state.data.village.buildings.push({kind:"family"},{kind:"council"});
assert(ui.objective().complete);
console.log("PASS household moves, legacy assignments, succession, recruitment and early objectives");
