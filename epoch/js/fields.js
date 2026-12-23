import {payStockpile,stockpileSpace} from "./stockpile.js?v=20261114development1";
import {seededRandom} from "./characters.js?v=20261113m";

export function weather(d,quarter=Math.min(3,Math.floor(d.calendarProgress*4))){
 const roll=seededRandom(d.worldSeed+":"+d.year+":weather:"+quarter)();
 const sky=quarter===3?(roll<.65?"Snow":"Frost"):roll<.3?"Rain":quarter===1&&roll>.7?"Drought":"Clear";
 return {season:["Spring","Summer","Autumn","Winter"][quarter],sky};
}
const farm=v=>v.buildings.find(b=>b.kind==="farm");
export function tend(d,action){
 const v=d.village,p=v.stockpile;
 if(!p||!farm(v))return;
 const c=v.civilization??={};
 if(action==="sow"&&d.calendarProgress<.5&&c.sown!==d.year&&payStockpile(p,{berries:3})){
  c.sown=d.year;c.growing=true;return "Berry rows planted for autumn.";
 }
 if(action==="herd"&&!c.goats&&payStockpile(p,{vines:4,berries:6})){
  c.goats=2;return "A breeding pair of wild goats settled in your pen.";
 }
 if(action==="butcher"&&c.goats>0&&stockpileSpace(p)>=3){
  c.goats--;p.items.animal_meat+=2;p.items.raw_hide++;return "Stored two portions of meat and one hide.";
 }
}
export function seasonChange(d,before){
 const v=d.village,p=v.stockpile,c=v.civilization,b=farm(v);
 if(!b||!p||!c)return;
 const notes=[];
 if(before<.5&&d.calendarProgress>=.5&&c.sown===d.year&&c.harvest!==d.year){
  const summer=weather(d,1).sky,raised=b.level===2;
  const yieldCount=14+(raised?5:0)+(c.era?4:0)+(summer==="Rain"?4:summer==="Drought"&&!raised?-7:0);
  const count=Math.min(stockpileSpace(p),yieldCount);
  p.items.berries+=count;c.harvest=d.year;c.growing=false;c.harvests=(c.harvests||0)+1;
  notes.push("Autumn harvest · "+count+" berries stored after "+summer.toLowerCase()+" weather."+(count<yieldCount?" Excess spoiled in the field.":""));
 }
 if(before<.75&&d.calendarProgress>=.75&&c.goats){
  const cost=c.goats+(weather(d,3).sky==="Snow"?2:0);
  if(payStockpile(p,{berries:cost})){
   if(c.goats>=2&&c.goats<6)c.goats++;
   notes.push("Winter feed · "+cost+" berries used. Herd size "+c.goats+".");
  }else{c.goats--;notes.push("Insufficient winter feed. One goat was lost.")}
 }
 if(notes.length)return c.report=notes.join(" ");
}
export function farmView(d,esc){
 const c=d.village.civilization||{},w=weather(d),p=d.village.stockpile;
 const button=(id,label,locked=false)=>'<button class="game-button" data-action="field-'+id+'" '+(locked?"disabled":"")+'>'+label+'</button>';
 return '<div class="entry"><h3>'+w.season+' · '+w.sky+'</h3><p>'+p.items.berries+' stored berries · '+stockpileSpace(p)+' free spaces</p>'+
 '<p>Plant in spring or summer. Autumn stores up to 14 berries before bonuses. Summer rain adds 4. Drought halves the base crop unless irrigated.</p>'+
 button("sow",c.sown===d.year?(c.harvest===d.year?"Harvested":"Growing"):"Sow · 3 berries",c.sown===d.year||d.calendarProgress>=.5)+
 '</div><div class="entry"><h3>Goats · '+(c.goats||0)+' / 6</h3><p>Winter costs one berry per goat and two extra in snow. A fed pair produces one kid per year. Shortage costs one goat.</p>'+
 (c.goats?button("butcher","Butcher one · 2 meat and 1 hide"):button("herd","Tame pair · 4 vines and 6 berries"))+'</div><p>'+esc(c.report||"")+'</p>';
}
