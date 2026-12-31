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
