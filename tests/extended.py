import json, subprocess, time, math, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
server=subprocess.Popen(['node',str(ROOT/'frontend/node_modules/vite/bin/vite.js'),'preview','--host','127.0.0.1','--port','5279','--strictPort'],cwd=ROOT/'frontend',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=subprocess.CREATE_NO_WINDOW)
checks={}; errors=[]
def verify(name, cond):
    checks[name]=bool(cond); print(name, 'PASS' if cond else 'FAIL',flush=True)
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',headless=True,args=['--force-high-performance-gpu','--use-angle=d3d11'])
        ctx=b.new_context(viewport={'width':1280,'height':720},record_video_dir=str(ROOT/'evidence'/'captures'),record_video_size={'width':1280,'height':720})
        page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
        for n in range(20):
            try: page.goto('http://127.0.0.1:5279/',timeout=3500);break
            except Exception: time.sleep(.25)
        until=lambda c,t=45000:page.wait_for_function(c,timeout=t)
        def st():return page.evaluate('gameState')
        def shot(n):page.screenshot(path=ROOT/'media'/('standalone-'+n+'.jpg'),quality=90)
        until('window.gameState&&window.cityState&&!cityState.busy')
        page.get_by_text('Explore on foot',exact=True).click()
        until('!gameState.riding&&!gameState.paused');before=st()
        page.keyboard.down('ArrowDown');page.keyboard.down('Shift');page.wait_for_timeout(950);page.keyboard.up('Shift');page.keyboard.up('ArrowDown')
        after=st();verify('walk_sprint_displacement',math.hypot(after['x']-before['x'],after['z']-before['z'])>.05);shot('walk')
        page.keyboard.down('ArrowUp');page.wait_for_timeout(850);page.keyboard.up('ArrowUp')
        page.keyboard.press('Escape');page.locator('#garage').click();page.locator('#garagePane select').first.select_option(index=1)
        page.wait_for_timeout(600);verify('vehicle_selection',st()['vehicle']!='astra')
        page.get_by_text('Recover here',exact=True).click();until('gameState.status==="ON_FOOT"')
        page.keyboard.press('f');until('gameState.status==="PARKED"');verify('enter_vehicle',st()['riding'])
        page.keyboard.press('e');until('gameState.engine');page.keyboard.down('ArrowUp');page.wait_for_timeout(3000);page.keyboard.up('ArrowUp');shot('vehicle')
        page.keyboard.press('Space');until('gameState.speed<.15');verify('parking',st()['parking'])
        page.keyboard.press('e');until('!gameState.engine');page.keyboard.press('f');until('gameState.status==="ON_FOOT"')
        verify('exit_vehicle',not st()['riding'])
        page.keyboard.press('Escape');page.get_by_text('Settings',exact=True).click();page.locator('#game-light').select_option('Rain');page.wait_for_timeout(500)
        verify('weather_control',page.evaluate('cityState.weather')=='Rain')
        page.locator('#prefs').get_by_text('Sound',exact=True).click();until('window.soundBus?.active')
        verify('audio_context_active',page.evaluate('soundBus.active')==True);shot('settings')
        page.locator('#saveDrive').click();page.wait_for_timeout(500);saved=st()
        page.reload();until('window.gameState&&window.cityState&&!cityState.busy')
        fixed=st();verify('saved_vehicle_position',fixed['vehicle']==saved['vehicle'] and math.dist(fixed['car'][:2],saved['car'][:2])<.01)
        page.get_by_text('Drive now',exact=True).click();until('gameState.riding&&gameState.engine')
        page.wait_for_timeout(1500);shot('resume')
        context_video=page.video
        ctx.close();path=context_video.path();print('VIDEO_PATH',path,flush=True)
        (ROOT/'evidence'/'recording-path.txt').write_text(str(path))
        b.close()
except Exception as e:errors.append(type(e).__name__+': '+str(e)[:1000])
finally:
    server.terminate();server.wait(timeout=15)
    (ROOT/'evidence'/'standalone-extended.json').write_text(json.dumps({'checks':checks,'errors':errors},indent=2))
    print(json.dumps({'checks':checks,'errors':errors}),flush=True)
sys.exit(0 if all(checks.values()) and not errors and len(checks)>=8 else 1)