import {VILLAGER_JOBS} from "./villager-jobs.js?v=20261114jobs2";

export const LESSON_SECONDS=30;
export const isTeen=p=>p.age>=13&&p.age<18;
export const ageStage=age=>age<3?"Infant":age<6?"Toddler":age<13?"Child":age<18?"Teen":age>=60?"Elder":"Adult";
const trade=id=>id!=="idle"&&Object.hasOwn(VILLAGER_JOBS,id);

// Always project from the original seed, never from a previously aged copy.
// Outside the village we keep the roster intact until recruitment.
export function ageCamp(tribe,record,year){
 if(!record?.discovered||record.status!=="active"||!record.familyVersion||
    !Number.isSafeInteger(record.discoveredYear)||!Number.isSafeInteger(year))return tribe;
 const elapsed=Math.max(0,year-record.discoveredYear);
 if(!elapsed)return tribe;
 return {...tribe,members:tribe.members.map(p=>({...p,age:Math.min(99,p.age+elapsed)}))};
}

export function normalizePractice(raw){
 const result={};
 for(const job of Object.keys(VILLAGER_JOBS)){
  if(trade(job)&&Number.isFinite(raw?.[job])&&raw[job]>0)
   result[job]=Math.min(LESSON_SECONDS,raw[job]);
 }
 return result;
}
export function learnedBonus(person,job){
 return person.age>=18&&trade(job)&&person.practice?.[job]>=LESSON_SECONDS ? 0.15 : 0;
}

export function chooseMentor(teen,people,pile){
 if(!isTeen(teen))return null;
 let best=null,score=Infinity;
 for(const adult of people){
  if(!(adult.age>=18)||!trade(adult.job)||teen.practice?.[adult.job]>=LESSON_SECONDS||
    adult.resting||adult.hiddenForSleep||adult.work?.moving||
    !["offDuty","socializing","working","idle","wandering"].includes(adult.work?.mode)||
    Math.hypot(adult.x-pile.x,adult.z-pile.z)>18)continue;
  const distance=Math.hypot(teen.x-adult.x,teen.z-adult.z);
  const rank=distance+(teen.parentIds?.includes(adult.id)?0:40);
  if(rank<score){score=rank;best=adult}
 }
 return best;
}

// Only the saved simulation clock awards progress. No resource is harvested.
export function practiceTrade(p,roster,activity,seconds,year){
 if(!isTeen(p)||!activity?.local||activity.mode!=="socializing"||!activity.mentorId||
    !(activity.distance<=3)||!(seconds>0)||p.resting)return false;
 const teacher=roster.find(r=>r.id===activity.mentorId);
 if(!teacher||teacher.age<18||teacher.resting||!trade(teacher.job))return false;
 const job=teacher.job;
 p.practice??={};
 const before=p.practice[job]||0;
 if(before>=LESSON_SECONDS)return false;
 p.practice[job]=Math.min(LESSON_SECONDS,before+seconds);
 if(p.practice[job]===LESSON_SECONDS){
  p.memories=[...(p.memories||[]),{year,text:"Completed "+VILLAGER_JOBS[job].name+
   " training with "+teacher.name+"."}].slice(-16);
 }
 return true;
}

export function learningSummary(person){
 const lines=Object.entries(person.practice||{}).filter(([id])=>trade(id)).map(([id,n])=>
  VILLAGER_JOBS[id].name+" · "+(n>=LESSON_SECONDS?
   (person.age<18?"Trained · 15% shorter gathering time at 18":"Trained · 15% shorter gathering time"):
   Math.floor(n)+" / "+LESSON_SECONDS+" s"+(person.age>=18?" · Incomplete":"")));
 return lines.join(" • ");
}

export function youthActivity(actor){
 const leisure=actor?.work?.leisure;
 if(!leisure)return "";
 const walking=actor.work.mode==="socialWalk";
 if(leisure.kind==="play")return walking?"Running to play":"Playing in the clearing";
 if(leisure.kind==="practice"){
  const adult=leisure.center;
  return walking?"Joining "+adult.name:"Practicing with "+adult.name+" · "+VILLAGER_JOBS[adult.job]?.name;
 }
 return "";
}

// Small local turns over the skinned idle clip. Legs keep their planted pose.
export function youthPose(bone,time,kind){
 if(kind!=="play"&&kind!=="practice")return null;
 const play=kind==="play",wave=Math.sin(time*(play?5:3.4));
 const side=bone.endsWith("_l")?-1:1;
 if(bone==="upperarm_l"||bone==="upperarm_r")
  return play?[0,.22*wave*side,side*(.35+.19*wave)]:[0,-.24-.13*wave,.08*side];
 if(bone==="lowerarm_l"||bone==="lowerarm_r")
  return [0,play?-.22+.13*side*wave:-.36+.17*wave,0];
 if(bone==="spine_02")return play?[.14*wave,0,.06*wave]:[0,.10+.05*wave,0];
 if(bone==="Head")return play?[.16*wave,0,0]:[0,.12+.06*wave,0];
 return null;
}
