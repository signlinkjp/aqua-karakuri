from PIL import Image, ImageDraw, ImageFont
import os

base = '/workspace/work/aqua-karakuri/'
icon = Image.open(base + 'dist/icon-1024.png').convert('RGBA')

W = H = 2732
img = Image.new('RGB', (W, H), '#04314f')
d = ImageDraw.Draw(img)
for y in range(H):
    t = y / H
    r = int(4 + (10 - 4) * t)
    g = int(52 + (86 - 52) * t)
    b = int(84 + (128 - 84) * t)
    d.line([(0, y), (W, y)], fill=(r, g, b))
# 光の輪
glow = Image.new('L', (W, H), 0)
gd = ImageDraw.Draw(glow)
for i in range(60, 0, -1):
    rad = int(560 * i / 60)
    a = int(2 + 36 * (i / 60) ** 3)
    gd.ellipse([W / 2 - rad, H * 0.43 - rad, W / 2 + rad, H * 0.43 + rad], fill=a)
img = Image.composite(Image.new('RGB', (W, H), '#57cdec'), img, glow)

# 角丸マスクでアイコンを貼る
size = 720
ic = icon.resize((size, size), Image.LANCZOS)
mask = Image.new('L', (size, size), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, size, size], radius=int(size * 0.225), fill=255)
img.paste(ic, (int(W / 2 - size / 2), int(H * 0.43 - size / 2)), mask)

d = ImageDraw.Draw(img)
bold = '/workspace/.fonts/NotoSansJP-Black.otf'
reg = '/workspace/.fonts/NotoSansJP-Regular.otf'
f1 = ImageFont.truetype(bold, 128)
text = 'AQUA KARAKURI'
tw = d.textlength(text, font=f1)
d.text((W / 2 - tw / 2, H * 0.43 + size / 2 + 80), text, font=f1, fill=(234, 252, 255))
f2 = ImageFont.truetype(reg, 62)
sub = '水で遊ぶ。水を学ぶ。水を操る。'
sw = d.textlength(sub, font=f2)
d.text((W / 2 - sw / 2, H * 0.43 + size / 2 + 250), sub, font=f2, fill=(158, 220, 236))

out_dir = base + 'ios/App/App/Assets.xcassets/Splash.imageset/'
for name in ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']:
    img.save(out_dir + name, 'PNG')
img.resize((1024, 1024), Image.LANCZOS).save('/workspace/downloads/aqua-karakuri/splash-preview2.png')
print('ok')
