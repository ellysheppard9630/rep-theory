const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../src/model.js');
const now=new Date(2026,11,31,12);
test('synthetic seed is valid, deterministic and labeled',()=>{
 const a=M.demo(now),b=M.demo(now);assert.deepEqual(a,b);assert.ok(a.length>40);
 assert.equal(new Set(a.map(x=>x.id)).size,a.length);
 assert.ok(a.every(x=>x.demo&&M.validate(x)));assert.ok(a.every(x=>x.date<=M.day(now)));
});
test('date windows are inclusive and discipline filtering works',()=>{
 const a=M.demo(now),d=M.range(a,14,'Running',now);
 assert.ok(d.length>0);assert.ok(d.every(x=>x.type==='Running'&&x.date>='2026-12-18'&&x.date<='2026-12-31'));
 assert.equal(M.range([],14,'All',now).length,0);
});
test('aggregate totals and zero state',()=>{
 assert.deepEqual(M.metrics([]),{sessions:0,minutes:0,distance:0,volume:0,effort:0});
 const data=[{duration:30,distance:3,weight:0,reps:0,effort:6},{duration:60,distance:0,weight:100,reps:5,effort:8}];
 assert.deepEqual(M.metrics(data),{sessions:2,minutes:90,distance:3,volume:500,effort:7});
});
test('weekly buckets partition filtered volume',()=>{
 const d=M.range(M.demo(now),42,'All',now);
 const buckets=M.weeks(d,6,now);
 assert.equal(buckets.length,6);assert.equal(buckets.reduce((s,b)=>s+M.TYPES.reduce((a,t)=>a+b[t],0),0),M.metrics(d).minutes);
});
test('PRs distinguish rep counts, benchmark time, rounds, pace, distance',()=>{
 const base={date:'2026-12-31',duration:30,effort:7,demo:false};
 const d=[
 {...base,type:'Weightlifting',name:'Squat',weight:100,reps:5},
 {...base,type:'Weightlifting',name:'squat',weight:120,reps:5},
 {...base,type:'Weightlifting',name:'Squat',weight:150,reps:1},
 {...base,type:'CrossFit',name:'Fran',score:'5:12',rounds:10},
 {...base,type:'CrossFit',name:'Fran',score:'4:08',rounds:12},
 {...base,type:'Running',name:'Run',duration:30,distance:3},
 {...base,type:'Running',name:'Run',duration:32,distance:4}
 ].map(M.validate);
 const r=M.records(d);assert.equal(r.length,6);
 assert.equal(r.find(x=>x.group==='5 reps').value,120);
 assert.equal(r.find(x=>x.group==='1 reps').value,150);
 assert.equal(r.find(x=>x.metric==='Best time').value,248);
 assert.equal(r.find(x=>x.metric==='Most rounds').value,12);
 assert.equal(r.find(x=>x.metric==='Fastest pace').value,480);
 assert.equal(r.find(x=>x.metric==='Longest distance').value,4);
 assert.equal(M.formatRecord(r.find(x=>x.metric==='Fastest pace')),'8:00 /mi');
});
test('validation rejects malformed dates, insufficient results and invalid scores',()=>{
 const base={id:'test',type:'Running',name:'Easy run',date:'2026-12-31',duration:32,effort:5,distance:3.1};
 assert.equal(M.validate(base).distance,3.1);
 assert.equal(M.validate({...base,distance:0}),null);
 assert.equal(M.validate({...base,date:'2026-02-30'}),null);
 assert.equal(M.validate({...base,effort:11}),null);
 assert.equal(M.validate({...base,duration:0}),null);
 assert.equal(M.validate({...base,type:'CrossFit',score:'1:99'}),null);
 assert.equal(M.validate({...base,type:'Weightlifting',weight:100,reps:0}),null);
 assert.equal(M.validate({...base,name:' '}),null);
});

test('calendar month aligns Monday-first, handles leap years and year rollover',()=>{
 const g=M.activityByDay([]);
 const feb=M.calendarMonth(g,'2024-02');
 assert.equal(feb.leading,3);assert.equal(feb.days.length,29);assert.equal(feb.trailing,3);
 assert.equal(feb.days[28].date,'2024-02-29');
 assert.equal(M.shiftMonth('2026-12',1),'2027-01');
 assert.equal(M.shiftMonth('2027-01',-1),'2026-12');
 assert.equal(M.calendarMonth(g,'2027-02').leading,0);
});
test('day activity aggregates multiple sessions without mixing source filters',()=>{
 const base={date:'2026-12-31',duration:30,effort:7};
 const rows=[{...base,type:'Running',demo:false},{...base,type:'Weightlifting',demo:true},{...base,type:'CrossFit',demo:false,duration:45}];
 const all=M.dayActivity(M.activityByDay(rows),base.date);
 assert.equal(all.count,3);assert.equal(all.minutes,105);assert.deepEqual(all.types,M.TYPES);
 const personal=M.dayActivity(M.activityByDay(rows,'All','Personal'),base.date);
 assert.equal(personal.count,2);assert.equal(personal.minutes,75);
 assert.equal(M.dayActivity(M.activityByDay(rows,'Running','Demo'),base.date).count,0);
 assert.deepEqual(M.dayActivity(M.activityByDay(rows),'2026-12-30'),{date:'2026-12-30',sessions:[],minutes:0,count:0,types:[]});
});
test('12-week heatmap uses local days, Monday columns, duration bands and no future cells',()=>{
 const rows=[{date:'2026-12-31',duration:20,type:'Running'},{date:'2026-12-31',duration:40,type:'CrossFit'},{date:'2027-01-01',duration:99,type:'Running'}];
 const heat=M.trainingHeatmap(M.activityByDay(rows),now);
 assert.equal(heat.length,12);assert.ok(heat.every(w=>w.length===7));
 assert.equal(heat[0][0].date,'2026-10-12');
 assert.equal(heat[11][3].date,'2026-12-31');
 assert.equal(heat[11][3].minutes,60);assert.equal(heat[11][3].level,3);
 assert.equal(heat[11][4],null);assert.equal(heat[11][5],null);assert.equal(heat[11][6],null);
 assert.deepEqual([0,0.5,29,30,59,60,89,90,200].map(M.heatLevel),[0,1,1,2,2,3,3,4,4]);
});
test('streaks count unique days, skip future workouts and allow yesterday grace',()=>{
 const dates=['2026-12-21','2026-12-22','2026-12-23','2026-12-29','2026-12-30','2026-12-30','2027-01-01'];
 const rows=dates.map(date=>({date,duration:30,type:'Running'}));
 assert.deepEqual(M.trainingConsistency(M.activityByDay(rows),now),{currentStreak:2,longestStreak:3,weekDays:2});
 assert.deepEqual(M.trainingConsistency(M.activityByDay([...rows,{date:'2026-12-31',duration:10,type:'CrossFit'}]),now),{currentStreak:3,longestStreak:3,weekDays:3});
 assert.equal(M.trainingConsistency(M.activityByDay(rows),new Date(2027,0,4,12)).currentStreak,0);
 assert.deepEqual(M.trainingConsistency(M.activityByDay([]),now),{currentStreak:0,longestStreak:0,weekDays:0});
});
test('local calendar day arithmetic stays contiguous across DST transitions',()=>{
 const march=M.calendarMonth(M.activityByDay([]),'2026-03');
 assert.equal(march.days.length,31);
 assert.deepEqual(march.days.map(x=>x.date),Array.from({length:31},(_,i)=>'2026-03-'+String(i+1).padStart(2,'0')));
 const heat=M.trainingHeatmap(M.activityByDay([]),new Date(2026,2,10,12)).flat().filter(Boolean);
 assert.equal(new Set(heat.map(x=>x.date)).size,heat.length);
 assert.equal(heat.at(-1).date,'2026-03-10');
});
