"""Render transparent HUD art from the same baked models used on the board."""
from base64 import b64decode
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path('build/typhu')
root.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    p=browser.new_page(viewport={'width':1200,'height':690},reduced_motion='reduce')
    p.on('pageerror',lambda e:print(e))
    p.goto(Path('games/typhu/index.html').resolve().as_uri())
    p.wait_for_function('ready')
    for i,data in enumerate(p.evaluate("""()=>{
      const cr=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
      cr.setSize(768,768)
      const cam=new T.OrthographicCamera(-1.06,1.06,1.06,-1.06,.1,20)
      cam.position.set(0,2.52,10);cam.lookAt(0,.985,0)
      const scene2=new T.Scene()
      const images=[0,1,2,3].map(i=>{
        const m=models['hero'+i].clone()
        m.visible=true;m.position.set(0,0,0);m.rotation.set(0,[-.11,-.12,.1,-.12][i],0)
        m.scale.setScalar(1)
        scene2.add(m);cr.render(scene2,cam);scene2.remove(m)
        return cr.domElement.toDataURL()
      })
      cr.dispose()
      return images
    }""")):
        (root/f'hero{i}.png').write_bytes(b64decode(data.split(',')[1]))
    browser.close()
