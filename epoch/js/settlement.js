import {LEGACY_HOME} from "./stockpile.js?v=20261114development1";
import {upgradedHutBeds} from "./village-development.js?v=fields1";
// Stone Age building types and original plot coordinates kept solely to
// migrate existing constructed villages. New construction uses free 2m grid.
export const BUILDINGS={
 farm:{name:"Farmstead",short:"Agriculture",description:"Sow berries and raise goats.",cost:{wood:12,stone:6,vines:4},requires:["farming"],capacity:0},
 family:{name:"Hut",short:"Housing",description:"A home for up to four villagers. Click to see who lives here and their housing information.",cost:{wood:10,stone:6},requires:[],capacity:4},
 hearth:{name:"Cooking Hearth",short:"Cooking",description:"A communal firepit with a roasting spit. Cook hunted meat and berries into nourishing meals.",cost:{wood:6,stone:5},requires:["fire"],capacity:0},
 lore:{name:"Toolmaker's Shelter",short:"Technology",description:"Your place of discovery. Click this shelter to open Technology and research your first advances.",cost:{wood:12,stone:8},requires:[],capacity:0},
 council:{name:"Council Lodge",short:"Leadership",description:"Your tribal council. Click it to assign jobs, organize housing, plan succession and preserve traditions across generations.",cost:{wood:14,stone:8},requires:[],capacity:0}
};
export const PLOTS=[
 {id:"family_1",kind:"family",x:-8,z:4,rotation:0},
 {id:"family_2",kind:"family",x:-15,z:4,rotation:-.3},
 {id:"hearth_1",kind:"hearth",x:-5,z:-3,rotation:0},
 {id:"lore_1",kind:"lore",x:2,z:12,rotation:.2},
 {id:"council_1",kind:"council",x:1,z:-13,rotation:-.3}
];
export const PLOT_BY_ID=Object.fromEntries(PLOTS.map(plot=>[plot.id,plot]));
export const VILLAGE_START_POPULATION=1; // The founder starts alone; recruitment comes later.
export const VILLAGE_START_CAPACITY=5;   // Temporary sleeping places around camp.
export function emptyVillage(){return {plots:{},buildings:[],nextBuildingNumber:1,population:VILLAGE_START_POPULATION,residents:[],deceased:[],relationships:{},stockpile:null}}
/** Keep plot IDs stable, but move their starter blueprint with the home base. */
export function plotAtHome(village,id){
 const plot=PLOT_BY_ID[id];
 if(!plot)return null;
 const home=village?.stockpile;
 if(!home)return {...plot};
 return {...plot,x:plot.x+(home.x-LEGACY_HOME.x),z:plot.z+(home.z-LEGACY_HOME.z)};
}
export function villagePlots(village){return PLOTS.map(p=>plotAtHome(village,p.id))}
export function capacity(village){
 if(Array.isArray(village?.buildings))
  return VILLAGE_START_CAPACITY+
   village.buildings.filter(building=>building.kind==="family").reduce((beds,building)=>
    beds+upgradedHutBeds(building),0);
 return VILLAGE_START_CAPACITY+PLOTS.reduce((sum,plot)=>
  sum+(village?.plots?.[plot.id]==="family"?BUILDINGS.family.capacity:0),0);
}
export function villagePlotType(village,id){return village?.plots?.[id]||null}
