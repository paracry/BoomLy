# Makes assets/thumbs/<id>.jpg for the flower picker.
#   python tools/thumbs/make_thumbs.py            all flowers
#   python tools/thumbs/make_thumbs.py tulips     one flower
# Needs Node.js, Python 3, numpy and Pillow.
import os, sys, json, subprocess
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from render import render

def all_ids():
    js = ("globalThis.self=globalThis;const fs=require('fs'),vm=require('vm');"
          "for(const f of ['js/config.js','js/core/math.js','js/data/palettes.js','flowers/manifest.js'])"
          "vm.runInThisContext(fs.readFileSync(f,'utf8'));console.log(JSON.stringify(FLOWERS.map(f=>f.id)))")
    return json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT))

ids = sys.argv[1:] or all_ids()
os.makedirs(os.path.join(ROOT, 'assets', 'thumbs'), exist_ok=True)
for fid in ids:
    subprocess.run(['node', os.path.join(HERE, 'dump.js'), fid, 'none', 't_' + fid, '600000'], check=True, cwd=ROOT)
    im = render('t_' + fid, yaw=0.0, pitch=0.16, W=900, H=1200, psz=2, zoom=1.0, yoff=-0.18)
    t = im.crop((165, 95, 735, 665)).resize((240, 240), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.2, percent=60))
    t.save(os.path.join(ROOT, 'assets', 'thumbs', fid + '.jpg'), quality=82, optimize=True)
    print('thumb', fid)
