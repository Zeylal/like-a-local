# Builds the illustrated Earth texture used by the home globe
# (public/globe/earth-stylized.jpg + earth-stylized-bump.jpg).
#
# Only needed if you want to change the globe's colours - tweak the hex
# colours below and re-run. Needs: pip install numpy pillow scipy
# Put these source files in a folder called tex/ next to where you run it:
#   earth-blue-marble.jpg, earth-topology.png, earth-water.png
#     (from https://unpkg.com/three-globe@2.31.0/example/img/)
#   ne_50m_land.geojson, ne_50m_lakes.geojson
#     (from https://github.com/nvkelso/natural-earth-vector/tree/master/geojson)
# Then: python make-globe-texture.py public/globe/earth-stylized.jpg
from PIL import Image, ImageFilter, ImageDraw
import json
import numpy as np
from scipy import ndimage
import sys
t = 'tex/'; out = sys.argv[1]
W, H = 8192, 4096
k = W / 4096  # blur sizes are tuned for 4096 wide
bm = np.asarray(Image.open(t+'earth-blue-marble.jpg').convert('RGB').resize((W,H), Image.LANCZOS)).astype(np.float32)/255
water = np.asarray(Image.open(t+'earth-water.png').convert('L').resize((W,H), Image.BILINEAR)).astype(np.float32)/255
elev = np.asarray(Image.open(t+'earth-topology.png').resize((W,H), Image.BICUBIC)).astype(np.float32)/255
# Crisp coastlines: rasterize Natural Earth 1:50m land (minus lakes) at full size
def raster(path, fill):
    im = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(im)
    for f in json.load(open(path))['features']:
        g = f['geometry']; polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
        for poly in polys:
            for ri, ring in enumerate(poly):
                pts = [((x + 180) / 360 * W, (90 - y) / 180 * H) for x, y in ring]
                if len(pts) > 2: dr.polygon(pts, fill=fill if ri == 0 else 0)
    return np.asarray(im) > 0
land = raster(t+'ne_50m_land.geojson', 255) & ~raster(t+'ne_50m_lakes.geojson', 255)
lat = np.linspace(90, -90, H)[:,None] * np.ones((1,W))

def hexc(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)], np.float32)
def lerp(a,b,t): t=np.clip(t,0,1)[...,None]; return a*(1-t)+b*t

# ---------- ocean: lighter turquoise shelves near coasts, deep blue far out
dist = ndimage.distance_transform_edt(~land)  # px to nearest land
OCEAN_SHALLOW, OCEAN_MID, OCEAN_DEEP = hexc('#7CCBE0'), hexc('#3F8FC4'), hexc('#24639B')
ocean = lerp(OCEAN_SHALLOW, OCEAN_MID, (dist/k-2)/22)
ocean = lerp(ocean, OCEAN_DEEP, (dist/k-24)/90)

# ---------- land biomes from Blue Marble colours, smoothed for an illustrated look
r,g,b = bm[...,0], bm[...,1], bm[...,2]
bright = (r+g+b)/3
sm = lambda a,s: ndimage.gaussian_filter(a, s*k)
desert = sm(np.clip((r - g*0.92)/0.06 + (bright-0.30)*4, 0, 1), 3)      # sandy/arid
lush = sm(np.clip((0.28 - bright)/0.12, 0, 1), 3)                          # dark = dense forest
ice = sm(np.clip((bright-0.62)/0.12, 0, 1) * np.clip((np.abs(lat)-50)/8, 0, 1), 2)
ice = np.maximum(ice, np.clip((np.abs(lat)-78)/4, 0, 1))

GRASS, FOREST, SAND, ICE = hexc('#A9D27D'), hexc('#5FA35F'), hexc('#EEDC9A'), hexc('#F6FAFA')
DRY = hexc('#CFD98A')
landc = lerp(GRASS, FOREST, lush)
landc = lerp(landc, DRY, np.clip(desert*2, 0, 1))
landc = lerp(landc, SAND, np.clip(desert*2-1, 0, 1))

# posterize the biome blend a little so it reads as flat illustrated bands
q = 6
landc = np.round(landc*q*4)/(q*4)

# high mountains: rocky tint then snow caps
ROCK, SNOW = hexc('#B9A98A'), hexc('#FFFFFF')
landc = lerp(landc, ROCK, (elev-0.45)/0.25 * 0.6)
landc = lerp(landc, SNOW, (elev-0.72)/0.1)
landc = lerp(landc, ICE, ice)

# ---------- hillshade so mountains look 3D (light from north-west)
es = sm(elev, 2.2)
gy, gx = np.gradient(es)
shade = np.clip(1 + (-gx + gy) * 22, 0.7, 1.22)
landc = landc * shade[...,None]

# soft coastline: blend land into a light beach rim
mask = ndimage.gaussian_filter(land.astype(np.float32), 0.9)
img = lerp(ocean, landc, mask)
# thin pale coast line, like the reference
coast = np.clip(1 - np.abs(mask-0.5)*4, 0, 1) * 0.35
img = lerp(img, hexc('#E9F6F2'), coast)

Image.fromarray((np.clip(img,0,1)*255).astype(np.uint8)).save(out, quality=86, optimize=True, progressive=True)
# bump map for real-time relief lighting (land only)
Image.fromarray((np.clip(es*land,0,1)*255).astype(np.uint8)).resize((2048,1024), Image.LANCZOS).save(out.replace('.jpg','-bump.jpg'), quality=85)
print('done')
