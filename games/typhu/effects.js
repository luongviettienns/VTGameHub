'use strict'
// Table effects only react to public, accepted state changes. Positions are
// projected on each frame so zoom, rotation and resizing don't move a hit off its tile.
const TownFx=(()=>{
  const pi=Math.PI,sin=Math.sin,cos=Math.cos
  const norm=v=>Math.max(0,Math.min(1,v))
  const ease=v=>1-(1-norm(v))**3
  const pulse=v=>sin(pi*norm(v))
  let cue=null,receipt=null
  function inspect(tile,kind=''){
    if(game.owner[tile]<0)return
    receipt={tile,kind,until:performance.now()+ (kind?1600:2600)}
    dirty=true
  }
  function expired(now){
    if(!receipt||now<receipt.until)return false
    receipt=null
    return true
  }
  function caption(px,py){
    if(!receipt||!game||menu||aim||building||gallery>=0||rolling||travel)return
    const {tile,kind}=receipt,i=game.owner[tile]
    if(i<0)return
    const built=game.house[tile],label=kind==='build'?'xây nhà':kind==='deal'?'chốt đất':kind==='buy'?'mua đất':built?'có nhà':'sở hữu'
    const w=Math.min(288,W-safe[1]-safe[3]-12,260*scale)
    put('banner',px,py,w)
    put((built?'house':'plot')+i,px-w*.399,py,w*.125)
    const actor=room?.names?.[i]||'P'+(i+1)
    Book.label(actor+' '+label+' ô '+(tile+1),px+w*.052,py,w*.065,w*.745,'white')
    return true
  }
  function reaction(i,now){
    if(!cue||quality<2||reduced.matches)return 0
    const target=cue.kind==='bomb'?cue.before.owner[cue.tile]:cue.victim
    if(i!==target||!['bomb','rob','chicken','magnet','shield'].includes(cue.kind))return 0
    return pulse((now-cue.start-320)/440)
  }
  function change(before,g,now){
    if(!before||!g||before.turn!==g.turn||g.phase==='end'||g.hoa)receipt=null
    if(!before||!g||before.turn!==g.turn||g.phase==='end'||g.hoa){
      cue=null
      return
    }
    if(before.rev===g.rev)return
    const i=g.current
    let kind,tile,victim,from=before.pos[i]
    if(g.phase==='manage'&&before.phase==='manage'){
      tile=g.house.findIndex((built,x)=>built&&!before.house[x])
      kind='build'
      if(tile<0){
        tile=g.owner.findIndex((owner,x)=>owner===i&&before.owner[x]===-1)
        kind='buy'
      }
    }else if(before.phase==='choose'&&g.phase==='choose'&&!before.spent&&g.spent){
      const note=g.notice
      kind=note.kind
      victim=kind==='shield'?note.k:note.target
      tile=['bomb','banana','deal'].includes(kind)?victim:before.pos[victim]
      if(kind==='magnet'){tile=g.pos[victim];from=before.pos[victim]}
      if(kind==='reverse'||kind==='donate')tile=from
    }else if(before.phase==='swap'&&g.phase==='manage'){
      victim=before.pos.findIndex((p,k)=>k!==i&&p!==g.pos[k])
      if(victim>=0){kind='swap';tile=before.pos[victim]}
    }
    if(tile>=0&&['buy','build','deal'].includes(kind))receipt={tile,kind,until:now+1650}
    cue=tile>=0&&!reduced.matches?{kind,tile,victim,from,i,before,start:now}:null
  }
  function land(g,now){
    if(reduced.matches||!g.last||g.hoa)return
    const kind=g.notice?.kind==='shield'?'shield':g.last.stopped?'bananaHit':null
    if(kind)cue={kind,tile:g.last.end,from:g.last.end,i:g.current,start:now-325}
  }
  function live(now){
    if(cue&&(reduced.matches||now-cue.start>950))cue=null
    return !!cue
  }
  function spray(x,y,p,s,smoke=false){
    if(p<=0||p>=1)return
    const count=[4,9,15][quality]
    ctx.save()
    ctx.globalAlpha=1-norm((p-.49)*2)
    for(let j=0;j<count;j++){
      const a=j*2.4,r=(32+(j*31)%52)*ease(p)*s
      const cloud=smoke&&j%3===0
      put(cloud?'puff':j%2?'spark':'paper'+j%4,x+r*cos(a),y+.81*r*sin(a)+s*(53*p*p-26*p),s*(cloud?24:j%2?18:9)*(1-.25*p),a+p*5)
    }
    ctx.restore()
  }
  function fly(key,a,b,p,size,arc,spin){
    const k=p*p*(3-2*p)
    put(key,a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k-arc*pulse(p),size*(1+.33*pulse(p)),spin*p)
  }
  function property(cue,x,y,t){
    const {kind,i}=cue,build=kind==='build'
    const home=base*zoom
    const occupied=game.pos.some((p,k)=>!game.out[k]&&p===cue.tile)
    const [cx,cy,w]=lotMarker(x,y,home,occupied,build)
    // Keep even the roof bounce and construction dust inside the projected tile.
    ctx.save()
    ctx.beginPath()
    ctx.rect(x-home*.65,y-home*.65*slope,home*1.3,home*1.3*slope)
    ctx.clip()
    if(build){
      const wall=ease(t/330)
      ctx.save()
      ctx.translate(cx,cy+w*.43)
      ctx.scale(1,wall)
      put('wall'+i,0,-w*.43,w)
      ctx.restore()
      if(t>145){
        const f=norm((t-145)/300)
        const lift=.20*(1-f*f)+.045*pulse((t-445)/125)
        put('roof'+i,cx,cy-w*lift,w*(.52+.48*f),-.12*(1-f))
      }
      spray(cx,cy,(t-445)/420,w/145,true)
    }else{
      const drop=ease(t/350)
      put('plot'+i,cx,cy-w*(.36*(1-drop)+.06*pulse((t-350)/136)),w*drop,-.26*(1-drop))
      spray(cx,cy,(t-350)/496,w/145)
    }
    ctx.restore()
  }
  function fundPoint(i){
    const r=regions.find(r=>r.action==='inspect'+i)
    return r?[r.x,r.y]:[W/2,40]
  }
  function paint(now){
    if(!cue||!game||menu||gallery>=0||rolling||travel||game.hoa)return
    const {kind,tile,from,i,victim,before}=cue
    const s=Math.max(.74,scale),t=Math.max(0,now-cue.start)
    const p=norm(t/361),v=norm((t-361)/563)
    const a=tilePoint(from),b=tilePoint(tile),[x,y]=b
    ctx.save()
    ctx.globalAlpha=1-norm((t-778)/164)
    if(['reverse','donate','rob','deal'].includes(kind)){
      const id=game.hero[i],k=Math.min(s,W/365,H/482)
      const inOut=ease(t/200)*(1-norm((t-680)/200))
      const cx=W/2+(id===2?1:-1)*(1-inOut)*W*.52,cy=H*.35
      const beat=pulse(t/830)
      ctx.save();ctx.globalAlpha*=inOut
      put('caption'+id,cx+27*k,cy,274*k)
      const tilt=[-.49*beat,.17*sin(t/50),.28*beat,-.11*beat][id]
      const lift=[-16*beat,-10*Math.abs(sin(t/79)),7*beat,-8*ease(t/430)][id]
      put('face'+id,cx-131*k,cy+lift*k,k*(65+13*beat),tilt)
      if(id===1||id===3)put(id===1?'flower':'spark',cx-155*k,cy-29*k,k*31*beat,t/290)
      ctx.restore()
    }
    if(kind==='buy'||kind==='build'||kind==='deal'){
      if(kind==='buy')Show.coinStream(fundPoint(i),b,t,before.bank[i]-game.bank[i],s)
      ctx.globalAlpha=1
      property(cue,x,y,t)
    }else if(kind==='donate'||kind==='rob'){
      before.bank.forEach((amount,k)=>{
        if(amount>game.bank[k])Show.coinStream(fundPoint(k),fundPoint(i),t,amount-game.bank[k],s)
      })
      put('chip',...b,54*s*pulse(t/805),t*.006)
      spray(x,y,(t-249)/649,s)
    }else if(kind==='swap'||kind==='magnet'){
      const change=norm((t-126)/530)
      const size=36*s*(1-norm((t-613)/264))
      fly('face'+game.hero[victim],kind==='swap'?b:a,kind==='swap'?a:b,change,size,68*s,.38)
      if(kind==='swap')fly('face'+game.hero[i],a,b,change,size,-47*s,-.36)
      const cx=kind==='swap'?(a[0]+x)/2:x
      const cy=kind==='swap'?(a[1]+y)/2:y
      for(let j=0;j<quality+1;j++){
        const k=norm((t-j*103)/450)
        if(k>0&&k<1){
          ctx.save();ctx.globalAlpha*=1-k
          put('ripple'+(j%2?1:2),cx,cy,s*(121-85*k));ctx.restore()
        }
      }
      put('prop'+kind,cx,cy,61*s*pulse(t/760),kind==='swap'?pi*change:.24*sin(t/45))
      spray(x,y,(t-534)/380,s)
    }else if(kind==='reverse'){
      put('propswap',x,y-39*s,s*66*pulse(t/825),pi*ease(t/745))
    }else{
      const shield=kind==='shield',bomb=kind==='bomb'
      const icon='prop'+(kind==='bananaHit'?'banana':kind)
      if(p<1&&kind!=='bananaHit'&&!shield){
        if(bomb)put('house'+before.owner[tile],x,y,33*s)
        fly(icon,a,b,p,40*s,Math.min(H*.17,90*s),kind==='banana'?pi*2:0)
      }else{
        if(shield||kind==='bananaHit'){
          put(icon,x,y-18*s,s*74*ease((t-305)/188),sin(t/42)*.15)
        }else if(bomb){
          put('impact',x,y,s*86*pulse(v*1.54),v)
          for(const direction of [-1,1])put((direction===1?'roof':'wall')+before.owner[tile],
            x+direction*56*v*s,y+s*(-57*pulse(v)+29*v),39*s*(1-v),direction*v*4)
        }else{
          put(icon,x,y-36*s*pulse(v*1.47),s*(39+21*pulse(1.43*v)),.28*sin(v*8))
        }
        put('ripple'+(shield?2:0),x,y,(26+93*v)*s*(v<.95?1:0),v)
        spray(x,y,v,s,bomb||kind==='chicken')
      }
    }
    ctx.restore()
  }
  return {change,land,live,paint,caption,inspect,expired,reaction,hides(tile){return cue?.tile===tile&&['deal','build','buy','bomb'].includes(cue.kind)&&!menu&&!travel}}
})()
