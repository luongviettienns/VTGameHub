import { writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';

const themes = [
  ['night','Phố đêm','Vy Linh Minh Long Nhung Thu Thanh Nga Khánh Vinh Trang Giang Khoa Lâm Mai Nam Oanh Phong An Kim Chi Huy Hoa Lan'],
  ['trail','Đoàn thám hiểm','Khôi Quỳnh Dũng Trúc Hòa Hải Châu Bắc Diệp Hưng Ngọc Liên Phúc Uyên Sơn Đào Cường Tùng Miên Thảo Tân Lộc Bình Hà'],
  ['studio','Xưởng sáng tạo','Nhi Lam Vân Hạnh Lê Tâm Bảo Thiện Hạ Bách Anh Phương Hiếu Tú Duy My Kiên Yến Đạt Ánh Đan Đức Trí Xuân']
];
// A question evaluates one public visual feature, never the assigned secret.
const Q = (id, group, text, cue, area, key, ...values) => ({id,group,text,cue,area,key,values});
const shared = [
 Q('glasses','Kính mắt','Nhân vật có đeo kính không?','Hai tròng trong suốt có gọng và cầu nối trên sống mũi.','eyes','glasses','round','square'),
 Q('round','Kính mắt','Gọng kính có hình tròn không?','Hai viền tròn khép kín. Gọng chữ nhật bo góc không tính.','eyes','glasses','round'),
 Q('square','Kính mắt','Kính có gọng chữ nhật không?','Mép trên và dưới mỗi tròng đều có đoạn thẳng dài.','eyes','glasses','square'),
 Q('copper','Tóc','Tóc có màu cam đồng không?','Nhìn mảng tóc ở thái dương. Không tính viền đèn hắt lên tóc.','temple','hair','copper'),
 Q('silver','Tóc','Tóc có màu bạc không?','Mảng tóc chính có màu xám bạc sáng, kể cả tóc mai dưới mũ.','temple','hair','silver'),
 Q('freckles','Gương mặt','Hai má có tàn nhang không?','Nhiều chấm nâu nhỏ nằm thành cụm ở cả hai bên mũi.','cheeks','freckles',true),
 Q('mustache','Gương mặt','Có ria mép phía trên môi không?','Dải lông mọc ngay dưới mũi. Có thể đi kèm râu cằm.','mouth','beard','full','moustache'),
 Q('chin','Gương mặt','Có râu phủ cả cằm không?','Mảng râu nối từ hai bên hàm xuống cằm. Chỉ có ria mép thì trả lời Không.','mouth','beard','full'),
 Q('teeth','Gương mặt','Khi cười có lộ răng không?','Có dải răng trắng nằm giữa hai môi.','mouth','teeth',true)
];
const themed = [
 [
 Q('phones','Âm nhạc','Có tai nghe choàng quanh cổ không?','Hai đệm tai lớn nằm hai bên cổ, nối bằng một vòng cong.','neck','focus',true),
 Q('ear','Trang sức','Có đeo khuyên tai không?','Nhìn phần ngay dưới dái tai. Khuyên vòng và khuyên sao đều tính.','ear','detail',true),
 Q('hoop','Trang sức','Khuyên tai có dạng vòng tròn không?','Vòng vàng rỗng giữa treo dưới tai.','ear','variant','hoop'),
 Q('star','Trang sức','Có khuyên tai hình sao không?','Mặt sao vàng bốn cánh thả dưới dái tai.','ear','variant','star'),
 Q('hat','Mũ','Nhân vật có đội mũ không?','Tính cả mũ len và mũ lưỡi trai. Búi tóc không tính.','head','head','beanie','cap'),
 Q('beanie','Mũ','Có đội mũ len gập vành không?','Mũ len ôm sát đầu, có dải gập dệt gân.','head','head','beanie'),
 Q('cap','Mũ','Mũ có lưỡi trai nhô ra trước không?','Phía trên trán có phần vành cứng cong nhô ra.','head','head','cap'),
 Q('bun','Tóc','Tóc có búi cao trên đỉnh đầu không?','Một búi tóc gọn nằm cao trên đỉnh, thấy rõ đường tóc quấn.','head','style','bun'),
 Q('pin','Huy hiệu','Trước áo có cài huy hiệu không?','Huy hiệu tròn nền sẫm, viền vàng ở phía trái ảnh.','badge','mark','bolt','note'),
 Q('bolt','Huy hiệu','Huy hiệu có hình tia chớp không?','Tia chớp màu vàng, có hai góc gãy rõ.','badge','mark','bolt'),
 Q('note','Huy hiệu','Huy hiệu có hình nốt nhạc không?','Hai đầu nốt tròn nối với nhau bằng một thanh ngang.','badge','mark','note'),
 Q('stripes','Áo khoác','Vai áo có hai vạch sáng song song không?','Hai dải trắng chéo ở vai bên phải ảnh. Không tính đường may.','shoulder','extra',true),
 Q('red','Áo khoác','Áo khoác có màu đỏ không?','Màu đỏ của thân áo ngoài. Bỏ qua cổ áo và màu nền.','shoulder','coat','red')
 ],
 [
 Q('pack','Hành trang','Có đeo ba lô không?','Hai quai bản lớn có khóa chữ nhật chạy từ vai xuống ngực.','shoulder','focus',true),
 Q('scarf','Hành trang','Có quấn khăn đỏ ở cổ không?','Khăn đỏ gấp nhiều lớp với vạt tam giác trước cổ.','neck','detail',true),
 Q('spots','Hành trang','Khăn cổ có chấm bi trắng không?','Nhiều chấm trắng trên nền khăn đỏ. Không tính cổ áo.','neck','variant','spotted'),
 Q('plain','Hành trang','Khăn cổ có màu đỏ trơn không?','Có khăn đỏ, chỉ có nếp vải, không có chấm bi.','neck','variant','plain'),
 Q('hat','Mũ','Nhân vật có đội mũ không?','Mũ rộng vành và mũ bảo hộ đều tính.','head','head','safari','helmet'),
 Q('safari','Mũ','Mũ có vành rộng chìa ra hai bên không?','Vành mũ vải màu cát chìa ngang qua hai tai.','head','head','safari'),
 Q('helmet','Mũ','Có đội mũ bảo hộ màu vàng không?','Vỏ cứng màu vàng với các khe thông gió tối.','head','head','helmet'),
 Q('lamp','Mũ','Có đèn tròn ở phía trước mũ không?','Đèn có mặt kính sáng và đai đen ngang trán.','head','lamp',true),
 Q('patch','Phù hiệu','Có phù hiệu tròn trên ngực không?','Miếng vá tròn viền chỉ phía trái ảnh. Không tính la bàn phía phải.','badge','mark','mountain','tent'),
 Q('mountain','Phù hiệu','Phù hiệu có đỉnh núi phủ tuyết không?','Hai đỉnh nhọn có chóp trắng trên nền xanh.','badge','mark','mountain'),
 Q('tent','Phù hiệu','Trên phù hiệu có lều trại không?','Một lều tam giác màu cam có cửa vào tối ở giữa.','badge','mark','tent'),
 Q('compass','Định hướng','Trước ngực có gắn la bàn không?','Mặt tròn màu ngà có kim đỏ và đen ở phía phải ảnh.','instrument','extra',true),
 Q('olive','Trang phục','Áo khoác có màu xanh rêu không?','Vải chính có màu xanh rêu, không tính màu quai đeo.','jacket','coat','olive')
 ],
 [
 Q('apron','Trang phục','Có mặc tạp dề không?','Yếm vải xanh đậm, hai dây đeo có đinh tán đồng.','neck','focus',true),
 Q('pencil','Dụng cụ','Có cài bút chì sau tai không?','Cây bút vàng có đầu tẩy hồng nằm cạnh tai bên phải ảnh.','pencil','detail',true),
 Q('head','Phụ kiện đầu','Trên đầu có mũ hoặc băng đô không?','Mũ nồi hay dải băng buộc nút đều tính.','head','head','beret','band'),
 Q('beret','Phụ kiện đầu','Có đội mũ nồi không?','Mũ dẹt lệch sang một bên, có núm nhỏ trên đỉnh.','head','head','beret'),
 Q('band','Phụ kiện đầu','Có băng đô buộc nơ không?','Dải băng ôm trán, buộc thành hai tai nơ.','head','head','band'),
 Q('bun','Tóc','Tóc có búi cao trên đỉnh đầu không?','Búi tóc quấn tròn nhô lên trên đỉnh. Nơ vải không tính.','head','style','bun'),
 Q('tools','Dụng cụ','Túi ngực có đựng dụng cụ không?','Cọ hoặc thước nhô ra khỏi túi phía trái ảnh. Bút sau tai không tính.','badge','mark','brush','ruler'),
 Q('brush','Dụng cụ','Có cọ vẽ trong túi ngực không?','Đầu lông cọ chấm màu và đai kim loại nhô lên khỏi túi.','badge','mark','brush'),
 Q('ruler','Dụng cụ','Có thước kẻ trong túi ngực không?','Thanh gỗ thẳng có vạch chia độ đen.','badge','mark','ruler'),
 Q('paint','Vệt sơn','Má có hai vệt sơn không?','Hai nét màu song song trên má bên trái ảnh. Tàn nhang không tính.','paint','extra',true),
 Q('blue','Vệt sơn','Hai vệt sơn trên má có màu xanh lam không?','Cả hai nét sơn đều màu xanh lam.','paint','variant','blue'),
 Q('pink','Vệt sơn','Hai vệt sơn trên má có màu hồng không?','Cả hai nét sơn đều màu hồng đậm.','paint','variant','pink'),
 Q('yellow','Trang phục','Áo bên trong có màu vàng không?','Xem phần vai áo màu vàng mù tạt, bỏ qua yếm tạp dề.','shoulder','coat','yellow')
 ]
];
const sets=[
  [['none','bolt','note'],['cap','beanie'],['hoop','star'],['teal','red','plum','cream']],
  [['none','mountain','tent'],['safari','helmet'],['spotted','plain'],['clay','olive','tan','blue']],
  [['none','brush','ruler'],['beret','band'],['blue','pink'],['yellow','ink','peach','green']]
];
const fieldMap={
 night:{focus:'headphones',detail:'earrings',extra:'shoulderStripes',mark:'badge',variant:'earringShape'},
 trail:{focus:'backpack',detail:'scarf',extra:'compass',mark:'patch',variant:'scarfPattern'},
 studio:{focus:'apron',detail:'pencil',extra:'paint',mark:'pocketTool',variant:'paintColor'}
};
function shuffle(values,seed){
 const a=[...values];
 for(let i=a.length-1;i>0;i--){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const j=seed%(i+1);
  [a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}
const cycle=(seq,n=24)=>Array.from({length:n},(_,i)=>seq[i%seq.length]);
for (const [t,[id,title,people]] of themes.entries()){
 const [marks,hats,variants,coats]=sets[t];
 const col=(seq,k,n)=>shuffle(cycle(seq,n),35173+t*1001+k*503);
 let look=col(['round','square'],1,12), styles=col(['bob','waves','bun','part','crop','curls'],2,12);
 const hatsLeft=col(hats,3,12), kinds=col(variants,4,12);
 const lamps=col([true,false],5,12);
 const hair=col(['ink','ink','brown','brown','brown','copper','copper','copper','silver','silver','ink','ink'],6);
 const coatsLeft=col(coats,7), tones=col([0,1,2,3,4,5],8);
 const facial=col(['full','moustache','none','none','none','none','none','none'],9);
 const fringe=col(['crop','part','waves','bob'],10,12);
 const shade=col([0,1,2,3],11);
 const iris=col(['umber','jade','hazel','blue'],12);
 const specks=col([true,false,false],13);
 const grin=col([true,false,false],14);
 // Every combination of headwear, focus and detail occurs three times.
 // The emblem or pocket tool distinguishes those last three cards.
 const designs=shuffle(cycle([...Array(24).keys()]),718+t*10).map((key,i)=>{
  const group=key%8, head=(group&1)?hatsLeft.pop():'none';
  const focus=!!(group&2),detail=!!(group&4),mark=marks[Math.floor(key/8)];
  const glasses=(group+(group>>2)+Math.floor(key/8))%2?look.pop():'none';
  const extra=!!((group&1)^(group>>1&1)^(key>=8&&key<16));
  return {head,focus,detail,mark,extra,glasses,
    variant:(t===2?extra:detail)?kinds.pop():'none',
    lamp:t===1&&head!=='none'?lamps.pop():false,
    style:head==='none'?styles.pop():fringe.pop(),
    coat:coatsLeft[i],hair:hair[i],skin:tones[i],iris:iris[i],shade:shade[i],
    freckles:specks[i],beard:facial[i],teeth:grin[i],face:(i*7+5*t)%24};
 });
 const names=people.split(' ');
 if(t===0){
   const swap=(a,b,field)=>{[a[field],b[field]]=[b[field],a[field]]};
   const target=designs.findIndex(c=>c.glasses==='round'&&c.head==='none'&&c.beard==='none');
   assert(target>=0);
   const h=names.indexOf('Hoa');
   [designs[target],designs[h]]=[designs[h],designs[target]];
   swap(designs[h],designs.find(c=>c.style==='bun'),'style');
 }
 // Explicit casting keeps the names and print order stable across all screen sizes.
 const order=[
   [3,1,0,4,20,5,18,7,8,14,10,11,12,13,9,2,16,17,15,19,21,6,22,23],
   [0,1,2,3,4,5,6,23,15,9,10,11,12,13,14,19,16,17,18,7,20,8,22,21],
   [1,15,2,3,4,22,6,7,8,9,10,20,0,13,14,17,16,23,18,5,21,11,19,12]
 ][t];
 const angular=[
   'Minh Long Thanh Vinh Khoa Lâm Nam Phong Huy',
   'Khôi Dũng Hải Bắc Hưng Phúc Sơn Cường Tùng Tân Lộc Bình',
   'Bảo Bách Hiếu Tú Duy Kiên Đạt Đức Trí'
 ][t].split(' ');
 assert.equal(new Set(order).size,24);
 const cards=order.map((index,i)=>{
   const art=designs[index];
   art.angular=angular.includes(names[i])||art.beard!=='none';
   if(art.angular&&['waves','bob'].includes(art.style)) art.style=index%2?'part':'crop';
   const attributes=Object.fromEntries(Object.entries(art).map(([k,v])=>[fieldMap[id][k]||k,v]));
   if(id!=='trail')delete attributes.lamp;
   return {id:id+'-'+String(i+1).padStart(2,'0'),name:names[i],art:attributes};
 });
 const questions=[...themed[t],...shared].map(q=>({...q,id:id+'.'+q.id,key:fieldMap[id][q.key]||q.key}));
 const deck={id,title,questions,cards};
 writeFileSync(new URL('../../shared/decks/'+id+'.json',import.meta.url), JSON.stringify(deck,null,2)+'\n');
}
