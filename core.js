/* Client-side LTO labels. GPL-3.0-or-later; see NOTICE.md. */
(function(root){
'use strict';
const ALPHABET='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%';
const patterns=['nnnwwnwnn','wnnwnnnnw','nnwwnnnnw','wnwwnnnnn','nnnwwnnnw','wnnwwnnnn','nnwwwnnnn','nnnwnnwnw','wnnwnnwnn','nnwwnnwnn','wnnnnwnnw','nnwnnwnnw','wnwnnwnnn','nnnnwwnnw','wnnnwwnnn','nnwnwwnnn','nnnnnwwnw','wnnnnwwnn','nnwnnwwnn','nnnnwwwnn','wnnnnnnww','nnwnnnnww','wnwnnnnwn','nnnnwnnww','wnnnwnnwn','nnwnwnnwn','nnnnnnwww','wnnnnnwwn','nnwnnnwwn','nnnnwnwwn','wwnnnnnnw','nwwnnnnnw','wwwnnnnnn','nwnnwnnnw','wwnnwnnnn','nwwnwnnnn','nwnnnnwnw','wwnnnnwnn','nwwnnnwnn','nwnwnwnnn','nwnwnnnwn','nwnnnwnwn','nnnwnwnwn'];
const TABLE=Object.fromEntries([...ALPHABET].map((c,i)=>[c,patterns[i]])); TABLE['*']='nwnnwnwnn';
const MEDIA={8:{regular:'L8',worm:'LY'},9:{regular:'L9',worm:'LZ'},10:{regular:'LA',worm:'LH'}};
const STOCK={width:215.9,height:279.4,labelWidth:76.2,labelHeight:15.875,columns:2,rows:16,left:60.75/72*25.4,top:12.7,pitchX:(335.2998-60.75)/72*25.4,pitchY:15.875};
const COLORS=['#ff0000','#ffff00','#00ff00','#00d7ff','#adaaad','#ff8200','#ff41ad','#42aa42','#ffaa42','#ad00d6'];
const defaults={generation:'8',kind:'worm',prefix:'B',suffix:'',start:1,quantity:32,skip:0,comment:'',commentOffset:0,orientation:'bottom',fontScale:1,barcodeScale:1,scheme:'full',prefixColor:'#ffffff',suffixColor:'#ffffff',customPrefix:false,customSuffix:false,offsetX:0,offsetY:0,inset:0.5,debug:false,hideInfo:true,checksum:false};
function encode(value,checksum=false,scale=1){
 if(!/^[A-Z0-9]+$/.test(value)) throw Error('Barcode must contain uppercase letters and numbers.');
 const check=ALPHABET[[...value].reduce((s,c)=>s+ALPHABET.indexOf(c),0)%43];
 const payload=value+(checksum?check:'');
 let x=0; const bars=[]; const narrow=.423*scale;
 [...('*'+payload+'*')].forEach((c,index,chars)=>{[...TABLE[c]].forEach((w,i)=>{const width=narrow*(w==='w'?2.75:1); if(i%2===0) bars.push({x,width}); x+=width;}); if(index<chars.length-1)x+=narrow;});
 return {bars,width:x,narrow,quiet:10*narrow,payload,check};
}
function mediaID(s){return s.kind==='cleaning'?'CU':MEDIA[s.generation]?.[s.kind];}
function settings(raw){const s={...defaults,...(raw?.kind==='cleaning'?{generation:'universal',prefix:'CLN',suffix:'',start:1}:{}),...raw};if(s.kind==='cleaning')s.generation='universal'; for(const k of ['start','quantity','skip','commentOffset','fontScale','barcodeScale','offsetX','offsetY','inset'])s[k]=s[k]===''?NaN:Number(s[k]);s.prefix=String(s.prefix).toUpperCase();s.suffix=String(s.suffix).toUpperCase();return s;}
function batch(raw){
 const s=settings(raw); const errors=[];
 if(!mediaID(s))errors.push('Select a supported tape generation and type.');
 if(s.kind==='cleaning'&&(s.prefix!=='CLN'||s.suffix!==''))errors.push('Cleaning labels use the CLN prefix, three sequence digits, and no suffix.');
 if(!/^[A-Z0-9]*$/.test(s.prefix+s.suffix))errors.push('Prefix and suffix may contain only A–Z and 0–9.');
 const digits=6-s.prefix.length-s.suffix.length;
 if(digits<1)errors.push('Prefix and suffix must leave at least one digit in the six-character volume ID.');
 if(!Number.isInteger(s.start)||s.start<0)errors.push('Start must be a whole number of zero or greater.');
 if(!Number.isInteger(s.quantity)||s.quantity<1||s.quantity>200)errors.push('Quantity must be between 1 and 200.');
 if(digits>0&&s.start+s.quantity-1>=10**digits)errors.push(`This sequence has room for ${digits} digit${digits===1?'':'s'}. Reduce the start, quantity, prefix, or suffix.`);
 if(!Number.isInteger(s.skip)||s.skip<0||s.skip>31)errors.push('Skip must be a whole number from 0 to 31.');
 for(const [key,min,max,label] of [['fontScale',.6,1.3,'Text scale'],['barcodeScale',.95,1.03,'Barcode scale'],['offsetX',-5,5,'Horizontal offset'],['offsetY',-5,5,'Vertical offset'],['inset',0,3,'Horizontal inset'],['commentOffset',-5,5,'Comment offset']])if(!Number.isFinite(s[key])||s[key]<min||s[key]>max)errors.push(`${label} must be between ${min} and ${max}.`);
 if(String(s.comment).length>140)errors.push('Comment must be 140 characters or fewer.');
 if(!['bottom','top'].includes(s.orientation))errors.push('Select a text orientation.');
 if(!['full','numbers','mono','comment'].includes(s.scheme))errors.push('Select a color layout.');
 if(!/^#[0-9a-f]{6}$/i.test(s.prefixColor)||!/^#[0-9a-f]{6}$/i.test(s.suffixColor))errors.push('Choose valid prefix and suffix colors.');
 if(!errors.length){const e=encode('000000'+mediaID(s),s.checksum,s.barcodeScale);if(e.width+2*e.quiet>STOCK.labelWidth-2*s.inset)errors.push('The barcode and quiet zones will not fit. Remove the check digit, reduce the inset, or restore barcode scale to 1.');}
 if(errors.length)return {settings:s,errors,labels:[]};
 const labels=Array.from({length:s.quantity},(_,i)=>{const volume=s.prefix+String(s.start+i).padStart(digits,'0')+s.suffix;return {volume,media:mediaID(s),code:volume+mediaID(s)};});
 return {settings:s,errors,labels,pages:Math.ceil((s.skip+s.quantity)/32),next:s.start+s.quantity};
}
function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));}
const n=v=>Number(v.toFixed(5));
function labelSVG(label,s,x=0,y=0){
 const e=encode(label.code,s.checksum,s.barcodeScale); const bx=(76.2-e.width)/2;
 const textHeight=2.75,barHeight=11.1,margin=(15.875-textHeight-barHeight)/2;
 const ty=s.orientation==='bottom'?margin:margin+barHeight;
 const by=s.orientation==='bottom'?margin+textHeight:margin;
 const cellWidth=e.width/7; let text='';
 const content=label.volume+label.media;
 for(let i=0;i<7;i++){
  const char=i===6?label.media:content[i]; let fill='#ffffff';
  const isDigit=/^[0-9]$/.test(char);
  if(s.scheme==='full'||(s.scheme==='numbers'&&isDigit))fill=COLORS[isDigit?Number(char):((char.charCodeAt(0)-65+10)%10)];
  if(i===6)fill='#ffffff';
  if(i<s.prefix.length&&s.customPrefix)fill=s.prefixColor;
  if(i<6&&i>=6-s.suffix.length&&s.customSuffix)fill=s.suffixColor;
  if(s.scheme==='mono'||s.scheme==='comment')fill='#ffffff';
  const rgb=fill.slice(1).match(/../g).map(v=>parseInt(v,16)); const ink=.299*rgb[0]+.587*rgb[1]+.114*rgb[2]<110?'white':'black';
  text+=`<rect x="${n(bx+i*cellWidth)}" y="${n(ty)}" width="${n(cellWidth)}" height="${textHeight}" fill="${fill}"/><text x="${n(bx+(i+.5)*cellWidth)}" y="${n(ty+textHeight/2)}" dominant-baseline="central" text-anchor="middle" font-family="Arial, sans-serif" font-size="${n((i===6?2.05:2.5)*s.fontScale)}" font-weight="700" fill="${ink}">${esc(char)}</text>`;
 }
 if(s.scheme==='comment')text=`<text x="38.1" y="${n(ty+1.15)}" text-anchor="middle" dominant-baseline="central" font-family="Arial,sans-serif" font-size="${n(1.45*s.fontScale)}">${esc(s.comment.slice(0,60))}</text><text x="38.1" y="${n(ty+2.65)}" text-anchor="middle" font-family="Arial,sans-serif" font-size="1.5">${label.code}</text>`;
 return `<g transform="translate(${n(x)} ${n(y)})"><title>${label.code}</title>${text}<g fill="black">${e.bars.map(b=>`<rect x="${n(bx+b.x)}" y="${n(by)}" width="${n(b.width)}" height="${barHeight}"/>`).join('')}</g></g>`;
}
function sheetSVG(b,page,{guides=false}={}){
 const s=b.settings; let out='';
 if(guides||s.debug)for(let r=0;r<16;r++)for(let c=0;c<2;c++)out+=`<rect x="${n(STOCK.left+c*STOCK.pitchX)}" y="${n(STOCK.top+r*STOCK.pitchY)}" width="76.2" height="15.875" rx="2" fill="none" stroke="#9cabb3" stroke-width=".16" stroke-dasharray="1 1"/>`;
 if(s.debug){for(let x=0;x<216;x+=5)out+=`<path d="M${x} 0V279.4" stroke="#80b6d6" stroke-width=".08"/>`;for(let y=0;y<280;y+=5)out+=`<path d="M0 ${y}H215.9" stroke="#80b6d6" stroke-width=".08"/>`;}
 b.labels.forEach((label,i)=>{const slot=i+s.skip;if(Math.floor(slot/32)!==page)return;const pos=slot%32;out+=labelSVG(label,s,STOCK.left+Math.floor(pos/STOCK.rows)*STOCK.pitchX+s.offsetX,STOCK.top+(pos%STOCK.rows)*STOCK.pitchY+s.offsetY);});
 if(s.comment&&s.scheme!=='comment')out+=`<text x="107.95" y="${n(7+s.commentOffset)}" text-anchor="middle" font-size="2.3" font-family="Arial,sans-serif" textLength="${s.comment.length>100?185:Math.min(185,s.comment.length*1.25)}" lengthAdjust="spacingAndGlyphs">${esc(s.comment)}</text>`;
 if(!s.hideInfo)out+=`<text x="107.95" y="276.5" text-anchor="middle" font-family="Arial,sans-serif" font-size="1.8">${b.labels[0].code} – ${b.labels.at(-1).code} · Avery 6577 · ${page+1}/${b.pages}</text>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="215.9mm" height="279.4mm" viewBox="0 0 215.9 279.4" role="img" aria-label="Label sheet ${page+1}"><rect width="215.9" height="279.4" fill="white"/>${out}</svg>`;
}
const api={ALPHABET,TABLE,MEDIA,STOCK,defaults,encode,mediaID,settings,batch,labelSVG,sheetSVG,esc};
if(typeof module!=='undefined')module.exports=api;else root.LTO=api;
})(typeof globalThis!=='undefined'?globalThis:this);
