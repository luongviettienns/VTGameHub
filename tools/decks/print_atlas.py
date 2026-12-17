"""Export the print faces for the Blender studies from the reviewed HUD plates."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from base64 import b64decode
import json
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[2]
with sync_playwright() as api, ZipFile(root / "docs/decks/portraits.zip", "w") as archive:
    browser = api.chromium.launch(channel="chrome", headless=True,
                                  args=["--disable-gpu", "--disable-accelerated-2d-canvas"])
    page = browser.new_page()
    page.add_script_tag(path=str(root / "tools/decks/portrait.js"))
    for theme in ["night", "trail", "studio"]:
        deck = json.loads((root / f"shared/decks/{theme}.json").read_text(encoding="utf8"))
        sources = page.evaluate("({id,cards})=>cards.map(c=>drawPortrait(id,c))", deck)
        for card, svg in zip(deck["cards"], sources, strict=True):
            item = ZipInfo(f"{theme}/{card['id']}-{card['name']}.svg")
            archive.writestr(item, svg, compress_type=ZIP_DEFLATED, compresslevel=9)
        png = page.evaluate("""async ({id,cards})=>{
            const sheet=document.createElement('canvas');
            sheet.width=6*162;
            sheet.height=4*224;
            const ctx=sheet.getContext('2d',{willReadFrequently:true});
            ctx.fillStyle='#fff0cd';ctx.fillRect(0,0,sheet.width,sheet.height);
            ctx.textAlign='center';
            ctx.fillStyle='#1d1817';
            ctx.font='bold 27px "Segoe UI",sans-serif';
            ctx.imageSmoothingQuality='high';
            for(const [i,card] of cards.entries()){
                const picture=new Image();
                picture.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(drawPortrait(id,card));
                await picture.decode();
                const x=(i%6)*162, y=Math.floor(i/6)*224;
                ctx.drawImage(picture,x+5,y+5,152,171);
                ctx.fillText(card.name,x+81,y+208,146);
            }
            return sheet.toDataURL('image/png').split(',')[1];
        }""", deck)
        (root / f"docs/decks/{theme}.png").write_bytes(b64decode(png))
    browser.close()
