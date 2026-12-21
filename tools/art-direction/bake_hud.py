"""Bake original tabletop materials and card sheets. Run from the repo root with
Python, numpy, Pillow and Playwright (Chrome). The client needs only the WebPs.
"""
import base64
from pathlib import Path

import numpy as np
from PIL import Image, ImageColor, ImageDraw
from playwright.sync_api import sync_playwright

EMBER = Path('games/ember/hud')
GUESS = Path('games/guess/hud')
for directory in (EMBER, GUESS):
    directory.mkdir(exist_ok=True)
rng = np.random.default_rng(83)


def save(im, folder, name):
    im.save(folder / (name + '.webp'), quality=76 if name in ('felt','rail','paper','stock') else 92, method=6)


def surface(size, colors, grain=3, kind='metal'):
    """Pigment, tool marks and reflected light, in print resolution."""
    w, h = size
    y, x = np.mgrid[0:h, 0:w]
    t = y / h
    if kind == 'gold':
        t = (x + y * .34) / (w + h * .34)
    if kind == 'felt':
        t = np.hypot((x / w - .47) * 1.2, (y / h - .32)) * 1.13
    knots = np.linspace(0, 1, len(colors))
    rgb = np.array([ImageColor.getrgb(c) for c in colors])
    tone = np.stack([np.interp(t, knots, c) for c in rgb.T], axis=-1)
    noise = rng.normal(0, grain, (h, w))
    if kind == 'felt':
        noise += 3 * np.sin(x * 1.9 + y * 2.7) + 2 * np.cos(x * 2.9 - y)
    if kind == 'metal':
        noise += rng.normal(0, 2, (h, 1)) + 6 * np.sin(x * .043 + y * .025)
    if kind == 'wood':
        grainline = y + 3 * np.sin(x / 65) + 2 * np.sin(x / 25 + y / 30)
        noise += 7 * np.sin(grainline * 1.9) + 5 * np.sin(grainline * .51)
    if kind == 'paper':
        noise += 4 * np.sin(x * .019 - y * .032) + 2 * np.cos(x * .05 + y * .03)
    return Image.fromarray(np.clip(tone + noise[:, :, None], 0, 255).astype('uint8'))


def fastener(pen, x, y, r):
    for a, color in [(r + 2, '#21120e'), (r, '#ba7936'), (r - 2, '#f3c87d')]:
        pen.ellipse((x - a, y - a, x + a, y + a), color)
    pen.arc((x - r, y - r, x + r, y + r), 20, 150, '#713318', 3)
    pen.line((x - r // 2, y + r // 2, x + r // 2, y - r // 2), '#634025', 2)


def plaque(folder, name, face, kind='metal', bevel=16, studs=False):
    # Nine-slice. Keep corners and fasteners inside the outer 30 texels.
    w, h = 360, 120
    sheet = Image.new('RGBA', (w, h))
    gold = surface((w, h), ['#9c5b30', '#ffe6aa', '#9a5825', '#e9ad5e',
                             '#fff2bd', '#8d4922', '#e4a65a'], 4, 'gold')
    for d, material in [(0, '#130e0a'), (3, '#75401c'), (5, gold), (10, '#4d2c1e'),
                        (12, surface((w, h), face, 4, kind))]:
        a, b, c = w - 1 - d, h - 1 - d, max(1, bevel - d // 2)
        mask = Image.new('L', (w, h))
        ImageDraw.Draw(mask).polygon([(d+c, d), (a-c, d), (a, d+c), (a, b-c),
                                      (a-c, b), (d+c, b), (d, b-c), (d, d+c)], 255)
        sheet.paste(material, (0, 0, w, h), mask)
    pen = ImageDraw.Draw(sheet)
    pen.line((23, 13, w-24, 13), '#ffedbd' if name == 'lit' else '#976238', 2)
    pen.line((23, h-14, w-24, h-14), '#231014', 3)
    if studs:
        for x in (21, w-22):
            for y in (21, h-22):
                fastener(pen, x, y, 5)
    save(sheet, folder, name)


def dial():
    sz = 156
    y, x = np.mgrid[:sz, :sz] - 77.5
    radius = np.hypot(x, y)
    a = np.arctan2(y, x)
    rim = .5 + .28 * np.cos(a * 2 - 1.7) + .15 * np.cos(5 * a) - .1 * np.sin(a)
    bands = np.interp(radius, [0, 48, 52, 54, 56, 59, 61, 64, 68, 71, 74, 78],
                       [0, 0, .07, .25, .7, .08, .04, .76, 1, .42, .06, 0])
    v = bands * (rim + .47)
    v += np.where(radius < 54, .09 - y / 900 + .055 * np.cos(radius / 40), 0)
    v += np.where((radius > 62) & (radius < 67), .11 * np.cos(a * 56), 0)
    arr = np.stack([15 + v * 247, 16 + np.maximum(0, v)**1.3 * 172,
                    17 + np.maximum(0, v)**1.7 * 87, np.clip(77-radius, 0, 1) * 255], axis=-1)
    save(Image.fromarray(np.clip(arr, 0, 255).astype('uint8')), EMBER, 'dial')


def rail():
    # Mahogany case with inlaid corner guards. Centre is recessed green felt.
    w, h = 750, 620
    im = Image.new('RGBA', (w, h))
    wood = surface(im.size, ['#5b2816', '#ae6134', '#733416', '#361810'], 5, 'wood')
    for d, color in [(0, '#100f0b'), (4, '#c98648'), (9, wood), (24, '#52210e'),
                     (27, '#e8ae61'), (31, '#1d1210'), (39, '#0b1c18'),
                     (43, surface(im.size, ['#173c32', '#09221e'], 6, 'felt'))]:
        mask = Image.new('L', im.size)
        ImageDraw.Draw(mask).rounded_rectangle((d, d, w-1-d, h-1-d), max(12, 43-d), 255)
        im.paste(color, (0, 0, w, h), mask)
    pen = ImageDraw.Draw(im)
    for x, dx in ((0, 1), (w-1, -1)):
        for y, dy in ((0, 1), (h-1, -1)):
            guard = [(x+u*dx, y+v*dy) for u,v in [(4,32),(31,4),(68,4),(65,13),(37,17),
                                                   (17,37),(13,65),(4,68)]]
            pen.polygon(guard, '#d69848', '#421c12', 2)
            pen.line(guard[:3], '#ffe3a4', 3)
            fastener(pen, x+22*dx, y+22*dy, 7)
    save(im, GUESS, 'rail')


def folder():
    # Aged card stock. Fold marks and double rules stay inside the slice.
    im = surface((640, 760), ['#ffeac0', '#f4dfb4', '#f1d5a0'], 5, 'paper').convert('RGBA')
    pen = ImageDraw.Draw(im)
    for d, color, width in [(0, '#69402a', 5), (6, '#fff4cf', 3),
                            (18, '#b98448', 2), (24, '#d6aa68', 2)]:
        pen.rectangle((d, d, im.width-1-d, im.height-1-d), outline=color, width=width)
    for x in (22, im.width-23):
        for y in (22, im.height-23):
            pen.polygon([(x,y-9),(x-9,y),(x,y+9),(x+9,y)], '#80562b')
    save(im, GUESS, 'paper')


def gauge():
    im = Image.new('RGB', (450, 52), '#0c0d10')
    for i, c in enumerate(['#35dc99','#ffde57','#ff9525','#ff4431','#bb163d']):
        band = surface((86,44), ['#241e22', c, '#ffedbc', c, c, '#431f1a'], 2)
        im.paste(band, (i*90+2, 4))
    pen = ImageDraw.Draw(im)
    for x in range(0,450,18):
        pen.line((x, 6, x, 17 if x%90 else 45), '#281c18', 3)
    save(im, EMBER, 'gauge')
    for name, tint in [('on','#ff7d14'),('off','#42393a')]:
        lamp = surface((36,76), ['#231710', tint, '#ffe28a' if name == 'on' else '#655f56',
                                  tint, '#281816'], 2)
        ImageDraw.Draw(lamp).rectangle((0,0,35,75), outline='#170e0a', width=4)
        save(lamp, EMBER, name)


plaque(EMBER, 'plate', ['#534539', '#272627', '#191820', '#261f1b'], studs=True)
plaque(EMBER, 'lit', ['#bc6a25', '#653310', '#432118', '#7c3a18'], studs=True)
plaque(EMBER, 'danger', ['#c94a26', '#81201c', '#470e13', '#8e1912'], studs=True)
plaque(EMBER, 'brass', ['#ffeab5', '#ffd17d', '#e8a84d', '#ce702c'])
dial()
gauge()
save(surface((240, 330), ['#ffedc5', '#fffae4', '#ffeac1'], 5, 'paper'), EMBER, 'stock')
save(surface((1200, 900), ['#286957', '#144539', '#072721', '#041816'], 6, 'felt'), GUESS, 'felt')
rail()
folder()
plaque(GUESS, 'jade', ['#377e6e','#194f46','#0d3c35','#0c2f2d'], 'felt', 11)
plaque(GUESS, 'ruby', ['#b05536','#952f2a','#702420','#501614'], 'paper', 11)
plaque(GUESS, 'ivory', ['#ffebc0','#ffecc7','#fce6b2','#ffdf9f'], 'paper', 9)


def bake_sheets():
    with sync_playwright() as api:
        browser = api.chromium.launch(channel='chrome')
        page = browser.new_page()
        for source in ['shared/decks/catalog.js', 'tools/decks/portrait.js',
                       'games/ember/rules.js', 'games/ember/art.js']:
            page.add_script_tag(path=source)
        def atlas(folder, name, markup, columns, w, h, quality=.87):
            uri = page.evaluate("""async ([items,cols,w,h,quality]) => {
                const sheet = document.createElement('canvas')
                sheet.width = cols*w
                sheet.height = Math.ceil(items.length/cols)*h
                const ctx = sheet.getContext('2d')
                for (const [i,svg] of items.entries()) {
                    const img = new Image()
                    img.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
                    await img.decode()
                    ctx.drawImage(img, (i%cols)*w, Math.floor(i/cols)*h,w,h)
                }
                return sheet.toDataURL('image/webp',quality).split(',')[1]
            }""", [markup, columns, w, h, quality])
            (folder / (name + '.webp')).write_bytes(base64.b64decode(uri))
        decks = page.evaluate("DECKS.map(d=>[d.id,d.cards.map(c=>drawPortrait(d.id,c))])")
        samples = [photos[i] for _, photos in decks for i in [0, 5, 8]]
        atlas(GUESS, 'samples', samples, 3, 192, 216)
        for name, portraits in decks:
            atlas(GUESS, name, portraits, 6, 400, 450)
        cards = page.evaluate("""[...Object.keys(Ember.cards).map(k=>printArt(k)),
            ...Object.keys(Ember.events).map(k=>printArt(k,true))].map(svg=>
              svg.replace('<svg ', '<svg width="360" height="292" xmlns="http://www.w3.org/2000/svg" '))""")
        atlas(EMBER, 'faces', cards, 8, 360, 292, quality=.78)
        browser.close()


bake_sheets()
