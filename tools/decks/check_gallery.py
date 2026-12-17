"""Exercise the offline art review. No gameplay or WebGPU assertions."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
page_url=(root / 'docs/decks/index.html').as_uri()
decks=[json.loads((root/f'shared/decks/{name}.json').read_text(encoding='utf8'))
       for name in ('night','trail','studio')]

with sync_playwright() as api:
    browser=api.chromium.launch(channel='chrome',headless=True)
    page=browser.new_page(viewport={'width':1024,'height':900})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_default_timeout(6000)
    page.goto(page_url)
    for t,deck in enumerate(decks):
        page.locator('.tabs button').nth(t).click()
        expected=[[card['art'][q['key']] in q['values'] for card in deck['cards']]
                  for q in deck['questions']]
        result=page.evaluate("""async expected=>{
            const get=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
            const tiles=all('.tile'),labels=all('.counts button');
            const assert=(pass,key)=>{if(!pass)throw Error(key)};
            assert(tiles.length===24,'grid size');
            await Promise.all(tiles.map(t=>t.firstChild.decode()));
            const sources=new Set(tiles.map(t=>t.firstChild.src));
            assert(sources.size===24,'images');
            for(let i=0;i<expected.length;i++){
                if(i)get('.next').click();
                const row=expected[i];
                assert(get('select').value===String(i),'question');
                const counts=labels.map(b=>Number(b.lastElementChild.textContent));
                const count=row.filter(Boolean).length;
                assert(counts.join(',')===[24,count,24-count].join(','),'totals');
                for(let j=0;j<24;j++){
                    tiles[j].click();
                    assert(get('.plate').textContent===tiles[j].textContent,'card name');
                    assert(get('.result').classList.contains('ok')===row[j],'answer '+i+'/'+j);
                    const detail=get('.cue').textContent.trim();
                    assert(detail&& !/undefined|null/.test(detail),'missing detail '+i+'/'+j);
                    assert(get('.hero img').src===tiles[j].firstChild.src,'portrait');
                }
                for(const mode of [1,2]){
                    labels[mode].click();
                    assert(tiles.every((b,j)=>b.classList.contains('dim')===(row[j]!== (mode===1))),'filter');
                }
                labels[0].click();
                get('.more').click();
                await get('.hero img').decode();
                assert(!sources.has(get('.hero img').src),'zoom');
                get('.hero').click();
            }
            get('.next').click();
            assert(get('select').value==='0','wrap');
            return expected.length*tiles.length;
        }""",expected)
        print(deck['title'],result,'answers, all questions and detail crops OK')
    for width,height in [(1920,1080),(1440,900),(1024,800),(736,800),(691,900),(505,860),(390,844),(320,740)]:
        page.set_viewport_size({'width':width,'height':height})
        page.wait_for_timeout(65)
        sizes=page.evaluate("""()=>{
            const el=document.getElementById('vtdesk');
            const cards=[...el.querySelectorAll('.tile')];
            const rows=new Set(cards.map(c=>c.offsetTop)).size;
            return [el.clientWidth,el.scrollWidth,el.offsetHeight,rows,
                cards.every(t=>t.clientWidth>=44&&t.clientHeight>=44&&t.scrollWidth<=t.clientWidth)]
        }""")
        assert sizes[0]==sizes[1] and sizes[4],(width,sizes)
        assert sizes[3]==(6 if width<=505 else 4),(width,sizes)
        print(width,height,'content',sizes)
    assert not errors,errors
    browser.close()
