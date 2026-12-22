import json, subprocess, time, math, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
out=ROOT/'evidence'
server=subprocess.Popen(['node',str(ROOT/'frontend/node_modules/vite/bin/vite.js'),'preview','--host','127.0.0.1','--port','5278','--strictPort'],cwd=ROOT/'frontend',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=subprocess.CREATE_NO_WINDOW)
checks={}; errors=[]
def verify(name, condition):
    checks[name]=bool(condition)
    print(name, 'PASS' if condition else 'FAIL',flush=True)
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',headless=True,args=['--force-high-performance-gpu','--use-angle=d3d11'])
        ctx=browser.new_context(viewport={'width':1280,'height':720})
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
        for n in range(20):
            try: page.goto('http://127.0.0.1:5278/',timeout=3500); break
            except Exception: time.sleep(.25)
        def until(condition,timeout=45000): page.wait_for_function(condition,timeout=timeout)
        def shot(name): page.screenshot(path=ROOT/'media'/('standalone-'+name+'.jpg'),quality=87)
        def st(): return page.evaluate('gameState')
        until('window.gameState && window.cityState && !cityState.busy')
        verify('direct_game_entry',page.get_by_text('Drive now',exact=True).is_visible())
        verify('visible_attribution',page.locator('#game-attribution').is_visible())
        verify('city_mode_hidden',not page.locator('#playNow').is_visible() and not page.locator('#leaveGame').is_visible())
        shot('welcome')
        page.get_by_text('Drive now',exact=True).click()
        until('gameState.riding && gameState.engine && !gameState.paused')
        s=st()
        page.keyboard.down('ArrowUp'); page.wait_for_timeout(1250); page.keyboard.up('ArrowUp')
        t=st();verify('accelerate_and_move',t['travel']>s['travel']+0.05 and t['speed']>0)
        shot('driving')
        page.keyboard.press('v');page.wait_for_timeout(450)
        verify('camera_change',st()['cam']!=t['cam'] or st()['view']!=t['view'])
        shot('camera')
        page.keyboard.press('m'); page.wait_for_timeout(400)
        verify('full_map',page.locator('#atlas').is_visible());shot('map')
        page.keyboard.press('m');page.wait_for_timeout(300)
        page.keyboard.press('Escape');page.wait_for_timeout(350)
        verify('pause_and_garage',page.locator('#garage').is_visible());page.locator('#garage').click();page.wait_for_timeout(500)
        verify('garage_open',page.locator('#garagePane').is_visible());shot('garage')
        # Independent fresh profile for an actual timed race
        ctx2=browser.new_context(viewport={'width':1280,'height':720})
        page2=ctx2.new_page();page2.on('pageerror',lambda e:errors.append(str(e)))
        page=page2;page.goto('http://127.0.0.1:5278/')
        until('window.gameState && window.cityState && !cityState.busy')
        page.get_by_text('Drive now',exact=True).click();until('gameState.riding && gameState.engine')
        page.keyboard.press('Escape');page.get_by_text('Races',exact=True).click()
        verify('race_menu',page.locator('#events').is_visible())
        page.locator('#events button').first.click();until('gameState.race.elapsed>=0');page.keyboard.down('ArrowUp')
        try: until('gameState.race.finished || (gameState.race.elapsed>10 && gameState.speed===0)',60000)
        finally: page.keyboard.up('ArrowUp')
        verify('race_completion',st()['race']['finished']);shot('race-result')
        checks['race_state']=st()['race']
        ctx2.close();ctx.close();browser.close()
except Exception as e:
    errors.append(type(e).__name__+': '+str(e)[:1000])
finally:
    server.terminate();server.wait(timeout=15)
    (out/'standalone-smoke.json').write_text(json.dumps({'checks':checks,'errors':errors},indent=2))
    print('SUMMARY',json.dumps({'checks':checks,'errors':errors}),flush=True)
sys.exit(0 if all(v for k,v in checks.items() if k!='race_state') and not errors and len(checks)>=9 else 1)