'use strict'
// Table effects only react to public, accepted state changes. Positions are
// projected on each frame so zoom, rotation and resizing don't move a hit off its tile.
const TownFx=(()=>{
  const pi=Math.PI,sin=Math.sin,cos=Math.cos
  const norm=v=>Math.max(0,Math.min(1,v))
  const ease=v=>1-(1-norm(v))**3
  const pulse=v=>sin(pi*norm(v))
  let cue=null
  function change(before,g,now){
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
  function property(cue,x,y,t,s){
    const {kind,i}=cue,build=kind==='build'
    const home=base*zoom
    const settle=ease((t-579)/350),drop=ease((t-90)/260)
    const w=(build?74:68)*s*(1-settle)+Math.max(12,home*.62)*settle
    const cx=x+settle*home*.398,cy=y-(1-settle)*22*s-home*.23*settle
    const wallet=fundPoint(i)
    if(kind!=='deal')Show.coinStream(wallet,[x,y],t,cue.before.bank[i]-game.bank[i],s)
    if(build){
      const wall=norm(t/265)
      spray(x,y,(t-383)/496,s,true)
      ctx.save()
      ctx.translate(cx,cy+w*.43)
      ctx.scale(1,wall)
      put('wall'+i,0,-w*.43,w)
      ctx.restore()
      if(t>145){
        const f=norm((t-145)/238)
        put('roof'+i,cx,cy-(1-f*f)*s*79-pulse((t-383)/120)*7*s,w,(-.21+.06*sin(t/28))*(1-f))
      }
    }else{
      spray(x,y,(t-350)/496,s)
      put('plot'+i,cx,cy-(1-drop)*82*s-9*s*pulse((t-350)/136),w*ease(t/158),-.26*(1-drop)+.204*pulse((t-330)/162))
    }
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
    if(kind==='buy'||kind==='build'||kind==='deal'){
      property(cue,x,y,t,s)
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
  return {change,land,live,paint,hides(tile){return cue?.tile===tile&&['deal','build','buy','bomb'].includes(cue.kind)&&!menu&&!travel}}
})()
