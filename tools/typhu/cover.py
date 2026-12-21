"""Render the Hub thumbnail from the board and encode it as WebP."""
from pathlib import Path
import io
from PIL import Image
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[2]/'games/typhu'
with sync_playwright() as api:
    browser=api.chromium.launch(channel='chrome')
    p=browser.new_page(viewport={'width':880,'height':620},reduced_motion='reduce')
    p.goto((root/'index.html').as_uri())
    p.wait_for_function('ready')
    p.evaluate("""()=>{
        paintHud=()=>{}
        setZoom(2.79)
        panX=-141
        panY=270
        setCamera()
        dirty=true
    }""")
    p.wait_for_function('!dirty')
    Image.open(io.BytesIO(p.screenshot())).save(root/'cover.webp', quality=89,method=5)
    browser.close()
