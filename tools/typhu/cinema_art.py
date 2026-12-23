"""Hand-painted UV sheet and small ornaments for the street dice and porcelain set."""
import base64, io, json, math
from pathlib import Path
import skia as sk
from PIL import Image

sheet=sk.Surface(2048,2048)
c=sheet.getCanvas()
c.clear(0)
navy,blue,sky,ivory=0x102e77,0x1454b7,0x64bdeb,0xfff8e6
amber,gold,light,dark=0xc06619,0xffbe3a,0xffeb89,0x44152a
def brush(col,b=0):
    p=sk.Paint(AntiAlias=True)
    if type(col)==int:p.setColor(col|0xff000000)
    else:p.setShader(col)
    if b:
        p.setStyle(sk.Paint.kStroke_Style)
        p.setStrokeWidth(b)
        p.setStrokeJoin(sk.Paint.kRound_Join)
        p.setStrokeCap(sk.Paint.kRound_Cap)
    return p
def grad(y,h,*cols):
    return sk.GradientShader.MakeLinear([(0,y),(0,y+h)],[v|0xff000000 for v in cols])
def rect(x,y,w,h,col):
    c.drawRect(sk.Rect.MakeXYWH(x,y,w,h),brush(col))
def circle(x,y,r,col,b=0):
    c.drawCircle(x,y,r,brush(col,b))
def line(points,col,b=0):
    p=sk.Path()
    p.moveTo(*points[0])
    for a in points[1:]:
        if len(a)==2:p.lineTo(*a)
        elif len(a)==4:p.quadTo(*a)
        else:p.cubicTo(*a)
    if not b:p.close()
    c.drawPath(p,brush(col,b))
def radial(n,r,fn):
    for j in range(n):
        c.save();c.rotate(j*360/n);c.translate(0,-r);fn(j);c.restore()
def lotus(x,y,s,edge,fill,accent):
    c.save();c.translate(x,y);c.scale(s,s)
    for ang in [-74,74,-48,48,-24,24,0]:
        c.save();c.rotate(ang)
        p=[(0,0),(-28,-2,-45,-37,0,-85),(45,-37,28,-2,0,0)]
        line(p,fill);line(p,edge,4)
        line([(0,-6),(-14,-22,-12,-40,0,-63),(12,-40,14,-22,0,-6)],accent)
        line([(0,-10),(0,-43)],fill,3);c.restore()
    circle(0,-3,9,edge);circle(0,-3,5,gold)
    c.restore()
def star(x,y,r,n,col):
    line([(x+math.sin(i*math.pi/n)*r*(.51 if i%2 else 1),y-math.cos(i*math.pi/n)*r*(.51 if i%2 else 1)) for i in range(2*n)],col)

# Underglaze gradients, scrollwork, blue lotus blossoms and gilt bands.
rect(0,0,2048,512,grad(0,512,0xcdeafa,ivory,0xe1f4ff,0x91bde3))
for y,h,col in [(8,17,navy),(29,7,blue),(65,9,gold),(85,12,navy),(107,4,blue),
                (380,5,blue),(391,29,navy),(424,5,ivory),(433,45,blue),(484,28,grad(484,28,amber,light,gold,amber))]:
    rect(0,y,2048,h,col)
for j in range(64):
    x=j*32
    line([(x,406),(x+16,395),(x+32,406),(x+16,417)],gold)
    line([(x,468),(x+16,442),(x+32,468)],ivory,4)
for j in range(8):
    x=256*j+128
    lotus(x,331,1.24,navy,ivory,blue)
    for flip in [-1,1]:
        c.save();c.translate(x,0);c.scale(flip,1)
        line([(18,349),(104,386,154,297,94,244),(61,214,54,274,86,259)],blue,6)
        line([(11,198),(38,122,109,119,113,181),(115,206,76,203,82,178)],navy,6)
        line([(45,179),(45,209,87,218,102,211),(70,240,43,222,45,179)],sky)
        circle(94,179,8,blue)
        c.restore()
    circle(x,145,13,blue);circle(x,145,6,gold)
    circle(x,357,6,blue)

# Concentric inlays on the two dishes. One gold lacquer and felt, one glazed.
def plate(white):
    c.save();c.translate(512 if white else 1536,1024)
    paper=0xe8f5ff if white else 0x07786a
    rect(-512,-512,1024,1024,paper)
    lines=[(503,18,gold),(487,9,navy),(478,5,blue),(421,7,navy),(408,5,gold),
           (375,4,blue),(359,4,sky)] if white else [(504,15,amber),(494,8,light),
           (480,22,0x793127),(470,5,gold),(454,13,amber),(445,6,light),
           (432,13,0x064541),(419,4,gold),(375,3,gold),(365,2,light)]
    for r,b,hue in lines:circle(0,0,r,hue,b)
    if white:
        radial(22,464,lambda j:lotus(0,5,.54,navy,ivory,blue))
        radial(22,432,lambda j:circle(61,-13,5,gold))
        radial(14,280,lambda j:lotus(0,0,.81,0xb2deef,0xf7ffff,0xc8e8fa))
        circle(0,0,181,0x9dcce2,6)
        radial(12,109,lambda j:line([(0,-52),(-22,0),(0,50),(22,0)],0xb2deef))
    else:
        radial(48,397,lambda j:line([(-24,0),(0,-14),(24,0),(0,14),(-24,0)],0xf6cf6d,3))
        radial(48,397,lambda j:circle(0,0,4,light))
        for r in [182,193,271,280]:circle(0,0,r,0x369782,4)
        radial(16,194,lambda j:lotus(0,0,.76,0x359780,paper,0x399781))
        star(0,0,175,12,0x31917b)
        circle(0,0,85,paper)
        star(0,0,72,5,0x51a285)
    c.restore()
plate(True);plate(False)

# Opposing faces add up to seven. Painted bevels inside every recessed pip.
dots=[[(0,0)],[(-1,-1),(1,1)],[(-1,-1),(0,0),(1,1)],
      [(i,j) for i in [-1,1] for j in [-1,1]]]
dots+= [dots[3]+[(0,0)],[(i,j) for i in [-1,1] for j in [-1,0,1]]]
for row,col in enumerate([0xf12646,0x1777f1,0xfff3d9]):
    for face,spots in enumerate(dots):
        x,y=face*160+80,1536+row*160+80
        rect(x-80,y-80,160,160,col)
        for a,b in spots:
            u,v=x+a*39,y+b*39
            r=23 if face==0 else 14
            fill=ivory if row<2 else (0xde1738 if face in (0,3) else 0x172048)
            circle(u,v+2,r+3,0xff8083 if not row else 0x65bafa if row==1 else 0xffffff)
            circle(u,v,r+2,0x822137 if not row else 0x133597 if row==1 else 0x986644)
            circle(u,v,r,grad(v-r,2*r,0xb1c8f9 if row<2 else 0x571321 if fill==0xde1738 else 0x08071d,fill,fill))

# Small woven pattern, tiled at the edge of the camera.
rect(960,1536,256,256,0x383838)
for x in [960,1088,1216]:
    for y in [1536,1664,1792]:
        c.save();c.clipRect(sk.Rect.MakeXYWH(960,1536,256,256));c.translate(x,y)
        radial(4,36,lambda j:line([(0,34),(-23,2,0,-29),(23,2,0,34)],0x8a8a8a,4))
        circle(0,0,48,0x636363,3);circle(0,0,17,0xa0a0a0)
        c.restore()

sprites={}
font=sk.Typeface.MakeFromFile('C:/Windows/Fonts/seguibl.ttf')
def lettering(s,x,y,size,width,col,edge):
    f=sk.Font(font,size)
    r=sk.Rect()
    length=f.measureText(s,bounds=r)
    c.save();c.translate(x,y);c.scale(min(1,width/length),1)
    c.drawString(s,-length/2,4-r.centerY(),f,brush(edge,9))
    c.drawString(s,-length/2,-r.centerY(),f,brush(edge,7))
    c.drawString(s,-length/2,-r.centerY(),f,brush(col))
    c.restore()
for i,(key,txt) in enumerate([('hoaTitle','CHIẾU HOA'),('champ','VÔ ĐỊCH'),('tied','ĐỒNG HẠNG')]):
    x,y=1220,1538+i*165
    sprites[key]=[x,y,582,160,2]
    c.save();c.translate(x,y)
    for s in [-1,1]:
        c.save();c.translate(291,0);c.scale(s,1)
        line([(177,50),(287,62),(256,101),(278,155),(170,129)],dark)
        line([(184,55),(277,67),(248,101),(266,146),(176,125)],0xb02436)
        line([(181,65),(264,74),(239,100),(254,136),(184,120)],gold,4)
        c.restore()
    banner=[(64,38),(291,-20,518,38),(510,137),(291,89,72,137),(64,38)]
    line(banner,grad(18,105,0xff5441,0xbf112f,0x8a1234));line(banner,dark,18);line(banner,grad(13,123,light,gold,light,amber),10)
    lettering(txt,291,65,67,378,0xfff4bd,0x741227)
    c.restore()

c.save();c.translate(1808,1536)
sprites['crown']=[1808,1536,230,168,2]
crown=[(25,49),(78,79),(114,19),(156,79),(210,49),(188,143),(41,143),(25,49)]
line(crown,grad(0,148,light,0xfff57a,gold,amber));line(crown,dark,10);line(crown,light,4)
for x,y in [(24,48),(114,19),(208,48)]:
    circle(x,y,16,dark);circle(x,y,12,light)
for x,col in [(67,0x2fcaff),(114,0xff2150),(161,0x2fcaff)]:
    circle(x,104,18 if x==114 else 13,light)
    circle(x,104,13 if x==114 else 9,col)
    circle(x-3,100,4,ivory)
line([(39,142),(114,130,190,142)],dark,27);line([(39,142),(114,130,190,142)],gold,18)
line([(39,136),(114,124,190,136)],light,5)
c.restore()
sprites['chip']=[1810,1710,114,118,2]
c.save();c.translate(1867,1765)
circle(0,7,52,dark);circle(0,6,48,0x994a08)
circle(0,0,48,grad(-48,96,0xfffca6,0xffca28,0xe0820b))
circle(0,0,48,0x6b3308,3.2)
circle(0,0,37,grad(-37,74,0xe58e0e,0xffc928,0xffe87a))
circle(0,0,37,0x9c4e0a,2.6)
for k in range(12):
    a=k*math.pi/6
    line([(math.cos(a)*40,math.sin(a)*40),(math.cos(a)*44,math.sin(a)*44)],0xfff4ad,2.2)
c.save()
c.clipRRect(sk.RRect.MakeOval(sk.Rect.MakeXYWH(-45,-45,90,90)),True)
c.drawOval(sk.Rect.MakeXYWH(-48,-52,74,48),brush(sk.GradientShader.MakeLinear([(0,-52),(0,-4)],[0x64ffffff,0x00ffffff])))
c.restore()
lettering('$',0,4,64,58,0x7d3a07,0x7d3a07)
lettering('$',0,-1,64,58,0xfffbe2,0x8f4508)
star(29,-31,14,4,ivory)
c.restore()
sprites['puff']=[1928,1710,116,118,2]
for x,y,r in [(-31,7,25),(0,-14,32),(29,9,27),(0,23,26)]:
    circle(1986+x,1768+y,r,0xffebbe)
    circle(1986+x,1761+y,r*.87,ivory)
for i,color in enumerate([0xffb627,0xff5174,0x00e4d9,0x8b5dfd]):
    sprites['ripple'+str(i)]=[970+i*60,1800,56,56,2]
    circle(998+i*60,1828,24,color,5)
    sprites['paper'+str(i)]=[970+i*60,1860,55,76,2]
    x=976+i*60
    line([(x,1866),(x+38,1869),(x+44,1924),(x+5,1920)],color)
    line([(x+3,1882),(x+39,1895)],ivory,5)
for i,(k,txt) in enumerate([('rollR','Gây sự'),('rollB','Làm ăn'),('rollY','Vít ga'),('rollP','Hóa gà')]):
    x=1810
    y=1832+i*52
    sprites[k]=[x,y,234,52,2]
    lettering(txt,x+117,y+24,35,206,0xfff6d8,dark)
pixels=sheet.makeImageSnapshot().toarray(colorType=sk.ColorType.kRGBA_8888_ColorType,alphaType=sk.AlphaType.kUnpremul_AlphaType)
dest=io.BytesIO()
Image.fromarray(pixels).save(dest,format='WEBP',lossless=True,method=4)
Path('games/typhu/porcelain.js').write_text('Object.assign(stickers,'+json.dumps(sprites)+')\nconst porcelainArt="data:image/webp;base64,'+base64.b64encode(dest.getvalue()).decode('ascii')+'"\n')
print('Cinema art',len(dest.getvalue()),'bytes')
