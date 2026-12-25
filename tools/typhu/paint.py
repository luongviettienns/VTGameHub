"""Bake the entire control surface, labels and tile art into a native Skia sprite sheet."""
import base64, io, json, math, subprocess
from pathlib import Path
import skia as sk
from PIL import Image

root=Path('games/typhu')
board=json.loads(subprocess.check_output(['node','-e',
   "console.log(JSON.stringify(require('./games/typhu/board.js')))"], encoding='utf8'))
sheet=sk.Surface(4096,4096)
c=sheet.getCanvas()
c.clear(0)
sprites={}
left=top=row=0
def sprite(name,w=100,h=100):
    global left,top,row
    c.restoreToCount(1)
    if left+w*2>sheet.width():
        top+=row+4
        row=left=0
    assert top+2*h<=sheet.height()
    sprites[name]=[left,top,2*w,2*h]
    c.save()
    c.translate(left,top)
    c.scale(2,2)
    c.clipRect(sk.Rect.MakeWH(w,h))
    left+=2*w+4
    row=max(row,2*h)

ink=0x48284a
dark=0x542739
cream=0xfff6d6
white=0xffffff
gold=0xffbd19
lime=0x9ddd33
orange=0xff7636
red=0xe93543
blue=0x1581db
sky=0x42d6fb
teal=0x129f97
jade=0x168651
pink=0xff6490
purple=0x8c48ba
brown=0x984023
cocoa=0x723126
def rgba(color,alpha=1.0):
    return ((max(0,min(255,int(round(alpha*255))))<<24)|(color&0xffffff))
def mix(c1,c2,t):
    r=int(((c1>>16)&255)*(1-t)+((c2>>16)&255)*t)
    g=int(((c1>>8)&255)*(1-t)+((c2>>8)&255)*t)
    b=int((c1&255)*(1-t)+(c2&255)*t)
    return (r<<16)|(g<<8)|b
def paint(color,stroke=0):
    p=sk.Paint(AntiAlias=True, Color=0xff000000|color if type(color)==int else 0xffffffff)
    if type(color)!=int:p.setShader(color)
    if stroke:
        p.setStyle(sk.Paint.kStroke_Style)
        p.setStrokeWidth(stroke)
        p.setStrokeJoin(sk.Paint.kRound_Join)
        p.setStrokeCap(sk.Paint.kRound_Cap)
    return p
def paintA(argb,stroke=0):
    p=sk.Paint(AntiAlias=True, Color=argb if type(argb)==int else 0xffffffff)
    if type(argb)!=int:p.setShader(argb)
    if stroke:
        p.setStyle(sk.Paint.kStroke_Style)
        p.setStrokeWidth(stroke)
        p.setStrokeJoin(sk.Paint.kRound_Join)
        p.setStrokeCap(sk.Paint.kRound_Cap)
    return p
def grad(y,h,*cols):
    return sk.GradientShader.MakeLinear([(0,y),(0,y+h)],[0xff000000|a for a in cols])
def gradA(y,h,*cols):
    return sk.GradientShader.MakeLinear([(0,y),(0,y+h)],list(cols))
def box(x,y,w,h,r,col,b=0,edge=ink):
    rect=sk.Rect.MakeXYWH(x,y,w,h)
    if col is not None:c.drawRoundRect(rect,r,r,paint(col))
    if b:c.drawRoundRect(rect,r,r,paint(edge,b))
def boxA(x,y,w,h,r,col,b=0,edge=0xff48284a):
    rect=sk.Rect.MakeXYWH(x,y,w,h)
    if col is not None:c.drawRoundRect(rect,r,r,paintA(col))
    if b:c.drawRoundRect(rect,r,r,paintA(edge,b))
def oval(x,y,rx,ry,col,b=0,edge=ink):
    rect=sk.Rect.MakeXYWH(x-rx,y-ry,2*rx,2*ry)
    if col is not None:c.drawOval(rect,paint(col))
    if b:c.drawOval(rect,paint(edge,b))
def ovalA(x,y,rx,ry,col,b=0,edge=0xff48284a):
    rect=sk.Rect.MakeXYWH(x-rx,y-ry,2*rx,2*ry)
    if col is not None:c.drawOval(rect,paintA(col))
    if b:c.drawOval(rect,paintA(edge,b))
def path(pts,col,b=0,edge=ink):
    p=sk.Path()
    p.moveTo(*pts[0])
    for point in pts[1:]:
        if len(point)==2:p.lineTo(*point)
        elif len(point)==4:p.quadTo(*point)
        else:p.cubicTo(*point)
    if col is not None:
        p.close()
        c.drawPath(p,paint(col))
    if b:c.drawPath(p,paint(edge,b))
def line(pts,color=ink,b=4):
    path(pts,None,b,color)
typeface=sk.Typeface.MakeFromFile('C:/Windows/Fonts/seguibl.ttf')
def text(s,x,y,size,color=ink,width=500,outline=0,edge=ink):
    font=sk.Font(typeface,size)
    font.setSubpixel(True)
    rect=sk.Rect()
    w=font.measureText(s,bounds=rect)
    c.save()
    c.translate(x,y)
    c.scale(min(1,width/max(w,1)),1)
    if outline:c.drawString(s,-w/2,-rect.centerY(),font,paint(edge,outline))
    c.drawString(s,-w/2,-rect.centerY(),font,paint(color))
    c.restore()
def star(x,y,r,col,b=0,edge=ink,n=5):
    path([(x+math.sin(i*math.pi/n)*r*(.5 if i%2 else 1), y-math.cos(i*math.pi/n)*r*(.5 if i%2 else 1)) for i in range(n*2)],col,b,edge)
def shine(x,y,r):
    star(x,y,r,white,0,ink,4)
def button(x,y,w,h,r,hi,lo):
    # Clean Tinted Glass: soft depth shadow, translucent satin gradient, crisp top glass sheen & thin luminous rim
    boxA(x,y+3.5,w,h,r,rgba(0x091326,.34))
    boxA(x,y+1.8,w,h,r,rgba(mix(lo,0x081120,.45),.52))
    boxA(x,y,w,h-1,r,gradA(y,h,rgba(hi,.93),rgba(lo,.96)))
    # Top glass reflection highlight clipped cleanly inside the rounded silhouette
    c.save()
    c.clipRRect(sk.RRect.MakeRectXY(sk.Rect.MakeXYWH(x+1,y+1,w-2,h-3),max(2,r-1),max(2,r-1)),True)
    boxA(x,y,w,max(8,(h-1)*.46),0,gradA(y,max(8,(h-1)*.46),rgba(white,.30),rgba(white,.04)))
    # Subtle bottom-edge rim bounce
    boxA(x,y+h-6,w,5,0,gradA(y+h-6,5,rgba(white,0),rgba(white,.14)))
    c.restore()
    # Thin slate outer border + luminous inner glass hairline
    boxA(x,y,w,h-1,r,None,1.55,rgba(0x13223a,.58))
    boxA(x+1.6,y+1.5,w-3.2,h-4.0,max(2,r-1.5),None,1.25,rgba(white,.54))
def dollarCoin(x,y,r,big=False):
    # Handcrafted 3D embossed golden dollar coin ($) with beveled rim, recessed face & gloss highlight
    c.save()
    c.translate(x,y)
    # Soft drop shadow + 3D metallic coin thickness bevel
    ovalA(0,r*.20,r*1.02,r*.98,rgba(0x0b1526,.30))
    oval(0,r*.12,r,r,grad(-r,2*r,0xd97d0c,0x8f4506),max(1.1,r*.08),0x4e2609)
    # Sunlit gold face
    oval(0,0,r,r,grad(-r,2*r,0xfffca6,0xffca28,0xe0820b),max(1.0,r*.075),0x6b3308)
    # Recessed inner minted medallion
    ir=r*.77
    oval(0,0,ir,ir,grad(-ir,2*ir,0xe58e0e,0xffc928,0xffe87a),max(.8,r*.055),0x9c4e0a)
    # Subtle minted rim highlight + diagonal glossy glass-gold sheen across top-left
    c.save()
    c.clipRRect(sk.RRect.MakeOval(sk.Rect.MakeXYWH(-r*.94,-r*.94,r*1.88,r*1.88)),True)
    ovalA(-r*.26,-r*.38,r*.82,r*.52,gradA(-r*.9,r,rgba(white,.38),rgba(white,.0)))
    c.restore()
    if big:
        for k in range(12):
            a=k*math.pi/6
            line([(math.cos(a)*r*.84,math.sin(a)*r*.84),(math.cos(a)*r*.91,math.sin(a)*r*.91)],0xfff4ad,max(1.0,r*.045))
    # Crisp embossed '$' symbol (bronze depth shadow + luminous cream-gold face)
    sz=r*(1.32 if big else 1.44)
    text('$',0,r*.07,sz,0x7d3a07,r*1.45)
    text('$',0,-r*.01,sz,0xfffbe2,r*1.45,max(1.0,r*.11),0x8f4508)
    if big:
        shine(r*.62,-r*.68,r*.30)
    c.restore()
def leaf(x,y,r):
    path([(x,y),(x-r*1.1,y-.1*r,x-r*.94,y-r),(x-r*.01,y-r*1.08,x,y)],grad(y-r,r,lime,jade),3)
    line([(x,y),(x-.53*r,y-.61*r)],jade,2.5)
def tree(x,y,s):
    box(x-5*s,y-24*s,10*s,31*s,3,0xc5702c,3)
    oval(x,y-38*s,26*s,27*s,grad(y-65*s,52*s,lime,jade),4)
    oval(x-9*s,y-48*s,8*s,5*s,0xd7ff71)
    line([(x,y-6*s),(x,y-35*s)],ink,3)
    line([(x,y-15*s),(x+11*s,y-26*s)],ink,3)
def drink(milkTea):
    line([(57,47),(66,13),(82,11)],ink,10)
    line([(57,47),(66,13),(82,11)],red if milkTea else pink,5)
    path([(23,35),(30,86),(70,86),(78,35)],grad(36,53,cream,0xffbd53 if milkTea else lime,orange if milkTea else jade),4)
    box(18,30,65,11,5,cream,4)
    line([(34,48),(37,67)],white,4)
    if milkTea:
        oval(30,26,17,17,0xffda30,3)
        for i in range(5):
            t=i*math.pi*.4
            line([(30,26),(30+12*math.sin(t),26+12*math.cos(t))],cream,2)
    else:
        leaf(49,34,28)
        c.save();c.translate(99,0);c.scale(-1,1);leaf(50,34,21);c.restore()
    for x in (45,60):oval(x,60,3,4,ink)
    line([(49,68),(52,72,56,68)],ink,2.5)

def draw(k):
    if k=='arrow':
        path([(9,36),(51,36),(51,19),(94,50),(51,81),(51,64),(9,64)],grad(25,46,0xff7953,red,0xbd2437),5)
        line([(17,43),(60,43),(60,35)],cream,3)
    if k=='bread':
        c.save();c.rotate(-29,50,50)
        box(7,38,86,34,17,0xf19838,4)
        box(8,44,84,16,8,red,4)
        for i in range(5):oval(20+15*i,47,10,8,lime,2)
        box(7,24,86,26,13,grad(24,28,0xffe98c,0xf49421),4)
        for x in [28,47,66]:line([(x,28),(x-5,36)],cream,5)
        c.restore()
    if k=='ice':
        path([(28,50),(50,91),(72,50)],0xffba56,4)
        line([(41,62),(50,69),(59,62)],brown,2)
        for x,y,r,col in [(36,44,19,mint),(63,44,19,pink),(50,27,19,0xffc948)]:
            oval(x,y,r,r,col,4);oval(x-6,y-6,5,3,cream)
        oval(52,11,6,6,red,3)
    if k=='tower':
        box(13,78,74,7,3,0xb76636,3)
        for j in range(3):
            h=70-j*21
            w=30-j*6
            box(50-w,h-13,w*2,20,1,0xffce72,3)
            for x in [38,50,62]:box(x-3,h-6,6,12,3,ink)
            path([(45,h-24),(55,h-24),(50+w+8,h-15),(50+w,h-10),(50-w,h-10),(50-w-8,h-15)],teal,3)
        star(50,10,7,gold,2)
    if k=='gift':
        box(20,38,60,48,6,grad(42,43,pink,red),4)
        for x in (36,64):oval(x,26,13,12,gold,4)
        box(13,32,74,20,5,red,4)
        box(42,32,16,54,2,gold,3)
        oval(50,27,9,8,0xffee59,3)
        shine(22,20,7)
    if k=='cup':
        oval(74,51,16,15,None,11)
        oval(74,51,16,15,None,5,cream)
        path([(13,35),(20,81,44,78),(69,81,76,35)],grad(35,41,white,0x7ad4ef),4)
        oval(45,35,31,9,cocoa,4)
        oval(45,34,19,4,0xca8651)
        oval(45,78,35,6,cream,3)
        for x in (34,53):line([(x,20),(x-8,13,x+2,10,x,6)],brown,3)
    if k=='drink':drink(True)
    if k=='leaf':drink(False)
    if k=='tree':tree(50,78,1.12)
    if k=='bridge':
        for j in [16,43,73]:box(j,46,10,30,2,brown,3)
        line([(9,64),(49,25,91,64)],ink,14)
        line([(9,64),(49,25,91,64)],red,7)
        line([(12,45),(49,6,88,45)],ink,5)
        line([(15,79),(31,71,47,79),(63,87,83,79)],blue,7)
    if k=='monument':
        box(22,34,56,42,0,brown,4)
        for i in range(5):box(19+i*13,33,10,45,1,cream,3)
        box(12,73,76,9,2,0xe59768,3)
        box(16,18,68,23,3,0xffc19d,4)
        box(13,14,74,8,2,cream,3)
        star(50,31,8,red)
    if k=='flag':
        line([(24,85),(24,15)],ink,7)
        path([(25,18),(53,2,79,21),(79,64),(53,45,25,60)],red,4)
        star(52,34,15,0xffdf39)
        oval(24,12,6,6,gold,3)
    if k=='shop':
        box(19,38,62,44,4,0xffb842,4)
        box(29,47,22,23,2,sky,3)
        box(59,52,14,29,2,teal,3)
        for i in range(5):
            x=10+i*16
            path([(x,41),(22+i*11,16),(33+i*11,16),(x+16,41),(x+8,56,x,41)],red if i%2==0 else cream,3)
    if k in ['train','bus']:
        a=red if k=='train' else gold
        for x in (31,69):
            box(x-6,65,12,20,3,ink)
            oval(x,26,7,7,cream,3)
        box(17,19,66,56,11,grad(21,57,a,orange),4)
        box(24,29,52,24,5,0x1d6293,3)
        line([(50,30),(50,51)],ink,3)
        line([(30,42),(36,35)],sky,4)
        for x in [31,69]:oval(x,63,6,6,cream,2)
        if k=='train':
            line([(39,78),(29,91)],brown,6);line([(61,78),(71,91)],brown,6)
            line([(29,87),(71,87)],brown,5)
    if k=='streetPlate':
        box(44,29,12,59,4,white,4)
        for y in [54,72]: box(46,y,8,9,1,red)
        box(31,84,38,7,3,ink)
        box(6,11,88,42,6,0x0857b2,4)
        box(12,17,76,30,3,None,2,white)
        line([(40,25),(60,25)],white,4)
        for x in [21,37,53,69]:line([(x,37),(x+9,37)],white,6)
    if k=='city':
        for x,y,w,col in [(27,12,29,blue),(56,35,25,pink),(12,45,29,gold)]:
            box(x,y,w,83-y,3,col,4)
            for yy in range(y+9,78,13):
                for xx in (x+7,x+w-8): box(xx-3,yy-3,6,6,1,cream)
    if k=='coin':
        dollarCoin(50,47,36,True)
    if k=='star':
        star(50,53,41,orange,5)
        star(50,47,41,grad(14,61,0xffff97,gold),4)
        for x in (42,59):oval(x,46,3,5,ink)
        line([(46,55),(50,60,55,55)],ink,3)
    if k=='mail':
        box(12,26,76,52,6,cream,4)
        line([(14,31),(49,59),(86,31)],ink,4)
        star(50,54,14,red,2)
    if k=='book':
        box(12,23,76,58,4,blue,4)
        for s in [-1,1]:
            path([(50,27),(50+14*s,14,50+32*s,21),(50+32*s,72),(50+14*s,65,50,76)],cream,3)
            for y in [36,47,58]:line([(50+s*7,y),(50+s*20,y-5,50+s*26,y-2)],brown,2)
    if k=='plane':
        path([(11,58),(39,38),(18,18),(28,14),(56,27),(80,9,89,13),(93,23,71,41),(81,73),(71,81),(53,54),(29,68),(26,84),(19,88),(14,72),(6,63)],grad(15,60,white,sky),4)
        line([(67,24),(72,30)],blue,4)
    if k=='police':
        # Iconic Vietnamese traffic police kepi cap + red band + gold star + striped baton
        line([(18,86),(82,66)],ink,13)
        line([(18,86),(82,66)],white,7)
        for t0,t1 in [(.15,.35),(.55,.75)]:
            line([(18+64*t0,86-20*t0),(18+64*t1,86-20*t1)],red,7)
        path([(18,46),(24,18),(50,11),(76,18),(82,46)],grad(12,34,0xffe46b,0xe0a224),4)
        box(20,42,60,13,3,red,3.5)
        path([(22,55),(50,69,78,55),(74,64),(50,74,26,64)],0x243248,3.5)
        oval(50,35,12,12,red,3)
        star(50,35,9,0xffec5c,1.5)
mint=0x7adf9b
for key in dict.fromkeys(s['icon'] for s in board['stops']):
    sprite(key)
    draw(key)

def pig():
    for s in [-1,1]:
        oval(49+s*30,40,12,17,pink,3)
    oval(49,55,35,29,grad(25,58,0xffd2ae,0xff93a4),3)
    for s in [-1,1]:
        oval(49+s*17,53,3.8,5,ink)
        oval(48+s*17,51,1,1,white)
        oval(49+s*23,60,6,3,0xff547b)
    oval(49,64,13,9,0xff7996,2.5)
    for x in [44,54]:oval(x,64,1.8,3,cocoa)
    path([(5,41),(40,5),(48,3,92,29),(56,41,5,41)],grad(9,32,0xfff287,0xffa418),3)
    line([(14,37),(57,33,86,26)],cream,2.6)
    star(48,10,8,red,2)
sprite('logo',264,105)
# Lettering and scarf, painted at double resolution.
path([(60,57),(233,54),(258,57),(244,74),(247,92),(211,87),(75,92),(48,98),(56,82),(40,68)],0xe92c44,5,ink)
box(76,55,154,39,13,grad(55,36,0xff6243,0xe32739),3)
text('PHỐ VIỆT',154,75,25,white,132,4,0x9c1e33)
c.save(); c.rotate(-4,150,46)
for y,col,b,stroke in [(39,ink,13,cream),(39,ink,9,ink),(36,gold,8,ink),(35,0xffdf32,3,0xa94321)]:
    text('TỶ PHÚ',165,y,47,col,161,b,stroke)
text('TỶ PHÚ',165,34,47,grad(15,37,0xffffb3,0xffde26,0xffb514),161)
c.restore()
c.save();c.translate(0,10);c.scale(.9,.9);c.rotate(-10,45,52);pig();c.restore()
shine(79,21,8)
star(248,17,13,gold,2.8)
star(26,91,10,gold,2.5)

def die(x,y,n,w,angle=0,hue=None):
    c.save();c.translate(x,y);c.rotate(angle,0,0);c.scale(w/50,w/50)
    box(-25,-20,50,49,10,0xf49871,4)
    box(-25,-26,50,49,10,grad(-22,40,white,0xffedad) if hue is None else hue,3.4)
    dots={1:[(0,0)],2:[(-1,-1),(1,1)],3:[(-1,-1),(0,0),(1,1)],
          4:[(-1,-1),(1,-1),(-1,1),(1,1)],5:[(-1,-1),(1,-1),(-1,1),(1,1),(0,0)],
          6:[(s,j) for s in [-1,1] for j in [-1,0,1]]}
    for i,j in dots[n]:oval(i*13,j*13-1,7 if n==1 else 4.55,7 if n==1 else 4.55,white if hue is not None else (red if n in (1,4) else ink))
    c.restore()
sprite('roll',188,90)
button(12,17,167,61,26,0xffe329,0xff7020)
die(54,33,1,41,18);die(32,55,5,44,-18)
text('CHỌN XÚC XẮC',118,46,22,white,104,5,0x9d3819)
shine(74,20,9)
for n in range(1,7):
    for key,hue in [('red',red),('blue',blue)]:
        sprite(key+str(n),72,72);die(36,35,n,55,0,hue)
for n in range(1,17):
    sprite('go'+str(n),104,68)
    button(5,4,94,54,18,0x8de934,0x13ad79)
    text(f'{n} ô',52,30,27,white,81,4,0x186148)
for key in ['home','back','plus','minus','aim','low','medium','high','sound','mute','next','close']:
    sprite(key,64,64)
    button(5,4,54,51,22,*( (0xff9556,red) if key in ['home','close'] else (0x5beaf1,0x167add)))
    if key=='home':
        box(21,25,22,17,2,cream,2.5)
        path([(15,27),(32,12),(49,27),(44,30),(32,21),(20,30)],red,2.5)
        box(29,32,7,10,1,brown)
    if key=='aim':
        oval(32,29,12,12,white,2)
        for i,j in [(0,1),(1,0),(0,-1),(-1,0)]:line([(32+i*10,29+j*10),(32+i*17,29+j*17)],ink,3)
        oval(32,29,5,5,red)
    if key in ('plus','minus','close','back','next'):
        for col,b in [(ink,10),(white,6)]:
            if key=='close':
                line([(23,20),(41,38)],col,b);line([(23,38),(41,20)],col,b)
            elif key in ['back','next']:
                s=1 if key=='next' else -1
                line([(32-s*5,18),(32+s*6,29),(32-s*5,40)],col,b)
            else:
                line([(21,29),(43,29)],col,b)
                if key=='plus':line([(32,18),(32,40)],col,b)
    if key in ('low','medium','high'):
        for i in range(3):
            box(18+10*i,32-8*i,8,10+8*i,2,0xffec63 if i<=['low','medium','high'].index(key) else 0x3179ae,1.8)
    if key in ('sound','mute'):
        path([(16,24),(23,24),(33,17),(33,42),(23,35),(16,35)],gold,2.5)
        if key=='sound':
            line([(38,24),(44,29,38,35)],white,3)
            line([(42,19),(53,29,42,40)],white,3)
        else:
            line([(38,25),(47,34)],red,4);line([(47,25),(38,34)],red,4)
sprite('explore',249,65)
button(6,4,237,51,19,0xfff9de,0xffdb80)
c.save();c.translate(11,7);c.scale(.46,.46);draw('book');c.restore()
text(f"Khám phá {len(board['stops'])} ô",144,29,21,ink,170)
sprite('guide',280,44)
box(4,3,272,38,15,0x135a75,2,cream)
text('Chạm ô hoặc kéo để xem phố',140,22,16,white,255)
sprite('choose',226,46)
box(4,3,218,39,18,0x204379,2,cream)
text('Chọn để tung ngay',113,22,17,white,200)
for j,s in enumerate(['Thấp','Vừa','Cao']):
    sprite('mode'+str(j),176,46)
    box(4,3,168,39,16,ink,2,cream)
    text('Đồ họa '+s,88,21,18,white,145)
# Die-cut stickers and miniature enamel street signs.
for i,s in enumerate(board['stops']):
    sprite('no'+str(i),42,30)
    box(1,2,40,26,10,s['color'],2,ink)
    text(str(i+1).zfill(2),21,15,19,white,32,3,ink)
for i,s in enumerate(board['stops']):
    sprite('stop'+str(i),332,89)
    button(5,5,322,74,21,0xfffee7,0xffe7a6)
    box(14,14,58,56,17,s['color'],2.5)
    c.save();c.translate(15,15);c.scale(.55,.55);draw(s['icon']);c.restore()
    text(str(i+1).zfill(2)+'  ·  '+s['district'].upper(),185,19,12,0xa24b27,191)
    text(s['name'],186,39,22,ink,204)
    text(s['caption'],193,63,14,0x704035,223)
for p in board['landmarks']:
    i=p['stop']
    sprite('pin'+str(i),184,46)
    path([(81,33),(103,33),(92,45)],ink)
    box(4,5,176,32,12,ink,2.7,white)
    box(4,2,176,31,12,grad(3,30,white,cream),2.7)
    oval(18,17,6,6,board['stops'][i]['color'],1.6)
    text(p['name'],99,17,18,ink,139)
sprite('focus',128,128)
for j in range(4):
    line([(12,38),(12,12),(38,12)],ink,11)
    line([(12,38),(12,12),(38,12)],gold,7)
    c.rotate(90,64,64)
sprite('here',120,100)
for x,flip in [(7,1),(113,-1)]:
    path([(x,35),(x+flip*18,51),(x,67)],0xff425d,10,white)
    path([(x,35),(x+flip*18,51),(x,67)],0xff425d,4,ink)
# Local table assets. Render all visible letters, numbers and markers offline.
def tab(key,label,w=126,h=58,hi=0x55dfff,lo=0x146fca):
    sprite(key,w,h)
    button(5,4,w-10,h-12,min(17,(h-12)/2),hi,lo)
    text(label,w/2,h/2-3,20.5,white,w-20,3.2,mix(lo,0x0b162a,.65))
def tag(key,label,w):
    sprite(key,w,40)
    boxA(2,4,w-4,34,17,rgba(0x071324,.32))
    boxA(2,2,w-4,34,17,gradA(2,34,rgba(0x143a5c,.88),rgba(0x0c213a,.93)),1.4,rgba(0xd9f2ff,.52))
    text(label,w/2,19,17.5,white,w-16,2.2,0x09192b)
def miniDie(x,y,n,w,angle,hue):
    c.save();c.translate(x,y);c.rotate(angle,0,0);c.scale(w/46,w/46)
    boxA(-23,-19,46,45,10,rgba(0x091326,.34))
    boxA(-23,-23,46,45,10,gradA(-23,45,rgba(mix(hue,white,.24),.98),rgba(mix(hue,0x101828,.16),.98)),1.6,rgba(white,.78))
    dots={1:[(0,0)],2:[(-1,-1),(1,1)],3:[(-1,-1),(0,0),(1,1)],
          4:[(-1,-1),(1,-1),(-1,1),(1,1)],5:[(-1,-1),(1,-1),(-1,1),(1,1),(0,0)],
          6:[(s,j) for s in [-1,1] for j in [-1,0,1]]}
    for i,j in dots[n]:oval(i*12,j*12-.5,5.8 if n==1 else 4.2,5.8 if n==1 else 4.2,white)
    c.restore()
for i,(label,hi,lo) in enumerate([('Gây sự',0xf45d6d,0xb91b39),('Làm ăn',0x3dbdf8,0x1462bd),('Vít ga',0xffcf40,0xd97706)]):
    sprite('pick'+str(i),146,85)
    button(5,4,136,73,20,hi,lo)
    if i==0:
        miniDie(29,41,4,29,-11,0xe6314c)
    elif i==1:
        miniDie(29,41,3,29,9,0x1577d6)
    else:
        miniDie(23,35,5,21,-13,0xe6314c)
        miniDie(34,47,6,21,11,0x1577d6)
    edge=mix(lo,0x0d1626,.62)
    text(label,90,27,21.5,white,92,3.2,edge)
    text('6–16 ô' if i==2 else '4–9 ô',90,54,18,cream,90,2.4,edge)
for i,name in enumerate(['Đi thử','2 người','3 người','4 người'],1):
    tab('seat'+str(i),name,108,54,0xffe05a,0xe58214)
    tab('idle'+str(i),name,108,54,0x2f6387,0x142c49)
def drawIsoHouse(i,color,scale_xy=1.0,ox=0,oy=0):
    c.save();c.translate(ox,oy);c.scale(scale_xy,scale_xy)
    hiC=mix(color,white,.22);loC=mix(color,0x1a0e24,.32)
    # Soft ground contact shadow
    ovalA(29,48.5,22.5,6.8,rgba(0x10182b,.34))
    # Isometric base plinth (left front & shaded right flank)
    path([(8,42),(27,50),(27,46),(8,38)],mix(color,0x181426,.15))
    path([(27,50),(48,41.5),(48,37.5),(27,46)],loC)
    # Front sunlit ochre-cream wall (facing bottom-left)
    path([(9,24.5),(27,32.5),(27,47),(9,39)],grad(24,23,0xfff9e6,0xf2d79c),1.4,0x3a2538)
    # Right shaded warm wall (facing bottom-right)
    path([(27,32.5),(46.5,24),(46.5,38.5),(27,47)],grad(24,23,0xe4c490,0xc69b67),1.4,0x3a2538)
    # Arched doorway + warm interior light on front wall
    path([(14.5,41.2),(14.5,33),(17.5,31.2,20.5,35),(20.5,43.8)],mix(color,0x1d1226,.24),1.2,0x3a2538)
    # Glowing amber windows on right side wall
    for wx,wy in [(31.5,35.5),(39.5,32)]:
        path([(wx,wy),(wx+4.8,wy-2.1),(wx+4.8,wy+4.4),(wx,wy+6.5)],0xffe37e,1.1,0x523124)
    # Slim Vietnamese awning over front facade
    path([(7.2,29.5),(27,38.2),(27,34.8),(7.2,26.2)],hiC,1.1,0x3a2538)
    # Pitched Vietnamese tiled roof (shaded right gable + sunlit left roof plane)
    path([(27,7),(49,21.8),(46.5,25.5),(27,33.5)],grad(7,26,color,loC),1.5,0x3a2538)
    path([(5,22.2),(27,7),(27,33.5),(7.5,25.5)],grad(7,26,hiC,color),1.5,0x3a2538)
    # Bright cream ridge trim & eaves accent
    line([(7.5,23.2),(27,9.6),(46.5,22.8)],0xfff4cf,1.8)
    # Tiny terracotta chimney
    box(36.5,9.5,5,9.5,1.2,0xee9545,1.2,0x3a2538)
    # Crisp circular owner medallion on roof crest
    oval(27,20.5,7.2,7.2,white,1.5,0x3a2538)
    oval(27,20.5,5.6,5.6,color)
    text(str(i+1),27,20.3,10.5,white,10)
    c.restore()
for i,color in enumerate([0xdd394c,0x1778df,0x1c9762,0x8944c6]):
    hi=mix(color,white,.2);lo=mix(color,0x0c1629,.35)
    for active in [0,1]:
        sprite(('turn' if active else 'funds')+str(i),112,47)
        boxA(4,6,104,37,18,rgba(0x081324,.34))
        boxA(4,4,104,37,18,gradA(4,37,rgba(mix(color,0x0e2038,.28),.90),rgba(mix(color,0x0a1628,.55),.94)))
        c.save();c.clipRRect(sk.RRect.MakeRectXY(sk.Rect.MakeXYWH(5,5,102,35),17,17),True)
        boxA(4,4,104,17,0,gradA(4,17,rgba(white,.24),rgba(white,.02)))
        c.restore()
        boxA(4,4,104,37,18,None,3.2 if active else 1.5,rgba(0xffdf5e,1.0) if active else rgba(white,.58))
        text('P'+str(i+1),25,22.5,19,white,33,2.5,0x0d192b)
        dollarCoin(54,22.5,9.0)
    sprite('seatPin'+str(i),50,50)
    ovalA(25,26.5,20,20,rgba(0x091426,.34))
    ovalA(25,24.5,20,20,gradA(5,40,rgba(hi,.96),rgba(lo,.98)),2.4,rgba(white,.92))
    text(str(i+1),25,24,26,white,24,2.8,0x0d192b)
    for built in [0,1]:
        sprite(('house' if built else 'plot')+str(i),56,56)
        if built:
            drawIsoHouse(i,color)
        else:
            # Sleek 3D-shaded property pennant pin with contact shadow
            ovalA(16,48.5,13,5.2,rgba(0x0c1426,.34))
            oval(15.5,47,11.5,4.6,grad(42,10,hi,lo),1.5,0x2a1a30)
            oval(15.5,46,7.5,2.6,cream)
            line([(15,10),(15,46.5)],0x2a1a30,4.6)
            line([(15,10),(15,45.5)],0xf7f2df,2.1)
            oval(15,8.5,3.8,3.8,grad(5,8,0xfff388,0xd98412),1.2,0x3a2314)
            # Soft waving pennant shadow + tinted gradient flag
            path([(16.5,11.5),(52,11.5),(45.5,23),(52,34.5),(16.5,34.5)],rgba(0x0b1526,.22))
            path([(16,9.5),(51.5,9.5),(45,21),(51.5,32.5),(16,32.5)],grad(9,24,hi,lo),1.8,0x2a1a30)
            line([(18.5,12.5),(47,12.5)],0xfff4d6,1.4)
            text(str(i+1),30.5,21,19,white,20,2.5,0x231429)
        # Transparent Clean-Glass owned tile frame so the 3D tile slab breathes underneath!
        sprite(('estate' if built else 'claim')+str(i),88,66)
        boxA(5,6,78,54,13,rgba(color,.17 if not built else .24))
        boxA(5,6,78,54,13,None,3.8,rgba(color,.94))
        boxA(7.5,8.5,73,49,10.5,None,1.5,rgba(white,.82))
        if built:
            # Luminous gold estate accent brackets on all 4 corners
            for cx0,cy0,sx,sy in [(11,12,1,1),(77,12,-1,1),(11,54,1,-1),(77,54,-1,-1)]:
                line([(cx0,cy0+sy*9),(cx0,cy0),(cx0+sx*11,cy0)],0xffdf5e,3.0)
    sprite('base'+str(i),72,38)
    ovalA(36,21.5,33,15,rgba(0x0b1426,.34))
    ovalA(36,19.5,33,15,gradA(5,30,rgba(hi,.94),rgba(lo,.96)),2.0,rgba(0x231429,.82))
    ovalA(36,18,28,11,None,1.6,rgba(white,.86))
    tag('your'+str(i),'Lượt P'+str(i+1),103)
    tag('win'+str(i),'P'+str(i+1)+' thắng!',138)
for i in range(10):
    sprite('digit'+str(i),18,30);text(str(i),9,15,23,white,15,2.6,0x101c30)
for key,name in [('buy1','Mua · 1'),('buy2','Mua · 2'),('build','Xây nhà'),('cancel','Hủy'),('again','Chơi lại')]:
    tab(key,name)
tab('done','Xong',126,58,0x4ee07a,0x12955e)
for key,name,w in [('site','Chạm đất sáng để xây',270),('draw','Đồng hạng',155),
                   ('total','Điểm',83),('wallet','Vàng',83),('empty','Đất trống',131),
                   ('fee0','Miễn thuê',135),('fee1','Thuê −1',120),('fee2','Thuê −2',120),
                   ('fee3','Thuê −3',120),('fee4','Thuê −4',120),('fee5','Thuê −5',120),
                   ('fee6','Thuê −6',120),
                   ('gain1','Thưởng +1',146),('gain2','Thưởng +2',146),('take1','Cướp +1',125),
                   ('take2','Cướp +2',125),('start2','Qua đích +2',148),('start3','Qua đích +3',148),
                   ('loss','Phố đêm −2',145),('luck','Xin lộc +3',145)]:
    tag(key,name,w)
for k,s,w,hi,lo in [
 ('createRoom','Tạo phòng',178,0xffca3a,0xe36614),
 ('joinRoom','Nhập mã',178,0x46d8f8,0x126ec4),
 ('passPlay','Chơi chung bàn',202,0x4ce087,0x109464),
 ('guideBook','Luật chơi',142,0xc878fb,0x7336c4),
 ('connect','Vào phòng',161,0x4ce087,0x109464),
 ('erase','Xóa',98,0xf86a62,0xbc2041),
 ('openMenu','Menu',100,0xffbe4a,0xe15c18)]:
    tab(k,s,w,60,hi,lo)
for ch in '0123456789ABCDEF':tab('key'+ch,ch,47,51)
sprite('banner',298,50)
boxA(4,6,290,40,20,rgba(0x071324,.34))
boxA(4,4,290,40,20,gradA(4,40,rgba(0x143b5e,.90),rgba(0x0c213a,.94)),1.5,rgba(0xd9f2ff,.55))
def encode(lossless=True,quality=94):
    arr=sheet.makeImageSnapshot().toarray(colorType=sk.ColorType.kRGBA_8888_ColorType,alphaType=sk.AlphaType.kUnpremul_AlphaType)
    dest=io.BytesIO()
    if lossless:
        Image.fromarray(arr[:top+row]).save(dest,format='WEBP',lossless=True,method=4)
    else:
        Image.fromarray(arr[:top+row]).save(dest,format='WEBP',lossless=False,quality=quality,alpha_quality=98,method=6)
    return dest.getvalue()

(root/'stickers.webp').write_bytes(encode())
print(len(sprites),'sprites',sheet.width(),top+row)
# Character cards and turn controls. All art, explanations and counters are prepainted.
base_keys=set(sprites)
sheet=sk.Surface(4096,5400)
c=sheet.getCanvas()
c.clear(0)
left=top=row=0
sprite('paper',408,328)
button(6,6,396,311,28,0xfffbe9,0xffde91)
box(13,13,382,45,19,0x11617e,3,ink)
for j in range(4):
    box(17,70+49*j,374,46,12,0xfff8dc if j%2 else 0xffedb7)
heroes=[
 ('Boy Phố','Bốc đầu','Đi lùi · miễn thuê','Thêm 2–3 vàng',0xff7040,0xc32546),
 ('Streamer Khô Gà','Livestream xin donate','Nhận 2 vàng · lượt lẻ lấy 1v','Khiên đỡ được · ngân hàng bù',0xf974d4,0x753ac4),
 ('Tên Cướp 36','Việc nhẹ lương cao','Cướp 3v (bàn 2: 2v)','Trong phạm vi 12 ô',0xffc22e,0xe35b24),
 ('Shark Water','Chốt deal','Lấy đất 9 ô tới · hết đất nâng nhà','Xây từ lượt sau',0x49daff,0x1764c0),
 ('Trần Tiger','Đứng Lại!','Hù ≤12 ô: lùi 3 ô + rơi 2v (2p: 1v)','Thêm +1v tiên tri · Khiên chặn',0xff982e,0xb9380c),
 ('Jack J97','Định Mức 5 Củ','Nhận +2 vàng quỹ Đom Đóm','Thuê nhà tới khóa trần tối đa 1v',0x2dd4bf,0x0f766e),
 ('Huấn Hoa Hồng','Có Làm Mới Có Ăn','Giảm 2v xây nhà / 1v mua đất','Lượt lẻ thu 1v người ít tài sản',0xf43f5e,0x881337),
 ('Bà Tân Vlog','Mâm Siêu To','Bày mâm 1 vòng trên đất mình (+1v)','Đi ngang nộp 2v (2p: 1v+1v)',0xfb7185,0xc2410c),
 ('Cảnh Sát GT','Thổi Nồng Độ','Nhốt Hỏa Lò ≤12 ô (+1v lượt lẻ)','Miễn chốt +2v · +1v tiền phạt tù',0xfacc15,0x1d4ed8)]
for i,(name,power,hint,tip,hi,lo) in enumerate(heroes):
    art=sk.Image.open('build/typhu/hero%d.png'%i)
    sprite('hero'+str(i),220,326)
    button(5,5,210,312,23,hi,lo)
    box(13,13,194,217,16,grad(13,217,0xfff9d7,0xffdb89))
    for x,y,r in [(31,43,10),(186,23,6),(174,82,7),(51,149,5),(23,113,6),(190,161,11)]:
        star(x,y,r,white,n=4)
    oval(110,196,69,10,0xe1a65c)
    c.drawImageRect(art,sk.Rect.MakeXYWH(11,12,198,198),sk.SamplingOptions(sk.FilterMode.kLinear))
    text(name,110,222,24,white,190,5,ink)
    text(power,110,248,18,0xfff588,191,3,ink)
    text(hint,110,274,15,white,194,2,ink)
    text(tip,110,294,15,white,188,2,ink)
    sprite('face'+str(i),96,96)
    oval(48,48,43,43,grad(5,90,hi,lo),5,white)
    c.clipRRect(sk.RRect.MakeRectXY(sk.Rect.MakeXYWH(6,6,84,84),42,42),True)
    c.drawImageRect(art,sk.Rect.MakeXYWH(-18,5,132,132),sk.SamplingOptions(sk.FilterMode.kLinear))
    tag('power'+str(i),power,198)
def prop(name):
    if name=='bomb':
        line([(67,36),(76,4),(87,18)],ink,7)
        star(87,15,16,orange,3);star(87,15,9,gold)
        oval(48,59,36,36,grad(25,65,0x5e668a,ink),4)
        oval(34,45,8,6,white);star(61,65,14,red,2)
    elif name=='chicken':
        for x in [39,51,63]:oval(x,21,10,14,red,3)
        oval(50,56,39,35,white,4)
        for x in [34,66]:oval(x,47,4,7,ink)
        path([(36,66),(50,54),(65,66),(50,79)],gold,3)
    elif name=='banana':
        path([(41,12),(58,14),(53,47),(69,70,92,68),(82,85,51,70),(34,94,9,78),(30,71,35,57),(22,64,7,51),(36,51,41,12)],gold,4)
        line([(48,27),(48,64),(37,73)],cream,5)
    elif name=='swap':
        for j,color in enumerate([red,blue]):
            path([(9,34),(9,53),(58,53),(58,68),(92,39),(58,14),(58,30)],color,4)
            c.translate(100,110);c.rotate(180,0,0)
    elif name=='magnet':
        for color,b in [(ink,28),(red,20)]:line([(20,13),(20,65),(22,103,76,93,79,65),(79,13)],color,b)
        for x in [20,79]:box(x-12,8,24,23,4,sky,3)
        star(50,37,13,gold,2)
    elif name=='cuff':
        # Glossy steel double handcuffs with chain links
        line([(36,36),(50,48),(64,36)],ink,10)
        line([(36,36),(50,48),(64,36)],0xdce6f2,5)
        for cx,cy in [(27,62),(73,62)]:
            oval(cx,cy,22,22,None,12,ink)
            oval(cx,cy,22,22,None,6,0xcbd5e1)
            oval(cx-6,cy-7,4,3,white)
            box(cx-7,cy-28,14,12,3,0x94a3b8,3)
        oval(50,47,6,6,gold,2.5)
    else:
        path([(50,5),(92,22),(83,72,50,96),(17,72,8,22)],blue,5)
        star(50,46,25,gold,3)
for name,label,line1,line2 in [
    ('bomb','Bom','Hạ 1 cấp nhà đối thủ','Chủ đất vẫn giữ đất'),
    ('chicken','Hóa gà','Buộc đối thủ đi 1 viên thường','Khóa thẻ và kỹ năng lượt tới'),
    ('banana','Vỏ chuối','Dừng người đi qua đầu tiên','Đặt cách mọi người ít nhất 2 ô'),
    ('swap','Đổi chỗ','Đổi vị trí với một người','Không kích hoạt ô đến'),
    ('magnet','Nam châm','Kéo về đất bạn gần nhất ≤ 6 ô','Thu tối đa 1 vàng'),
    ('cuff','Còng Số 8','Áp giải 1 đối thủ vào Hỏa Lò','Nộp phạt 2v hoặc tung 5–6 thoát'),
    ('shield','Khiên','Tự chặn một lần bị phá','Không tốn lượt dùng thẻ')]:
    sprite('card'+name,192,222)
    button(5,5,182,209,18,0xffe169,0xfd9243)
    box(13,13,166,133,12,grad(13,133,0xfffcef,0xffeda2))
    c.save();c.translate(46,23)
    prop(name)
    c.restore()
    text(label,96,137,22,white,159,4,ink)
    text(line1,96,166,16,ink,167)
    text(line2,96,189,16,ink,167)
    tag('tag'+name,label,126)
    sprite('prop'+name,114,114)
    c.save();c.translate(7,7);prop(name);c.restore()
for i,color in enumerate([0xdd394c,0x1778df,0x1c9762,0x8944c6]):
    hiC=mix(color,white,.22);loC=mix(color,0x1a0e24,.32)
    sprite('wall'+str(i),110,108)
    ovalA(56,96,43,10,rgba(0x10182b,.28))
    path([(16,80),(53,97),(53,90),(16,73)],mix(color,0x181426,.15))
    path([(53,97),(92,79),(92,72),(53,90)],loC)
    path([(18,47),(53,63),(53,91),(18,75)],grad(47,44,0xfff9e6,0xf2d79c),2.4,0x3a2538)
    path([(53,63),(90,46),(90,74),(53,91)],grad(46,45,0xe4c490,0xc69b67),2.4,0x3a2538)
    path([(28,79),(28,63),(34,60,40,67),(40,84)],mix(color,0x1d1226,.24),2.0,0x3a2538)
    for wx,wy in [(61,68),(77,61)]:
        path([(wx,wy),(wx+9.5,wy-4.2),(wx+9.5,wy+8.8),(wx,wy+13)],0xffe37e,1.8,0x523124)
    path([(15,57),(53,74),(53,67),(15,50)],hiC,1.8,0x3a2538)
    sprite('roof'+str(i),110,108)
    box(71,18,10,19,2.4,0xee9545,2.0,0x3a2538)
    path([(53,13),(95,41),(90,48),(53,64)],grad(13,51,color,loC),2.6,0x3a2538)
    path([(11,42),(53,13),(53,64),(16,48)],grad(13,51,hiC,color),2.6,0x3a2538)
    line([(16,44),(53,18),(90,43)],0xfff4cf,2.8)
    oval(53,39,12,12,white,2.2,0x3a2538)
    oval(53,39,9,9,color)
    text(str(i+1),53,38.5,16,white,14)
sprite('impact',108,108)
star(54,54,50,orange,4,ink,10)
star(54,54,38,gold,2,cream,10)
star(54,54,24,white,0,ink,10)
for i in range(1,7):
    sprite('die'+str(i),70,70);die(35,34,i,51)
for i in range(1,4):
    tab('stake'+str(i),str(i)+' vàng',98,52,0xffea69,orange)
for key,label,w in [
 ('startGame','Bắt đầu',148),('draft','Chọn nhân vật',200),('hand','Thẻ phá đám',154),
 ('pass','Đổi lượt',148),('show','Bắt đầu chọn',164),('skip','Bỏ qua',108),('plain','Hóa gà · 1 viên',198),
 ('use','Sử dụng',124),('stop','Dừng',105),('add','+3 vàng',131),('keep','Giữ cược',120),('fold','Rút lui',112),
 ('resume','Tiếp tục',143),('invite','Mời bạn',123),('lobby','Về phòng',143),('room','Phòng',98),
 ('xiu','Xỉu · 3–10',148),('tai','Tài · 11–18',148),('locked','Kỹ năng',120),
 ('status','Xem thẻ',122),('retry','Thử lại',121),('useSkill','Kỹ năng',120),
 ('bail','Nộp phạt · 2v',168),('bailFree','Ra miễn phí',160),('escape','Vượt ngục · 5–6',178)]:
    hi,lo=(0xff9570,0xe83847) if key in ['tai','fold','stop'] else (0xffd54f,0xd97706) if key=='bail' else (0x83ee6a,0x169960) if key in ['startGame','show','add','resume','use','useSkill','bailFree'] else (0x46dfff,0x1f68c4)
    tab(key,label,w,56,hi,lo)
for key,label,w in [
 ('selectHero','Chọn nhân vật',203),('hintHero','Mở kỹ năng từ vòng 2 · Hồi sau mỗi 6 vòng',465),
 ('occupied','Đã chọn',119),('secret','Đặt cược Xỉu hoặc Tài',244),('waiting','Chờ người chơi khác',227),('plus3','Có muốn thêm +3 vàng không?',296),
 ('peek','Đã hé 1 viên · Giữ hay Rút?',286),('result0','Xỉu thắng!',139),('result1','Tài thắng!',139),('door0','Xỉu',74),('door1','Tài',74),
 ('fee','Rút mất',98),('absent','Không cược',122),('private','Đến lượt bạn chọn',220),('noTarget','Không có mục tiêu hợp lệ',259),
 ('chooseSeat','Chọn đối thủ',160),('choosePlot','Chạm ô sáng trên bản đồ',259),('immune','Được bảo vệ',165),('blocked','Khiên đã chặn',176),
 ('offline','Mất kết nối',144),('yourRoom','Mã phòng',128),('newCard','Bốc thẻ',100),('plusGold','+1 vàng',118),('minusGold','−1 vàng',118),
 ('reverse','Đi lùi · miễn thuê',199),('fly','Sân bay · chọn điểm đến',263),('swap','Cà phê · đổi chỗ',200),
 ('readySeat','Sẵn sàng',117),('pending','Chờ đối thủ',124),('taken','Đã dùng',117),('unlock','Mở từ vòng 2',194),('join','Đang vào phòng',185),
 ('error','Lượt đã đổi · đang đồng bộ',294),('passed','Đã rút',95),('cool','Đang hồi',126),('shielded','Có khiên',129),
 ('emptyHand','Chưa có thẻ',164),('won','Lãi',66),('lost','Mất',70),('chose','Đã chọn xong',142),('me','Bạn',79),('suspended','Đã rời',96),
 ('rollE','Vượt ngục · Ra 5–6 thoát',248),('jailed','Đang ở Hỏa Lò',160),('policeDuty','Trực chốt · +2v',168),('escaped','Vượt ngục thành công!',224),('stayJail','Trượt! Ở lại Hỏa Lò',208)]:
    tag(key,label,w)
for ch in 'ABCDEF+-':
    sprite('digit'+ch,20,30);text(ch,10,15,22,white,17,3,ink)
for i,(name,power,hint,tip,hi,lo) in enumerate(heroes):
    sprite('caption'+str(i),346,84)
    button(5,4,336,72,17,hi,lo)
    text(power,173,23,19,white,303,4,ink)
    text(hint+' · '+tip,173,53,16,cream,312,3,ink)
    sprite('heroName'+str(i),273,60)
    text(name,136,28,34,white,253,7,ink)
tag('drag','Kéo để xoay',153)
tag('copied','Đã sao chép liên kết',214)
tag('shake','Đang lắc bát',159)
sprite('spark',64,64)
shine(32,32,29)
sprite('flower',100,100)
oval(50,50,42,42,0xd71e44,5,ink)
for j in range(5):
    a=j*math.pi*.4;oval(50+22*math.sin(a),50-22*math.cos(a),13,14,cream,2,ink)
oval(50,50,13,13,gold,2,ink)
sprite('landscapeHint',332,68)
button(5,4,322,55,22,0x168cb4,0x115086)
box(20,25,45,26,6,ink,2,cream)
box(25,29,32,18,3,0x5beaf1)
oval(61,38,1.6,1.6,white)
line([(28,21),(37,9,52,17)],gold,3)
path([(49,11),(57,20),(45,20)],gold,1)
text('Xoay ngang điện thoại',194,22,20,white,236,3,ink)
text('để nhìn rõ cả bàn cờ',194,43,16,cream,225)
sprite('manual',64,64)
button(4,4,56,53,19,0xfff9de,0xffae42)
c.save();c.translate(9,8);c.scale(.44,.44);draw('book');c.restore()
for i,color in enumerate([0xdd394c,0x1778df,0x1c9762,0x8944c6]):
    for active in [0,1]:
        sprite(('active' if active else 'wallet')+str(i),112,49)
        boxA(4,6,104,40,20,rgba(0x081324,.34))
        boxA(4,4,104,40,20,gradA(4,40,rgba(mix(color,0x0e2038,.28),.90),rgba(mix(color,0x0a1628,.56),.95)))
        c.save();c.clipRRect(sk.RRect.MakeRectXY(sk.Rect.MakeXYWH(5,5,102,38),19,19),True)
        boxA(4,4,104,18,0,gradA(4,18,rgba(white,.24),rgba(white,.02)))
        c.restore()
        boxA(4,4,104,40,20,None,3.2 if active else 1.5,rgba(0xffdf5e,1.0) if active else rgba(white,.58))
        ovalA(24,24,15.5,15.5,rgba(0xfff9e6,.96),1.6,rgba(0x13223a,.62))
        dollarCoin(52,34,7.4)
for i in range(len(heroes)):
    art=sk.Image.open('build/typhu/hero%d.png'%i)
    sprite('cut'+str(i),150,150)
    c.drawImageRect(art,sk.Rect.MakeXYWH(2,2,146,146),sk.SamplingOptions(sk.FilterMode.kLinear))
for key in set(sprites)-base_keys:sprites[key].append(1)
(root/'extras.webp').write_bytes(encode(lossless=False))
print('extras',sheet.width(),top+row)
# Separate atlas for WebGL, so the full HUD never needs to be uploaded to the GPU.
sheet=sk.Surface(1024,768)
c=sheet.getCanvas()
c.clear(0)
left=top=row=0
sprite('flagSign',330,48)
text('CHỦ TỊCH HỒ CHÍ MINH',165,22,28,0x942d2a,308)
# Blue enamel Hanoi street name plate with a double white keyline.
sprite('street',480,164)
box(1,1,478,162,11,0x073b93)
box(7,7,466,150,8,0x0645a2,4,white)
text('ĐƯỜNG',240,45,34,white,213)
text('TRẦN DUY HƯNG',240,110,56,white,435)
for x in [20,460]:
    for y in [20,144]:oval(x,y,2.6,2.6,0xc3dbf3)
for key,s,bg in [('cafe','CÀ PHÊ ĐƯỜNG TÀU',0x963831),('drinkSign','RAU MÁ XỨ THANH',0x168835),('lake','THÁP RÙA',0x127ba7),('breadSign','BÁNH MÌ',0xc83924),('prisonSign','NHÀ TÙ HỎA LÒ',0x963228)]:
    sprite(key,220 if key not in ('lake','breadSign') else 142,48)
    width=sprites[key][2]/2
    box(2,2,width-4,44,6,bg,3,cream)
    text(s,width/2,23,25,white,width-15)
encoded=base64.b64encode(encode()).decode('ascii')
(root/'sprites.js').write_text('const stickers='+json.dumps(sprites,separators=(',',':'))+
    '\nconst enamel="data:image/webp;base64,'+encoded+'"\n')
print('signs',sheet.width(),top+row)
