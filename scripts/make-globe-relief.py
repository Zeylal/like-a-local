# Elevation map for the globe's real 3D relief (displacementMap).
# Oceans stay at 0, plains stay low, big ranges rise (gamma > 1).
from PIL import Image
import numpy as np
from scipy import ndimage
import sys
W, H = 4096, 2048
elev = np.asarray(Image.open('tex/earth-topology.png').resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
land = np.asarray(Image.open('tex/earth-water.png').convert('L').resize((W, H), Image.BILINEAR)) < 128
e = ndimage.gaussian_filter(elev * land, 2.5)
e = np.clip(e / 0.95, 0, 1) ** 1.5
Image.fromarray((e * 255).astype(np.uint8)).save(sys.argv[1], quality=90)
print('max', e.max())
