// Original illustration plates. The same viewBox is used for print, HUD and zoom.
// Each image lives in its own SVG document so definition IDs remain private.
function drawPortrait(theme,card) {
  const a=card.art, seed=a.face, night=theme==='night', trail=theme==='trail';
  const n=Number(card.id.slice(-2)), studio=!night&&!trail;
  const {style,hair,head,glasses}=a;
  const mark=night?a.badge:trail?a.patch:a.pocketTool;
  const ink='#241829', gold='url(#gold)', H='url(#hair)', F='url(#flesh)', cloth='url(#coat)';
  const tones=[
   ['#ffe3c8','#fac299','#d78661','#964635','#ffb192'],
   ['#ffd4a5','#eb9d6a','#bd6242','#743130','#e68766'],
   ['#fbb780','#ce784e','#9e4734','#57242c','#d57351'],
   ['#f3a474','#ad5939','#733129','#421a27','#be5c47'],
   ['#ffe8c9','#f6b18a','#c26b51','#793638','#ff906d'],
   ['#ffce95','#de9361','#aa5332','#642633','#ec855e']
  ][a.skin];
  const [hi,base,shade,deep,blush]=tones;
  const [light,mid,dark,hDeep]={
   ink:['#8086a4','#434560','#222139','#151326'],
   brown:['#ac7660','#784033','#482436','#261627'],
   copper:['#ffc471','#e97432','#a83624','#63202a'],
   silver:['#fffbe4','#e3e6e4','#9998ad','#535775']
  }[hair];
  const [c1,c2,c3]={
    red:['#ff826f','#ba2e48','#541d39'],teal:['#52c5c7','#146a78','#102b45'],plum:['#ac89ca','#694583','#321f49'],
    cream:['#fff4db','#e5c497','#925a46'],clay:['#ec9450','#b55229','#61312d'],olive:['#a9b661','#607041','#2d4033'],
    tan:['#f9d69a','#c7945a','#805133'],blue:['#7abccc','#3d7597','#233e62'],yellow:['#ffdb70','#e8a22a','#b35d22'],
    ink:['#73859d','#3d4a68','#23233d'],peach:['#ffb19c','#ed785d','#9e4050'],green:['#80ccae','#419684','#205260']
  }[a.coat];
  const iris={umber:'#80462a',jade:'#367970',hazel:'#9d722a',blue:'#47799a'}[a.iris];
  let html='',defs='';
  const attr=(fill,stroke,w,o)=>`fill="${fill}" stroke="${stroke}" stroke-width="${w}" opacity="${o}"`;
  function p(d,f='none',s='none',w=1,o=1){html+=`<path d="${d}" ${attr(f,s,w,o)}/>`}
  function line(d,s,w=1,o=1){p(d,'none',s,w,o)}
  function e(x,y,rx,ry,f,s='none',w=1,o=1){html+=`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${attr(f,s,w,o)}/>`}
  function box(x,y,width,height,r,fill,s='none',w=1,o=1){html+=`<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${r}" ${attr(fill,s,w,o)}/>`}
  function g(t,fn,o=1){html+=`<g transform="${t}" opacity="${o}">`;fn();html+='</g>'}
  function pair(fn){fn(-1);g('translate(400 0) scale(-1 1)',()=>fn(1))}
  function grad(id,colors,radial=false,xy=''){
    let type=radial?'radialGradient':'linearGradient';
    defs+=`<${type} id="${id}" ${xy}>`+colors.map((c,k)=>`<stop offset="${k/(colors.length-1)}" stop-color="${c.split('/')[0]}" stop-opacity="${c.split('/')[1]||1}"/>`).join('')+`</${type}>`;
  }
  const diag='x1="0" x2=".8" y1="0" y2="1"',down='x1="0" y1="0" x2="0" y2="1"';
  grad('flesh',[hi,base,shade,deep],true,'cx=".39" cy=".39" r=".71"');
  grad('flush',[blush,blush+'/0'],true);
  grad('light',[hi+'/.84',hi+'/0'],true);
  grad('shadow',[deep+'/.64',deep+'/0'],true);
  grad('coat',[c1,c2,c3],false,diag);
  grad('hair',[light,mid,dark,hDeep],true,'cx=".32" cy=".18" r=".84"');
  grad('gold',['#9e5526','#ffe99a','#f1af48','#fff6b3','#b46625'],false,diag);
  grad('metal',['#effffb','#9cabc1','#e8f6fd','#617088'],false,diag);
  grad('glass',['#f7fffe/.4','#7cd8ec/.04','#80e8fb/.19'],false,diag);
  grad('flare',['#ffdf83','#ffd787/0'],true);
  grad('shirt',['#fff4d8','#d5b088','#945545'],false,diag);
  grad('denim',['#3e7187','#25475e','#182943'],false,diag);
  grad('red',['#ff8261','#dc3732','#7c1f30'],false,diag);
  grad('silk',['#7af4ed','#327788','#193849'],false,diag);
  grad('lip',[deep,blush,shade],false,down);
  const bgs=night?[
    ['#25244e','#84519a','#ea7772'],['#0e3551','#237f9a','#5dd2bc'],['#222753','#4259a5','#d493bd'],['#3a2046','#a04b74','#ffa04e']
  ]:trail?[
    ['#2b7581','#b8e4cd','#efd198'],['#889988','#fff2b0','#c07647'],['#443e66','#dc806b','#fbc55f'],['#2d627b','#88d2e3','#e7efcc']
  ]:[
    ['#ac6767','#e7a783','#f9deae'],['#57938c','#9ac9ac','#f5deaa'],['#966397','#c997ad','#fcd6b1'],['#ba8949','#efc46f','#ffead0']
  ];
  const bg=bgs[a.shade],rim=night?'#92f7fa':trail?'#fff3ae':'#fff1c0';
  grad('bg',bg,false,down);
  box(0,0,400,450,0,'url(#bg)');
  if(night){
    e(308,115,113,113,'url(#flare)','none',0,.4);
    for(let i=0;i<10;i++){
      const x=i*46-24,y=90+((i*37+seed*27)%165);
      box(x,y,44,400,2,'#142043','none',0,.49);
      for(let j=0;j<10;j++) for(let k=0;k<2;k++)
        if((i*j+k+seed+j)%3)box(x+6+k*20,y+10+j*19,10,6,1,(k+i+j)%2?'#ffcf87':'#80edf9','none',1,.52);
    }
    for(const x of [18,368]){
      box(x,95,11,121,5,x===18?'#68faff':'#ff87b8','none',0,.74);
      box(x+4,97,3,116,2,'#ffefd6','none',0,.8);
    }
    for(let i=0;i<20;i++){
      const x=(i*43+n*11)%410,y=34+(i*87+n*13)%326,r=3+(17*i)%13;
      e(x,y,r,r,[rim,'#ffd79f','#ff81ab'][i%3],'none',0,.24);
    }
  }else if(trail){
    e(315,78,44,44,'#ffefaf','none',1,.8);
    p('M0 254L68 110L154 234L222 189L337 109L400 215V450H0Z','#53687a','none',0,.76);
    p('M34 182L68 110L105 163L83 156L75 177L61 150Z M276 151L337 109L375 173L334 144L328 157L315 139Z','#fff5d9');
    p('M0 155L120 288L246 298L401 189V450H0Z','#234749','none',0,.8);
    for(let i=0;i<17;i++){
      const x=i*27-12,y=201+(67*i+n*13)%112;
      p(`M${x} ${y}l-18 61h9l-17 43h13l-22 60h70l-22-60h13l-17-43h9Z`,'#163737','none',1,.66);
    }
  }else{
    p('M0 105L277 0H400L0 244Z','#fff1cc','none',0,.32);
    p('M235 0H400V358L328 269Z',bg[0],'none',0,.31);
    for(let i=0;i<6;i++)line(`M${328+i*16} 60l-92 322`,'#fce3bc',1.6,.5);
    e(66,137,59,59,'none','#fceccb',3,.55);
    p('M0 237L156 260L128 450H0Z','#332942','none',1,.35);
    p('M0 255L144 277L140 298L0 280Z','#fff0c6','none',1,.41);
  }
  // Hair masses behind the ears. The silhouette stays visible in the small print.
  const long=style==='waves'||style==='bob',masc=a.angular;
  if(long){
    p(style==='bob'?'M72 321Q89 281 82 182Q78 66 195 57Q318 46 320 181Q314 309 335 319Q210 383 72 321Z':
      'M80 349C2 284 110 261 71 189C64 91 110 45 197 52C289 41 348 114 328 195C305 270 386 272 333 353Q208 406 80 349Z',H,hDeep,3);
    pair(()=>{for(let i=0;i<8;i++)line(`M${90+i*5} 166Q${108+i*4} 245 ${73+i*7} 315`,light,1+i%2,.25)});
  }
  // Outer coat and inner shirt, under the neck and jaw.
  const shoulder='M-13 459Q1 370 63 354L142 321L258 321L337 354Q399 372 413 459Z';
  p(shoulder,cloth,ink,3);
  pair(()=>{
    p('M9 445L35 399L49 379L21 450H5M49 450L81 403L64 450Z',c3,'none',0,.55);
    line('M28 389Q60 349 135 334',c1,4);
    line('M24 402Q46 369 80 366',c3,2);
    line('M29 402Q47 372 80 370',c1,1.4);
  });
  p('M139 323Q190 297 261 324L245 450H152Z',night?'url(#denim)':'url(#shirt)',ink,2);
  p('M155 256L245 256L249 313Q250 330 268 337Q205 418 132 337Q151 335 153 315Z','url(#flesh)',deep,2);
  p('M152 263H246L247 322L173 355L151 333Z',deep,'none',1,.58);
  line('M169 329Q179 352 201 365Q222 354 238 329',shade,3,.7);
  pair(()=>{
    p('M149 302L102 330L124 374L109 385L174 455H192L155 337Z',cloth,c3,2);
    line('M149 311L113 332L164 423',c1,3.5);
    line('M112 345L142 399M124 385L169 439',c1,1.5);
    line('M156 347L189 450',night?'#eeb570':c3,4);
    for(let j=0;j<17;j++)line(`M${153+2*j} ${351+6*j}l6 -2`,night?'#fcdaa1':c1,1.4);
  });
// Hairline and ears are drawn separately so frames never erase an accessory.
  e(200,168,112,121,H,hDeep,3);
  pair(()=>{
    p('M110 185C72 159 68 210 89 238Q98 254 117 243Z',F,deep,2);
    p('M100 198C76 171 82 227 96 228Q95 210 104 219Z',deep,'none',0,.55);
    line('M85 207Q81 188 94 192',hi,3);
  });
  const jaw=masc?16+(seed%4)*3:(seed%4)*4-4;
  const chin=(masc?311:298)+(seed%3)*6, brow=seed%5, faceW=(masc?.976:.937)+.02*(seed%6);
  const facepath=`M200 76Q310 71 300 185L293 232Q${288+jaw*.3} 260 ${245+jaw} 287Q224 ${chin+3} 200 ${chin}Q176 ${chin+3} ${155-jaw} 287Q${112-jaw*.3} 260 107 232L100 185Q90 71 200 76Z`;
  g(`translate(200 0) scale(${faceW} 1) translate(-200 0)`,()=>{
    p(facepath,F,deep,2.6);
    defs+=`<clipPath id="jaw"><path d="${facepath}"/></clipPath>`;
    html+='<g clip-path="url(#jaw)">';
    p('M242 87Q291 119 267 174Q284 208 265 239L240 254L237 280L196 310L296 312L330 73Z',deep,'none',1,.19);
    p('M99 111Q163 165 255 123Q222 137 111 207L93 157Z',deep,'none',1,.15);
    p('M136 261Q150 290 202 300L199 332L97 288Z',deep,'none',0,.19);
    e(175,145,74,55,'url(#light)');
    e(200,284,27,17,'url(#light)');
    pair(()=>{
      e(143,225,40,30,'url(#flush)','none',0,.95);
      e(148,216,21,11,'url(#light)','none',0,.64);
      e(157,187,51,33,'url(#shadow)','none',0,.67);
      line('M105 199L113 236Q117 254 132 266',rim,4,.55);
      p('M105 146L130 179L114 196L102 194Z',deep,'none',0,.23);
      if(a.freckles)for(const [x,y,r] of [[129,224,3],[138,218,2],[145,225,2.8],[152,220,2.3],[161,224,3],[169,218,2],[177,223,1.6],[155,232,1.8],[134,232,2.1]])
        e(x,y,r,r,deep,'none',1,.89);
      if(hair==='silver'){
        line('M117 198L129 195M121 204L130 199M172 239Q155 256 158 268',deep,1.5,.5);
        line('M142 212Q153 217 169 211',deep,1.3,.46);
      }
    });
    // The five eye shapes vary both lid angle and aperture.
    const wide=masc?.61+seed%3*.096:.8+seed%4*.1;
    const gap=(seed%3-1)*3;
    pair(side=>g(`translate(${gap} 0) rotate(${(seed%5-2)*2} 155 192)`,()=>{
      const shape=`M128 193Q151 ${193-24*wide} 177 194Q152 ${194+20*wide} 128 193Z`;
      const eyeID=side<0?'eyeL':'eyeR';
      defs+=`<clipPath id="${eyeID}"><path d="${shape}"/></clipPath>`;
      p(shape,'#ffebd0',deep,1.5);
      html+=`<g clip-path="url(#${eyeID})">`;
      e(154,192,masc?9.4:11.8,masc?10:12.8,iris,ink,2.1);
      for(let j=0;j<16;j++)g(`rotate(${22.5*j} 154 192)`,()=>line('M154 199V202','#ffe78c',1,.43));
      e(154,192,6.9,7.6,ink);
      p('M126 176H187V196Q154 183 125 195Z',ink,'none',0,.32);
      e(154+side*4.2,187,3.5,3.5,'#fffff4');
      e(154-side*4.5,196,1.5,1.3,'#fff2db');
      html+='</g>';
      p(`M${masc?124:118} ${masc?191:187}Q127 190 135 ${193-7*wide}Q158 ${190-26*wide} 178 194Q153 ${193-24*wide} 129 195Z`,ink);
      line(`M130 180Q150 ${160+2*brow} 172 181`,deep,1.6,.64);
      line('M139 203Q154 207 166 203',hi,1.5,.74);
      if(!masc)line('M132 190L125 184M137 186L132 180',ink,2);
      const y=(masc?165:157)+brow*2+(side===1?seed%4:0),ht=masc?12:8;
      p(`M120 ${y+10}Q136 ${y-ht} 151 ${y-ht+3}L179 ${y}Q182 ${y+ht} 172 ${y+ht-3}Q139 ${y-4} 120 ${y+10}Z`,hair==='silver'?hDeep:dark);
      line(`M124 ${y+5}Q137 ${y-ht-4} 153 ${y-ht+4}L176 ${y-1}`,hDeep,2,.86);
      for(let j=0;j<5;j++)line(`M${176-j*3} ${y+ht-4-j}l-4 -6`,mid,.9,.8);
    }));
    const w=seed%5+(masc?3:0);
    p(`M201 179Q210 210 ${214+w} 222L222 231L202 240L187 236L198 231Z`,deep,'none',0,.32);
    p('M199 184L189 222L182 227L196 231L205 225Z',hi,'none',1,.66);
    line(`M${184-w} 225Q${177-w} 232 189 234L198 238Q201 240 207 236Q${226+w} 234 ${216+w} 225`,deep,1.6,.8);
    pair(()=>{e(188-w,233,4.7,2.1,deep);line('M184 240L193 243',hi,1.6,.6)});
    e(199,226,7,3.5,hi,'none',1,.85);
    if(a.beard==='full'){
      p(`M97 193L116 220Q118 245 157 256Q199 275 240 256Q278 248 284 220L302 193L310 315H83Z`,H);
      p('M160 250Q201 233 240 250L225 281Q201 291 176 281Z',shade);
      for(let j=0;j<26;j++){
        const y=238+Math.sin(j/25*Math.PI)*50;
        line(`M${112+j*7} ${y}l${(13-j)*.8} 19`,light,1.4,.36);
      }
    }
    const smile=a.teeth?8:seed%4*4-2;
    g(`translate(200 0) scale(${.88+seed%5*.055} 1) translate(-200 0)`,()=>{
      e(200,277,22,5,'url(#shadow)');
      p(`M167 ${261-smile}Q193 249 200 255Q207 249 233 ${261-smile}Q201 ${288+smile*.5} 167 ${261-smile}Z`,masc?deep:'#aa3940','none',0,.9);
      p(`M170 ${262-smile}Q201 268 230 ${262-smile}Q201 ${(masc?280:285)+smile*.5} 170 ${262-smile}Z`,masc?shade:'#e46a62');
      if(a.teeth){
        p('M166 253Q200 263 234 253Q201 288 166 253Z',deep);
        p('M173 256Q200 263 227 256L221 264Q200 273 179 264Z','#fffae3');
      }else line(`M167 ${261-smile}Q184 260 200 261Q220 261 233 ${261-smile}`,deep,2.4);
      if(!masc)line('M192 271Q202 274 212 270','#ffe1be',2,.62);
      pair(()=>line(`M163 ${263-smile}l5 -4`,deep,1.8,.77));
    });
    if(a.beard!=='none')pair(()=>{
      p('M200 246C186 235 171 251 156 248Q167 266 199 253Z',dark,hDeep,1.4);
      line('M194 246L178 251L168 252',light,1.4,.64);
    });
    if(studio&&a.paint){
      const pigment=a.paintColor==='blue'?'#085bce':'#ed1365';
      p('M111 234L145 226L138 231L151 229L115 242ZM121 246L151 238L144 243L155 241L126 254Z',pigment);
      line('M114 236L134 231M124 248L145 243','#fff',1,.5);
    }
    html+='</g>';
  });
// The temples are left clear so the hair colour reads under every hat.
  pair(()=>{
    p('M93 195Q78 113 127 92Q117 116 115 164L108 213L98 187Z',H,hDeep,1.4);
    for(let j=0;j<4;j++)line(`M${94+j*5} 145l4 ${35-j*4}`,light,2,.56);
  });
  if(style==='bun'){
    e(200,72,68,48,hDeep);
    e(200,52,62,48,H,hDeep,3);
    for(let j=0;j<6;j++)line(`M${148+5*j} 66C${127+13*j} 6 ${237-9*j} 2 ${257-9*j} 47`,light,2.5,.65);
    line('M162 82Q202 63 242 82',gold,8);
    p('M89 177Q64 94 155 77Q201 65 251 79Q324 95 309 175Q277 103 204 129Q139 101 89 177Z',H,hDeep,2);
    pair(()=>{for(let k=0;k<6;k++)line(`M${96+15*k} ${154-8*k}Q${101+13*k} 103 ${168+6*k} 79`,light,2,.46)});
  }else if(style==='curls'){
    for(let j=0;j<11;j++){
      const x=200+105*Math.cos(piFor(j)), y=161-88*Math.sin(piFor(j));
      g(`translate(${x} ${y}) rotate(${j*42})`,()=>{
        e(0,0,31+j%3*4,33,H);
        line('M-24 5Q-30 -22 -1 -25Q18 -25 21 -9',light,3,.61);
        line('M-14 14Q-3 23 11 5Q14 -3 4 -8',mid,3);
      });
    }
    function piFor(i){return i*Math.PI/10}
  }else if(style==='bob'){
    p('M86 187Q63 41 195 47Q334 43 314 179L287 145L261 149L249 117L251 150L180 145L175 125L168 146L108 150L104 198Z',H,hDeep,2);
    for(let j=0;j<17;j++){
      const x=108+11*j;
      line(`M${182+j*2} 55Q${x} 68 ${x} 142`,j%3?light:mid,j%3?1.5:4,.54);
    }
  }else if(style==='crop'){
    p('M91 175Q74 161 86 115L71 119L96 88L79 86L132 60L119 54L176 48L171 34L217 47L241 36L237 53Q314 64 312 171L280 127L243 112L258 130L208 110L215 132L169 116L130 134L136 118Z',H,hDeep,2);
    for(let j=0;j<12;j++)line(`M${102+j*13} ${112-j%3*10}l${35-5*j} -34`,light,3,.4);
  }else{
    const wave=style==='waves';
    p(wave?'M82 185C33 174 92 129 66 103Q98 28 215 50Q260 44 270 75Q336 74 311 183L279 152Q273 112 247 108Q165 170 114 129Q84 159 106 202Z':
      'M89 178Q67 88 151 55Q230 28 251 71Q297 48 315 170Q288 157 252 105Q210 155 110 140L104 188Z',H,hDeep,2);
    for(let j=0;j<10;j++)
      line(`M${247-3*j} ${100-4*j}Q${164-j*5} ${174-j*12} ${97+j*6} ${110-j*6}`,j%3?light:dark,j%3?1.6:3.9,.54);
    for(let j=0;j<5;j++)line(`M${253+4*j} ${90-j*3}Q${283+5*j} 100 ${300+3*j} ${149-j*6}`,light,2,.58);
    if(wave)line('M241 104Q191 157 152 141Q98 115 104 174Q100 204 84 212',mid,5);
  }
  if(glasses!=='none'){
    const round=glasses==='round';
    line('M89 179L122 188M278 188L311 179',ink,7);
    line('M176 191Q200 177 224 191',ink,6.5);
    line('M186 186Q200 179 214 186',gold,1.8);
    pair(()=>{
      if(round)e(152,192,33,33,'url(#glass)',ink,6.3);
      else box(114,168,73,47,9,'url(#glass)',ink,6.3);
      line(round?'M125 184Q130 167 146 165':'M120 186V176Q120 174 130 174H147','#fff',3,.72);
      line(round?'M138 220Q159 230 177 211':'M126 214H177',gold,1.8);
      e(116,184,3.4,3.4,gold);
    });
  }
  if(head==='beanie'){
    p('M72 136Q66 20 192 16Q319 12 327 133Z',cloth,ink,3);
    for(let j=-7;j<=7;j++)line(`M${200+j*17} 107Q${200+j*16} 51 ${200+j*8} 33`,c3,2,.73);
    p('M73 101Q210 61 326 100Q333 104 333 146Q210 110 68 147Q63 110 73 101Z',cloth,ink,3);
    for(let j=-10;j<=10;j++){
      const y=87+j*j*.19;
      line(`M${200+j*12} ${y}l${j*.44} 33`,c1,2.6,.65);
    }
    box(180,88,40,29,4,'#efcf90',c3,2);
    line('M192 102L200 111L208 96',c3,4);
  }
  if(head==='cap'){
    p('M76 145Q72 26 197 24Q312 26 320 141Z',cloth,ink,3);
    line('M82 133Q123 113 193 113L296 127M204 29Q263 40 263 119M197 25Q141 44 132 118',c1,2);
    e(199,25,13,6,c1,c3,2);
    p('M179 65L198 90L220 57L209 55L198 74L190 62Z','#ffedc9');
    p('M77 142Q170 74 317 127Q345 130 360 149Q350 173 239 143Q163 127 77 150Z',c3,ink,3);
    p('M77 138Q185 69 317 122L359 146Q270 126 164 131Z',cloth,c3,2);
    line('M96 134Q208 84 339 138',c1,3);
  }
  if(head==='safari'||head==='helmet'){
    if(head==='safari'){
      p('M90 124L117 45Q123 34 157 42L202 49L259 38Q299 34 307 127Z','url(#shirt)',ink,3);
      p('M95 81Q216 114 299 82L311 127H84Z','#714535',ink,2);
      p('M17 124Q51 104 104 109Q215 128 294 106Q389 99 384 137Q373 169 310 160Q220 114 88 161Q31 169 17 124Z','#a97448',ink,3);
      p('M17 124Q51 101 111 106Q215 126 294 104Q372 91 384 129Q230 122 156 135Q35 157 17 124Z','url(#shirt)',ink,2);
      line('M24 124Q46 145 153 130Q230 116 373 125','#fff2bc',3);
    }else{
      p('M78 150Q68 24 200 22Q330 24 322 150Q186 101 78 150Z',gold,ink,3);
      p('M87 121Q200 89 310 121L327 147Q202 122 73 147Z','#ffc43f',ink,3);
      line('M82 140Q193 115 314 139','#fff0a8',4);
      pair(()=>{
        line('M153 47L145 76M126 60L120 77',ink,10);
        line('M181 33L177 87','#fff2ae',6);
      });
    }
    if(a.lamp){
      line('M96 100Q221 78 303 100',ink,21);
      box(162,65,76,57,12,ink);
      e(200,94,31,31,'url(#metal)',ink,4);
      e(200,94,23,23,'#ffeea4',ink,4);
      e(196,90,15,15,'#fffef0');
    }
  }
  if(head==='beret'){
    p('M65 135Q20 99 82 62Q150 14 256 36Q347 58 323 115L289 132Z','url(#red)',ink,3);
    line('M200 39L193 19',ink,12);
    p('M73 123Q148 91 311 106L302 135Q151 117 83 152Z','#822038',ink,2);
    line('M93 78Q188 21 270 51M68 104Q109 97 136 81','#ffb080',4,.71);
  }
  if(head==='band'){
    p('M83 110Q189 74 315 108L317 149Q212 113 81 149Z','url(#silk)',ink,3);
    line('M90 130Q191 95 310 127',rim,4);
    p('M124 112Q46 109 42 47Q109 48 132 94Q109 12 180 18Q190 66 138 112Z','url(#silk)',ink,3);
    line('M59 61L121 104L159 38',rim,3);
    e(128,105,17,18,'url(#silk)',ink,3);
  }
if(night){
    if(a.earrings)pair(()=>{
      e(89,244,6,6,gold,deep,1.5);
      if(a.earringShape==='hoop'){
        e(85,265,16,19,'none',ink,8);
        e(85,265,16,19,'none',gold,5.5);
      }else{
        line('M89 248V256',gold,4);
        p('M89 248L95 262L109 268L95 273L89 292L83 273L69 268L83 262Z',gold,ink,1.8);
        line('M89 255V282','#fff7c5',1.6);
      }
    });
    if(a.shoulderStripes)pair(()=>{
      p('M25 389L47 367L68 359L47 389L26 420L6 427Z','#fff0c9',c3,1);
      p('M89 352L101 346L53 432L41 430Z','#fff0c9',c3,1);
    });
    if(a.headphones){
      line('M128 347C134 445 266 445 272 347',ink,23);
      line('M127 347C137 433 263 433 273 347','url(#metal)',7);
      pair(()=>g('rotate(-19 133 370)',()=>{
        box(108,319,56,88,21,ink,hDeep,3);
        box(129,324,30,78,14,'url(#metal)',ink,3);
        box(111,323,26,81,12,'url(#denim)',ink,3);
        e(118,364,20,33,'url(#metal)',ink,4);
        e(118,364,15,26,'url(#denim)',ink,2);
        line('M114 348L114 377M120 354V372',rim,3);
      }));
    }
  }
  if(trail){
    if(a.backpack)pair(()=>{
      p('M27 365L66 348L84 450H34Z','#614431',ink,3);
      line('M36 365L44 453M60 360L73 451','#dca466',3);
      box(24,380,50,34,6,'url(#metal)',ink,3);
      box(31,387,36,20,3,'#373137');
      line('M32 396L66 396','#ce9759',4);
    });
    if(a.scarf){
      p('M128 308Q186 341 271 304L279 350L199 429L122 350Z','url(#red)','#78232a',3);
      p('M128 308Q206 351 271 304L279 331Q218 394 121 342Z','url(#red)','#8e2b28',2);
      line('M134 328Q156 354 209 356M247 359L191 391','#ffb074',3);
      if(a.scarfPattern==='spotted')for(const [x,y] of [[144,338],[170,345],[196,347],[223,339],[247,330],[162,368],[190,372],[218,370],[240,357],[202,397]])
        e(x,y,5.3,5.3,'#fff8da');
    }
    if(a.compass)g('translate(293 405)',()=>{
      e(0,-35,9,8,'none',ink,4);
      e(0,0,34,34,gold,ink,3);e(0,0,27,27,'#fff1bc',ink,2);
      for(let j=0;j<12;j++)g(`rotate(${j*30})`,()=>line('M0 -22V-25',ink,2.4));
      p('M-7 -4L13 -23L7 4L-13 23Z',ink);
      p('M-7 -4L13 -23L7 4Z','#db3032');
      e(0,0,4,4,gold);
    });
  }
  if(!studio&&mark!=='none'){
    g(trail?'translate(107 407)':'translate(86 408)',()=>{
      e(0,0,32,32,gold,ink,3);
      e(0,0,27,27,trail?'#195465':'#252039',ink,1);
      if(mark==='note'){
        line('M-9 9V-12L13 -17V5','#fff1af',5);
        line('M-9 -6L13 -11','#fff1af',3);
        e(-14,10,7.5,6,'#fff1af');e(8,6,7.5,6,'#fff1af');
      }
      if(mark==='bolt')p('M1 -21H16L3 -4H16L-9 23L-4 5H-16Z','#ffe04b');
      if(mark==='mountain'){
        p('M-23 11L-8 -17L0 -1L8 -13L23 11Z','#b1c8cf');
        p('M-16 -2L-8 -17L-2 -6L-8 -9L-9 -4L-12 -7Z M2 -4L8 -13L16 0L10 -3L7 -1Z','#fffbee');
        line('M-16 15H15','#fcdda1',2);
      }
      if(mark==='tent'){
        p('M-22 13L-2 -17L22 13Z','#ff982e','#ffdf80',2);
        p('M-10 13L-2 -7L6 13Z',ink);
        line('M-8 -22L1 -12L7 -21','#ffcf9e',2);
      }
    });
  }
  if(studio){
    if(a.pencil)g('rotate(18 316 177)',()=>{
      box(309,74,16,148,1,'#ffb832',ink,2);
      box(308,73,18,23,4,'#ff8293',ink,2.4);
      box(307,93,20,15,1,'url(#metal)',ink,2);
      line('M313 111V212','#fff095',3.5);
      p('M309 222L317 242L325 222Z','#f4c487',ink,1.6);
      p('M313 233L317 242L321 233Z',ink);
    });
    if(a.apron){
      pair(()=>{
        p('M112 321L133 306L161 391H131Z','url(#denim)',ink,2);
        line('M120 322L143 389','#f4c796',2);
      });
      p('M107 362Q200 387 293 362L322 450H78Z','url(#denim)',ink,3);
      line('M112 370Q200 396 288 370','#edc790',2);
      pair(()=>e(138,384,8,8,gold,ink,2));
      line('M154 443L158 416H242L247 443','#bbab84',2.3);
    }
    if(mark==='brush')g('rotate(-12 75 408)',()=>{
      box(69,374,13,65,3,'#c77936',ink,2);
      p('M62 380Q51 367 73 341Q98 364 88 380Z','#90462e',ink,2.6);
      p('M58 367Q58 358 73 341Q90 354 91 368L82 363L77 370L69 364Z','#13dae3',ink,1.5);
      box(61,375,27,22,3,'url(#metal)',ink,2);
      line('M62 383H88M62 389H88',ink,1.3);
    });
    if(mark==='ruler')g('rotate(12 75 409)',()=>{
      box(57,348,35,80,2,'#ffce6c',ink,2.3);
      for(let j=0;j<9;j++)line(`M59 ${354+j*6}h${j%3?9:18}`,ink,2);
    });
    p('M32 402L111 407L103 450H24Z',cloth,c3,3);
    line('M36 410L107 415',hi,2.1);
    e(42,420,3,3,gold);e(100,423,3,3,gold);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 450" width="800" height="900" stroke-linejoin="round" stroke-linecap="round"><defs>${defs}</defs>${html}</svg>`;
}
