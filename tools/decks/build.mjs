import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';

const dir=fileURLToPath(new URL('.',import.meta.url));
const read=file=>readFileSync(join(dir,file),'utf8');
const out=(name,data)=>writeFileSync(join(dir,'../../docs/decks',name),data);
const themes=['night','trail','studio'];
const decks=themes.map(id=>JSON.parse(read('../../shared/decks/'+id+'.json')));
const portraitSource=read('portrait.js');
const drawPortrait=runInNewContext(portraitSource+'\ndrawPortrait');
const yes=(c,q)=>q.values.includes(c.art[q.key]);
const routes={
  night:['phones','ear','hat','pin','note'],
  trail:['pack','scarf','hat','patch','tent'],
  studio:['apron','pencil','head','tools','brush']
};
const intros=[
  'Bắt đầu từ tai nghe và khuyên tai. Khuyên vòng rỗng giữa, khuyên sao có bốn cánh. Khi còn ít người, nhìn sang phần ngực áo để phân biệt nốt nhạc và tia chớp. Không tính biển hiệu, cửa sổ sáng hay ánh viền tóc.',
  'Bắt đầu từ hai quai ba lô và khăn đỏ. Đừng nhầm phù hiệu vải bên trái ảnh với la bàn có kim đỏ ở bên phải. Đèn chỉ tính khi gắn trên mũ, không tính mặt trời phía sau.',
  'Bắt đầu từ yếm tạp dề và bút chì cài tai. Cọ có đầu lông chấm màu, thước có vạch đen. Câu hỏi về túi ngực không tính cây bút sau tai. Vệt sơn có hai nét, tàn nhang là cụm chấm.'
];
const samples=['Hoa','Bắc','Thiện'];
const labels=['PN','TH','XS'];
const unique=(xs,label)=>assert.equal(new Set(xs).size,xs.length,label);
const list=cards=>cards.map(c=>c.name).join(', ');
const allImages=[];
const outputIndex=process.argv.indexOf('--svg');
if(outputIndex>=0)assert(process.argv[outputIndex+1],'Missing export directory');
const folder=outputIndex<0?null:resolve(process.argv[outputIndex+1]);
const masterNames=new Set();
for(const [t,{id,title,questions,cards}] of decks.entries()){
 assert.equal(id,themes[t]);
 assert.equal(cards.length,24);
 assert.equal(questions.length,22);
 unique(cards.map(c=>c.id),'Card ID');unique(cards.map(c=>c.name),'Name');
 unique(questions.map(q=>q.id),'Question ID');
 unique(questions.map(q=>q.text),'Question text');
 unique(cards.map(c=>questions.map(q=>+yes(c,q)).join('')),'Answers');
 unique(questions.map(q=>cards.map(c=>+yes(c,q)).join('')),'Duplicate split');
 const code=q=>labels[t]+String(1+questions.indexOf(q)).padStart(2,'0');
 const paths=routes[id].map(key=>questions.find(q=>q.id===id+'.'+key));
 const run=target=>{
   let pool=cards;
   const results=[];
   for(const question of paths){
     const answer=yes(target,question);
     pool=pool.filter(c=>yes(c,question)===answer);
     results.push({question,answer,pool});
     if(pool.length===1)break;
   }
   assert.deepEqual(results.slice(0,3).map(r=>r.pool.length),[12,6,3]);
   assert.equal(pool.length,1);assert.equal(pool[0].id,target.id);
   return results;
 };
 let closest=100,examples=[];
 for (const [i,card] of cards.entries()){
   assert.equal(card.id,id+'-'+String(i+1).padStart(2,'0'));
   assert(!masterNames.has(card.name));masterNames.add(card.name);
   run(card);
   const svg=drawPortrait(id,card);
   assert(!/NaN|undefined|Infinity|<script|href=/.test(svg));
   assert.equal(svg,drawPortrait(id,card));
   allImages.push(createHash('sha256').update(svg).digest('hex'));
   if(folder){
     mkdirSync(join(folder,id),{recursive:true});
     writeFileSync(join(folder,id,card.id+'.svg'),svg);
   }
   for(const other of cards.slice(i+1)){
     const diff=questions.filter(q=>yes(card,q)!==yes(other,q));
     if(diff.length<closest){closest=diff.length;examples=[]}
     if(closest===diff.length)examples.push({card,other,diff});
   }
 }
 assert(closest>=3);
 const example=examples[0], target=cards.find(c=>c.name===samples[t]);
 const lines=['# '+title+' · 24 chân dung','',
 '[Xem HUD](index.html#'+id+') · [Ba bộ đề](README.md) · [Dữ liệu](../../shared/decks/'+id+'.json)','',
 intros[t],'','## Một đường suy luận đến '+target.name,'',
 'Mỗi dòng là một lượt hỏi riêng. Người chơi tự chọn thẻ trên HUD sau mỗi câu trả lời. Các số dưới đây chỉ dùng để đối chiếu khi duyệt bộ đề.','',
 '| Mã | Câu hỏi | Trả lời | Còn | Ứng viên phù hợp |','| --- | --- | --- | ---: | --- |'];
 for(const {question:q,answer,pool} of run(target))lines.push('| '+[code(q),q.text,answer?'Có':'Không',pool.length,list(pool)].join(' | ')+' |');
 lines.push('','Nếu còn một ứng viên, đến lượt tiếp theo mới chọn Đoán và xác nhận. Hết thời gian trả lời thì không có đáp án để suy ra nhánh.','',
   '## Phân biệt '+example.card.name+' và '+example.other.name,'',
   'Đây là một trong các cặp có ít câu phân biệt nhất. Mọi cặp trong bộ khác nhau ít nhất **'+closest+' đáp án**.','',
   '| Câu hỏi | '+example.card.name+' | '+example.other.name+' |','| --- | --- | --- |');
 for(const q of example.diff)lines.push('| '+q.text+' | '+[example.card,example.other].map(c=>yes(c,q)?'Có':'Không').join(' | ')+' |');
 lines.push('','## Từ điển câu hỏi','','Mốc trái, phải tính theo người xem. Cột Có và Không đếm trên toàn bộ 24 thẻ. Khi câu hỏi nhắc đến một loại phụ kiện cụ thể, thẻ không có phụ kiện đó trả lời Không.','');
 let group='';
 for(const [i,q] of questions.entries()){
   const positive=cards.filter(c=>yes(c,q));
   assert(q.id.startsWith(id+'.'));assert(q.text.endsWith('?'));
   assert(cards.every(c=>Object.hasOwn(c.art,q.key)));
   assert(q.values.every(v=>cards.some(c=>c.art[q.key]===v)));
   assert(positive.length>0&&positive.length<24);
   if(i===13)lines.push('## Câu dùng chung cho ba chủ đề','');
   if(group!==q.group||i===13){
     group=q.group;
     lines.push('### '+group,'','| Mã | Câu hỏi | Cách nhận biết | Có | Không | Thẻ trả lời Có |','| --- | --- | --- | ---: | ---: | --- |');
   }
   lines.push('| '+[code(q),q.text,q.cue,positive.length,24-positive.length,list(positive)].join(' | ')+' |');
   if(questions[i+1]?.group!==q.group||i===12)lines.push('');
 }
 lines.push('## Tra theo nhân vật','','Mã được liệt kê là các câu trả lời Có. Tất cả câu khác trong cùng bộ trả lời Không.','',
   '| ID | Tên | Dấu hiệu theo chủ đề | Dấu hiệu chung |','| --- | --- | --- | --- |');
 for(const c of cards){
   const codes=qs=>qs.filter(q=>yes(c,q)).map(code).join(', ')||'—';
   lines.push('| '+[c.id,c.name,codes(questions.slice(0,13)),codes(questions.slice(13))].join(' | ')+' |');
 }
 out(id+'.md',lines.join('\n')+'\n');
 console.log(id,questions.length+' questions',cards.length+' cards',closest+' minimum differences',examples.length+' closest pairs');
}
unique(allImages,'Duplicate image');
const fragment=read('gallery.html').replace('/*DECKS*/[]',()=>JSON.stringify(decks)).replace('/*PORTRAIT*/',()=>portraitSource);
const header='<!doctype html>\n<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VTGameHub · Sổ chân dung</title><style>body{margin:0;min-height:100dvh;display:grid;align-items:center;background:#0c1b19}#vtdesk{width:min(100%,1200px);margin:auto}</style></head><body>\n';
out('index.html',header+fragment+'\n</body></html>\n');
await import('./catalog.cjs');
console.log('Unique portraits:',allImages.length);
