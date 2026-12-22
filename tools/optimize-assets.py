"""Rebuild responsive portraits and preview images; keep downloadable originals."""
import json
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/optimized'
OUT.mkdir(exist_ok=True)
manifest = {}
sources = list((ROOT / 'assets').glob('portrait-*.png')) + [ROOT / 'assets/cv-page-1.png']
for source in sources:
    with Image.open(source) as original:
        image = ImageOps.exif_transpose(original).convert('RGBA')
        variants = []
        for width in sorted({min(image.width, w) for w in (480, 800, 1254)}):
            height = round(width * image.height / image.width)
            dest = OUT / f'{source.stem}-{width}.webp'
            image.resize((width, height), Image.Resampling.LANCZOS).save(dest, quality=88, method=6)
            variants.append(dict(path=dest.relative_to(ROOT).as_posix(), width=width, height=height, bytes=dest.stat().st_size))
        manifest[source.relative_to(ROOT).as_posix()] = dict(original_bytes=source.stat().st_size, variants=variants)
for name in ('html', 'css', 'javascript', 'flutter', 'supabase', 'firebase', 'react', 'vitejs'):
    source = ROOT / f'assets/{name}.png'
    with Image.open(source) as original:
        image = original.convert('RGBA')
        image.thumbnail((256, 256), Image.Resampling.LANCZOS)
        dest = OUT / f'{name}.webp'
        image.save(dest, lossless=True, method=6)
        manifest[source.relative_to(ROOT).as_posix()] = dict(original_bytes=source.stat().st_size,
            variants=[dict(path=dest.relative_to(ROOT).as_posix(), width=image.width, height=image.height, bytes=dest.stat().st_size)])
OUT.joinpath('manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
print(json.dumps(manifest, indent=2))
