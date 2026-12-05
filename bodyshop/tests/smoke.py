"""Interaction smoke test. Requires Python and playwright; uses installed Edge on Windows."""
import functools
import http.server
import json
import os
from pathlib import Path
import tempfile
import threading
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root.parent))
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/{root.name}/bodyshop/'
edge = Path('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe')
executable = os.environ.get('BODYSHOP_BROWSER') or (str(edge) if edge.exists() else None)
artifacts = Path(tempfile.mkdtemp(prefix='bodyshop-qa-'))

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=executable, headless=True)
        page = browser.new_page(viewport={'width': 1500, 'height': 1000}, device_scale_factor=2,
                                accept_downloads=True)
        page.route('**/fonts.googleapis.com/**', lambda r: r.abort())
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        assert page.goto(url, wait_until='domcontentloaded').status == 200
        page.wait_for_timeout(100)
        assert not errors, errors
        original = page.evaluate('JSON.stringify(faces.map(f=>f.points))')
        page.locator('[data-preset=flare]').click()
        assert page.evaluate('state.boxes.length') == 1
        assert page.evaluate('variants(current()).length') == 2
        assert page.evaluate('JSON.stringify(faces.map(f=>f.points))') != original
        blend = page.evaluate('JSON.stringify(faces.map(f=>f.points))')
        page.locator('[data-mode=extend]').click()
        assert page.evaluate('JSON.stringify(faces.map(f=>f.points))') != blend
        page.locator('[data-mode=add]').click()
        assert page.evaluate('faces.some(f=>f.boxId===selected)')
        page.locator('#undo').click()
        assert page.evaluate('current().mode') == 'extend'
        page.locator('#redo').click()
        assert page.evaluate('current().mode') == 'add'
        page.locator('#undo').click()

        def drag_handle(kind, key, dx, dy):
            before = page.evaluate('current().' + key)
            h = page.evaluate('(kind)=>handles.find(h=>h.type===kind).p', kind)
            rect = page.locator('#viewport').bounding_box()
            page.mouse.move(rect['x'] + h[0], rect['y'] + h[1])
            page.mouse.down()
            assert page.evaluate('drag?.handle?.type') == kind
            page.mouse.move(rect['x'] + h[0] + dx, rect['y'] + h[1] + dy, steps=3)
            page.mouse.up()
            assert page.evaluate('current().' + key) != before, kind

        drag_handle('move', 'pos', 30, -10)
        page.locator('#editSize').click()
        drag_handle('width', 'width', -30, 0)
        drag_handle('height', 'height', 0, 25)
        drag_handle('depth', 'depth', 20, 15)
        page.locator('#editTaper').click()
        drag_handle('taper', 'taper', 25, 0)
        drag_handle('blend', 'blend', 25, 0)
        page.locator('#refine').click()
        assert page.evaluate('handles.filter(h=>h.type==="node").length') == 9
        drag_handle('node', 'nodes', 20, 15)
        page.locator('#symmetry').uncheck()
        assert page.evaluate('variants(current()).length') == 1
        page.locator('#duplicateBox').click()
        assert page.evaluate('state.boxes.length') == 2
        page.locator('#deleteBox').click()
        assert page.evaluate('state.boxes.length') == 1
        page.locator('#undo').click()
        assert page.evaluate('state.boxes.length') == 2
        page.locator('#save').click()
        saved = page.evaluate('JSON.stringify(state)')
        page.reload(wait_until='domcontentloaded')
        assert page.evaluate('JSON.stringify(state)') == saved
        with page.expect_download() as d:
            page.locator('#downloadProject').click()
        project = Path(d.value.path()).read_text(encoding='utf-8')
        assert json.loads(project)['version'] == 2
        page.locator('#deleteBox').click()
        page.locator('#projectFile').set_input_files({'name': 'project.json',
            'mimeType': 'application/json', 'buffer': project.encode()})
        page.wait_for_function('(saved)=>JSON.stringify(state)===saved', arg=saved)
        with page.expect_download() as d:
            page.locator('#export').click()
        obj = Path(d.value.path()).read_text(encoding='utf-8')
        assert obj.count('\nf ') == page.evaluate('faces.length')
        assert 'NaN' not in obj and 'Infinity' not in obj
        page.locator('#addBox').click()
        point = page.evaluate('project([-2.1,topY(-2.1)+.05,0])')
        rect = page.locator('#viewport').bounding_box()
        page.mouse.click(rect['x'] + point[0], rect['y'] + point[1])
        assert page.evaluate('state.boxes.length') == 3
        assert page.evaluate('validProject(state)')
        page.locator('#finishTab').click()
        page.get_by_role('button', name='British racing', exact=True).click()
        assert page.evaluate('state.color') == '#315e50'
        page.locator('#shapeTab').click()
        page.wait_for_timeout(2500)
        page.screenshot(path=str(artifacts / 'desktop.png'))
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_timeout(200)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.screenshot(path=str(artifacts / 'mobile.png'), full_page=True)
        assert not errors, errors
        browser.close()
        print('PASS: placement, deformation, integration modes, all handle drags, lattice, mirror,')
        print('duplicate/delete, history, local saves, JSON round trip, OBJ, paint, mobile, runtime.')
        print(f'Visual artifacts: {artifacts}')
finally:
    server.shutdown()
