from playwright.sync_api import sync_playwright
def svg(pad):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" fill="#164A33"/><g transform="translate(256 256) scale({pad}) translate(-256 -256)"><g transform="translate(0 40)"><path d="M116 60l92 92-92 92h48l92-92-92-92z" fill="#B9DFC9"/><path d="M196 60l92 92-92 92h48l92-92-92-92z" fill="#63B98B"/><path d="M276 60l92 92-92 92h48l92-92-92-92z" fill="#2E8B5E"/></g><text x="256" y="428" text-anchor="middle" font-family="MT" font-size="164" font-weight="800" fill="#fff" letter-spacing="-4">28</text></g></svg>'''
import base64
f=base64.b64encode(open('/tmp/mont800.ttf','rb').read()).decode()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome')
    for name,size,pad in (('icon-512',512,1.06),('icon-192',192,1.06),('apple-touch-icon',180,1.0),('icon-maskable-512',512,.8)):
        pg=b.new_page(viewport={'width':size,'height':size}); pg.set_content(f'<style>@font-face{{font-family:MT;src:url(data:font/ttf;base64,{f})}}body{{margin:0}}svg{{width:{size}px;height:{size}px;display:block}}</style>'+svg(pad)); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(150); pg.screenshot(path=f'icons/{name}.png'); pg.close()
    b.close()
