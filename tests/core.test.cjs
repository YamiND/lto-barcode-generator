const {test}=require('node:test');const assert=require('node:assert/strict');const L=require('../core.js');
test('six supported media IDs and zero padding',()=>{
 for(const [generation,regular,worm] of [[8,'L8','LY'],[9,'L9','LZ'],[10,'LA','LH']]){
  for(const [kind,media] of [['regular',regular],['worm',worm]]){
   const b=L.batch({generation,kind,start:1});assert.deepEqual(b.errors,[]);assert.equal(b.labels[0].code,'B00001'+media);assert.equal(b.labels[31].code,'B00032'+media);
  }
 }
});
test('prefix/suffix consume digit positions without truncation',()=>{
 assert.equal(L.batch({prefix:'AB',suffix:'Z',start:12,quantity:1}).labels[0].volume,'AB012Z');
 assert.ok(L.batch({prefix:'ABCDE',suffix:'Z'}).errors.length);
 assert.ok(L.batch({prefix:'B',start:99999,quantity:2}).errors.length);
 assert.equal(L.batch({prefix:'B',start:99999,quantity:1}).labels[0].volume,'B99999');
 assert.ok(L.batch({prefix:'B&'}).errors.length);
});
test('limits reject non-integers, NaN, negatives and excess quantities',()=>{
 for(const raw of [{start:''},{quantity:''},{quantity:201},{quantity:0},{start:1.5},{start:-1},{start:NaN},{skip:32},{skip:1.1},{offsetX:Infinity},{barcodeScale:.5}])assert.ok(L.batch(raw).errors.length,JSON.stringify(raw));
});
test('page boundaries and skipped slots preserve column order',()=>{
 const b=L.batch({start:1,quantity:33,skip:31});assert.equal(b.pages,2);
 const first=L.sheetSVG(b,0),second=L.sheetSVG(b,1);assert.ok(first.includes('<title>B00001LY</title>'));assert.ok(!first.includes('<title>B00002LY</title>'));assert.ok(second.includes('<title>B00002LY</title>'));assert.ok(second.includes('<title>B00033LY</title>'));
 assert.equal((second.match(/<title>/g)||[]).length,32);
 assert.equal(L.batch({quantity:200,skip:31}).pages,8);
});
test('Code 39 physical dimensions include quiet zones and safe height',()=>{
 const e=L.encode('B00001LY');assert.equal(e.bars.length,50);assert.ok(Math.abs(e.width-64.0845)<.000001);assert.ok(e.width+2*e.quiet<76.2);
 for(const c of Object.values(L.TABLE)){assert.equal(c.length,9);assert.equal([...c].filter(x=>x==='w').length,3);}
 assert.equal(e.bars[0].width,.423);assert.ok(L.batch({checksum:true}).errors.length,'unsafe check digit must be blocked');
 const b=L.batch({});assert.ok(L.sheetSVG(b,0).includes('height="11.1"'));
});
test('comments are escaped and preview outlines never leak to normal print',()=>{
 const b=L.batch({comment:'<script>alert("x")</script>'});const svg=L.sheetSVG(b,0);assert.ok(svg.includes('&lt;script&gt;'));assert.ok(!svg.includes('<script>'));assert.ok(!svg.includes('stroke-dasharray'));assert.ok(L.sheetSVG(b,0,{guides:true}).includes('stroke-dasharray'));
 assert.ok(L.sheetSVG(L.batch({debug:true}),0).includes('stroke-dasharray'));
});

test('sequence fills down the left column before moving right',()=>{
 const b=L.batch({start:1,quantity:33});
 const positions=page=>[...L.sheetSVG(b,page).matchAll(/<g transform="translate\(([^ ]+) ([^)]+)\)"><title>([^<]+)<\/title>/g)].map(m=>({x:Number(m[1]),y:Number(m[2]),code:m[3]}));
 const p=positions(0);
 assert.equal(p[0].code,'B00001LY');
 assert.equal(p[15].code,'B00016LY');
 assert.equal(p[16].code,'B00017LY');
 assert.equal(p[31].code,'B00032LY');
 assert.equal(p[0].x,p[15].x);
 assert.equal(p[0].y,p[16].y);
 assert.ok(p[16].x>p[0].x);
 assert.ok(Math.abs(p[15].y-p[0].y-15*L.STOCK.pitchY)<.00001);
 assert.equal(positions(1)[0].code,'B00033LY');
 const skipped=L.sheetSVG(L.batch({start:1,quantity:2,skip:15}),0);
 const matches=[...skipped.matchAll(/<g transform="translate\(([^ ]+) ([^)]+)\)"><title>/g)];
 assert.ok(Number(matches[1][1])>Number(matches[0][1]));
 assert.ok(Number(matches[1][2])<Number(matches[0][2]));
});

test('cleaning defaults to CLN001CU with universal media independent of generation',()=>{
 for(const generation of ['8','9','10','universal']){
  const b=L.batch({kind:'cleaning',generation,quantity:3});
  assert.deepEqual(b.errors,[]);
  assert.equal(b.settings.generation,'universal');
  assert.deepEqual(b.labels.map(l=>l.code),['CLN001CU','CLN002CU','CLN003CU']);
  assert.equal(b.next,4);
  assert.equal(L.encode(b.labels[0].code).payload,'CLN001CU');
 }
});
test('cleaning sequence limits and naming are validated',()=>{
 assert.equal(L.batch({kind:'cleaning',start:999,quantity:1}).labels[0].code,'CLN999CU');
 assert.ok(L.batch({kind:'cleaning',start:999,quantity:2}).errors.length);
 assert.ok(L.batch({kind:'cleaning',prefix:'B'}).errors.length);
 assert.ok(L.batch({kind:'cleaning',suffix:'X'}).errors.length);
});
test('cleaning records restore unchanged and render CU on preview and print sheets',()=>{
 const original=L.batch({kind:'cleaning',quantity:33});
 const restored=L.batch(JSON.parse(JSON.stringify(original.settings)));
 assert.deepEqual(restored,original);
 const svg=L.sheetSVG(restored,0);
 assert.ok(svg.includes('<title>CLN001CU</title>'));
 assert.ok(svg.includes('>CU</text>'));
 assert.ok(!svg.includes('>LY</text>'));
 assert.equal((svg.match(/<title>/g)||[]).length,32);
 assert.ok(L.sheetSVG(restored,1).includes('<title>CLN033CU</title>'));
 const next=L.batch({...restored.settings,start:restored.next});
 assert.equal(next.labels[0].code,'CLN034CU');
});
