/* Pure data functions; shared by the browser and Node tests. */
(function(root){
'use strict';
const TYPES=['CrossFit','Weightlifting','Running'];
const COLORS={CrossFit:'#ff7539',Weightlifting:'#5886fa',Running:'#22c1ad'};
const day=(date=new Date())=>{const d=new Date(date);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const offset=(date,n)=>{const d=new Date(date);d.setDate(d.getDate()+n);return d};
const parseDate=(s)=>new Date(s+'T12:00:00');
const num=(v)=>Number(v)||0;
function demo(now=new Date()){
 const plan=[
 ['Weightlifting','Back squat',55,7,155,5,0,''],['Running','Easy run',33,5,0,0,3.4,''],['CrossFit','Helen',24,8,0,0,0,'13:42'],['Weightlifting','Deadlift',50,8,205,3,0,''],['Running','Tempo run',39,8,0,0,4.2,''],['CrossFit','Cindy',25,8,0,0,0,''],['Weightlifting','Clean & jerk',50,7,95,3,0,'']];
 const out=[];for(let w=7;w>=0;w--)for(let i=0;i<plan.length;i++){if(i===6&&w%2===1||i===1&&w===4||i===4&&w===3)continue;const [type,name,duration,effort,weight,reps,distance,score]=plan[i];const age=w*7+[6,5,4,3,2,1,0][i];const gain=7-w;let wt=weight?weight+gain*5:0;let dist=distance?+(distance+gain*.12).toFixed(2):0;let sc=score?secondsString(822-gain*10):'';let rounds=name==='Cindy'?14+gain:0;out.push({id:'demo-'+w+'-'+i,date:day(offset(now,-age)),type,name,duration:duration+(w%3)*3,effort,weight:wt,reps,distance:dist,score:sc,rounds,notes:'',demo:true});}
 return out;
}
function secondsString(s){return Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0')}
function seconds(s){if(!/^\d+:\d{2}$/.test(s||''))return 0;const [m,x]=s.split(':').map(Number);return x<60?m*60+x:0}
function validate(x){
 if(!x||typeof x!=='object'||!TYPES.includes(x.type)||typeof x.name!=='string'||!x.name.trim()||x.name.length>80||!/^\d{4}-\d{2}-\d{2}$/.test(x.date||'')||!Number.isFinite(+parseDate(x.date))||day(parseDate(x.date))!==x.date)return null;
 const duration=+x.duration,effort=+x.effort;if(!Number.isFinite(duration)||duration<1||duration>600||!Number.isInteger(effort)||effort<1||effort>10)return null;
 const weight=x.type==='Weightlifting'?num(x.weight):0,reps=x.type==='Weightlifting'?num(x.reps):0,distance=x.type==='Running'?num(x.distance):0,rounds=x.type==='CrossFit'?num(x.rounds):0,score=x.type==='CrossFit'&&typeof x.score==='string'?x.score.trim():'';
 if(weight<0||weight>2000||reps<0||reps>500||!Number.isInteger(reps)||distance<0||distance>300||rounds<0||rounds>500||!Number.isInteger(rounds)||score&&!seconds(score))return null;
 if(x.type==='Weightlifting'&&(!weight||!reps)||x.type==='Running'&&!distance)return null;
 return {id:typeof x.id==='string'&&x.id?x.id:globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random(),date:x.date,type:x.type,name:x.name.trim(),duration,effort,weight,reps,distance,rounds,score,notes:typeof x.notes==='string'?x.notes.slice(0,600):'',demo:!!x.demo};
}
function range(data,days,type='All',now=new Date()){const start=day(offset(now,-days+1)),end=day(now);return data.filter(x=>x.date>=start&&x.date<=end&&(type==='All'||x.type===type))}
function metrics(data){return {sessions:data.length,minutes:data.reduce((s,x)=>s+x.duration,0),distance:data.reduce((s,x)=>s+x.distance,0),volume:data.reduce((s,x)=>s+x.weight*x.reps,0),effort:data.length?data.reduce((s,x)=>s+x.effort,0)/data.length:0}}
function weeks(data,count=6,now=new Date()){return Array.from({length:count},(_,i)=>{const end=offset(now,-7*(count-1-i)),start=offset(end,-6);const a=data.filter(x=>x.date>=day(start)&&x.date<=day(end));return {label:start.toLocaleDateString('en-US',{month:'short',day:'numeric'}),...Object.fromEntries(TYPES.map(t=>[t,a.filter(x=>x.type===t).reduce((s,x)=>s+x.duration,0)]))}})}
function records(data){const best=new Map();function add(x,metric,value,unit,lower=false,group=''){if(!value)return;const key=x.type+'|'+x.name.toLowerCase()+'|'+metric+'|'+group;const old=best.get(key);if(!old||(lower?value<old.value:value>old.value)){best.set(key,{...x,metric,value,unit,group})}}
 for(const x of data){if(x.type==='Weightlifting')add(x,'Heaviest set',x.weight,'lb',false,String(x.reps)+' reps');if(x.type==='Running'){add(x,'Longest distance',x.distance,'mi');add(x,'Fastest pace',x.duration*60/x.distance,'/mi',true)}if(x.type==='CrossFit'){add(x,'Best time',seconds(x.score),'',true);add(x,'Most rounds',x.rounds,'rounds')}}
 return [...best.values()].sort((a,b)=>b.date.localeCompare(a.date)||a.name.localeCompare(b.name))}
function formatRecord(r){return r.metric==='Best time'?secondsString(r.value):r.metric==='Fastest pace'?secondsString(Math.round(r.value))+' /mi':Number(r.value.toFixed(2)).toLocaleString('en-US')+' '+r.unit}
// Local date arithmetic at noon avoids DST and UTC day shifts.
function activityByDay(data,type='All',source='All'){
 const grouped=new Map();
 for(const x of data){
  if(type!=='All'&&x.type!==type||source==='Demo'&&!x.demo||source==='Personal'&&x.demo)continue;
  if(!grouped.has(x.date))grouped.set(x.date,[]);
  grouped.get(x.date).push(x);
 }
 return grouped;
}
function dayActivity(grouped,date){
 const sessions=grouped.get(date)||[];
 return {date,sessions,minutes:sessions.reduce((sum,x)=>sum+x.duration,0),count:sessions.length,types:TYPES.filter(t=>sessions.some(x=>x.type===t))};
}
function shiftMonth(month,delta){
 const d=parseDate(month+'-01');d.setMonth(d.getMonth()+delta);return day(d).slice(0,7);
}
function calendarMonth(grouped,month){
 const start=parseDate(month+'-01'),next=parseDate(shiftMonth(month,1)+'-01');
 const leading=(start.getDay()+6)%7,days=[];
 for(let d=start;d<next;d=offset(d,1))days.push(dayActivity(grouped,day(d)));
 return {month,leading,days,trailing:(7-(leading+days.length)%7)%7};
}
function heatLevel(minutes){return minutes<=0?0:minutes<30?1:minutes<60?2:minutes<90?3:4}
function trainingHeatmap(grouped,now=new Date()){
 const today=day(now),monday=offset(parseDate(today),-((parseDate(today).getDay()+6)%7));
 const first=offset(monday,-77);
 return Array.from({length:12},(_,w)=>Array.from({length:7},(_,i)=>{
  const date=day(offset(first,w*7+i));if(date>today)return null;
  const a=dayActivity(grouped,date);return {...a,level:heatLevel(a.minutes)};
 }));
}
function trainingConsistency(grouped,now=new Date()){
 const today=day(now),yesterday=day(offset(parseDate(today),-1));
 const dates=[...grouped.keys()].filter(d=>d<=today&&grouped.get(d).length).sort();
 let longest=0,run=0,prev=null;
 for(const d of dates){run=prev&&day(offset(parseDate(prev),1))===d?run+1:1;longest=Math.max(longest,run);prev=d;}
 const monday=day(offset(parseDate(today),-((parseDate(today).getDay()+6)%7)));
 return {currentStreak:prev===today||prev===yesterday?run:0,longestStreak:longest,weekDays:dates.filter(d=>d>=monday).length};
}
const api={activityByDay,dayActivity,shiftMonth,calendarMonth,heatLevel,trainingHeatmap,trainingConsistency,TYPES,COLORS,day,offset,demo,validate,range,metrics,weeks,records,formatRecord,secondsString};
if(typeof module!=='undefined')module.exports=api;else root.RT=api;
})(typeof window!=='undefined'?window:globalThis);
