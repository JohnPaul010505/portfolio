"""Render the badge UI around the real source portraits, without altering faces.

Run with a local portfolio server, e.g.:
python tools/build-contact-textures.py http://127.0.0.1:5530
Uses the existing portrait and its sunglasses version, as requested.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64
import sys

origin = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:5500/portfolio').rstrip('/')
assets = Path(__file__).resolve().parents[1] / 'assets'
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    page.route('**/contact-texture-builder', lambda route: route.fulfill(content_type='text/html', body='<html><head></head><body></body></html>'))
    page.goto(origin + '/contact-texture-builder')
    page.add_style_tag(url='https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500&family=Instrument+Serif&display=swap')
    page.evaluate("Promise.all([document.fonts.load('100px \"Instrument Serif\"'),document.fonts.load('40px Inter'),document.fonts.load('40px \"IBM Plex Mono\"')])")
    page.evaluate('''() => {
      const paths = [
        new Path2D('M625 403H677L635 500C620 538 591 553 552 553H449C429 553 424 542 433 529L478 469Q482 463 489 463H518L505 489Q498 502 516 502H552Q574 502 583 481Z'),
        new Path2D('M489 387 531 343H879C927 343 947 362 944 397C943 414 937 428 926 441H1046L1086 350H1138L1053 553H997L1028 484H929L900 553H843L878 475C863 482 849 484 832 484H720L690 553H635L685 438H844C870 438 886 425 891 408C897 392 882 387 867 387Z')
      ];
      window.drawJPH=(ctx,x,y,width,color)=>{
        ctx.save();ctx.translate(x,y);ctx.scale(width/714,width/714);ctx.translate(-424,-343);
        ctx.fillStyle=color;paths.forEach(path=>ctx.fill(path));ctx.restore();
      };
    }''')
    strap = page.evaluate('''() => {
      const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#101820';ctx.fillRect(0,0,1024,256);
      for(let y=0;y<256;y+=3){ctx.fillStyle=y%2?'#ffffff0b':'#00000020';ctx.fillRect(0,y,1024,1);}
      ctx.strokeStyle='#7990a05c';ctx.lineWidth=2;ctx.setLineDash([12,9]);
      for(const y of [17,239]){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1024,y);ctx.stroke();}
      ctx.translate(512,128);ctx.rotate(-Math.PI/2);drawJPH(ctx,-108,-32,216,'#f4f7fa');
      return canvas.toDataURL('image/png').split(',')[1];
    }''')
    (assets/'jph-lanyard-strap.png').write_bytes(base64.b64decode(strap))
    for theme, source in [('dark', 'portrait-transparent.png'), ('light', 'portrait-sunglasses-transparent.png')]:
        encoded = page.evaluate('''async ({source}) => {
          const photo = new Image(); photo.src = source; await photo.decode();
          const canvas = document.createElement('canvas'); canvas.width=1024; canvas.height=1440;
          const ctx=canvas.getContext('2d');
          const background=ctx.createLinearGradient(0,0,1024,1140);
          background.addColorStop(0,'#f0f3f5');background.addColorStop(1,'#cbd8e2');
          ctx.fillStyle=background;ctx.fillRect(0,0,1024,1440);
          drawJPH(ctx,66,87,214,'#142536');
          ctx.fillStyle='#4b5c6b';ctx.font='26px "IBM Plex Mono"';ctx.textAlign='right';ctx.fillText('CONTACT / 001',954,128);
          ctx.save();ctx.beginPath();ctx.rect(0,200,1024,935);ctx.clip();
          const scale=1024/photo.naturalWidth;
          ctx.drawImage(photo,0,205,1024,photo.naturalHeight*scale);ctx.restore();
          ctx.fillStyle='#101e2d';ctx.fillRect(0,1135,1024,305);
          ctx.fillStyle='#eaf2f8';ctx.textAlign='left';ctx.font='104px "Instrument Serif"';ctx.fillText('Jeypi.',60,1234);
          ctx.font='61px "Instrument Serif"';ctx.fillText('John Paul Hoquiton',60,1303);
          ctx.fillStyle='#b7ccdd';ctx.font='38px Inter';ctx.fillText('Web & Mobile Developer',63,1353);
          ctx.fillStyle='#e0eaf2';ctx.font='28px "IBM Plex Mono"';ctx.fillText('BUILDING USEFUL THINGS.',63,1410);
          return canvas.toDataURL('image/jpeg',.94).split(',')[1];
        }''', {'source': origin + '/assets/' + source})
        target=assets/f'contact-badge-{theme}.jpg'
        target.write_bytes(base64.b64decode(encoded))
        print(f'Wrote {target.name} using {source}')
    browser.close()
