"""Makes the desktop icons (.ico for Windows, .icns for macOS) and the start-up splash from icon.png,
the Mo'ashir Trade icon (1024 x 1024, transparent corners). mobile/make_icons.py makes the Android icons from the same file."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

img = Image.open(Path(__file__).with_name("icon.png")).convert("RGBA")
out = Path(sys.argv[1] if len(sys.argv) > 1 else "beedo.ico")
img.save(out, sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
img.resize((256, 256), Image.LANCZOS).save(out.with_suffix(".png"))
img.save(out.with_suffix(".icns"))  # macOS app icon

# Splash screen shown by the launcher while the app starts (PyInstaller --splash)
from PIL import ImageFont
sp = Image.new("RGB", (520, 300), (11, 12, 14))  # 3.0 Graphite & silver
sd = ImageDraw.Draw(sp)
sd.rounded_rectangle([0, 0, 519, 299], radius=18, outline=(43, 47, 53), width=2)
sp.paste(img.resize((96, 96), Image.LANCZOS), (40, 70), img.resize((96, 96), Image.LANCZOS))
def font(size, bold=False):
    for name in (("segoeuib.ttf", "DejaVuSans-Bold.ttf") if bold else ("segoeui.ttf", "DejaVuSans.ttf")):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()
sd.text((156, 78), "Mo'ashir Trade", font=font(40, True), fill=(241, 243, 245))
sd.text((158, 132), "EGX technical and fundamental analysis", font=font(17), fill=(156, 163, 173))
sd.rounded_rectangle([40, 214, 480, 220], radius=3, fill=(28, 31, 35))
sd.rounded_rectangle([40, 214, 220, 220], radius=3, fill=(139, 92, 246))  # violet
sp.save(out.with_name("splash.png"))
print(out)
