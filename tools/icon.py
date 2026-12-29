#!/usr/bin/env python3
"""Creates the app icons, images/icon.png and images/preview.png from images/icon.svg."""

import base64
import io
import os

from PIL import Image
from playwright.sync_api import sync_playwright

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
svg = open("images/icon.svg", encoding="utf-8").read()
month = base64.b64encode(open("images/month.png", "rb").read()).decode()
preview = (
    """<style>*{margin:0;box-sizing:border-box}body{width:1280px;height:640px;overflow:hidden;color:#fff;
font-family:Roboto,"DejaVu Sans",sans-serif;background:linear-gradient(135deg,#24344d,#0d1320)}
.l{position:absolute;left:72px;top:96px;width:470px}.l svg{width:150px;height:150px;display:block;margin-left:-6px}
h1{font-size:62px;margin:26px 0 16px;font-weight:700}p{font-size:30px;line-height:42px;color:#c3cfdd}
.b{margin-top:30px;font-size:24px;color:#ffae2b}img{position:absolute;left:590px;top:92px;width:776px;border-radius:18px;
border:10px solid #05070b;box-shadow:0 24px 70px rgba(0,0,0,.6)}</style><div class="l">"""
    + svg
    + """<h1>OBG-Tablet</h1>
<p>Smarthome-Zentrale und Familienkalender für alte Android-Tablets</p><p class="b">Ab Android 4.1 · ohne Server und Cloud</p></div>
<img src="data:image/png;base64,"""
    + month
    + '">'
)
with sync_playwright() as p:
    b = p.chromium.launch()
    g = b.new_page(viewport=dict(width=1024, height=1024))
    g.set_content("<style>*{margin:0}svg{width:1024px;height:1024px;display:block}</style>" + svg)
    large = Image.open(io.BytesIO(g.screenshot(omit_background=True)))
    g = b.new_page(viewport=dict(width=1280, height=640))
    g.set_content(preview)
    g.wait_for_timeout(300)
    g.screenshot(path="images/preview.png")
    b.close()
for name, px in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144)):
    large.resize((px, px), Image.LANCZOS).save("res/drawable-%s/icon.png" % name)
large.resize((512, 512), Image.LANCZOS).save("images/icon.png")
