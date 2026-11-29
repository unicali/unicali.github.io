"""Genera las imágenes Open Graph de la invitación al Ranking (CAMBIO-0061).

Estáticas por estado (faltan 1..5 y activo) para que WhatsApp las obtenga del
CDN al instante: sin arranque en frío ni base de datos. La carrera y el año van
en el título y la descripción (dinámicos); la imagen solo cuenta el progreso.
Contenido centrado en un cuadrado de 630 px: WhatsApp recorta a cuadrado en las
vistas previas pequeñas.
"""
import os
import subprocess
import sys

OUT = sys.argv[1]
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
QUORUM = 5

TROPHY = ('<svg viewBox="0 0 24 24" width="92" height="92" fill="#F2C14E">'
          '<path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0 0 '
          '11 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 0 0 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 '
          '8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"/></svg>')


def html(missing: int | None) -> str:
    if missing is None:
        big, small, filled = 'Ranking activo', 'Entra y mira tu puesto', QUORUM
    else:
        big = f'Faltan {missing}'
        small = 'compañero para activarlo' if missing == 1 else 'compañeros para activarlo'
        filled = QUORUM - missing
    slots = ''.join(
        f'<span style="flex:1;height:22px;border-radius:11px;'
        f'{"background:#F2C14E;border:3px solid #F2C14E" if i < filled else "border:3px solid rgba(255,255,255,.45)"}"></span>'
        for i in range(QUORUM))
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
html,body{{margin:0;width:1200px;height:630px;overflow:hidden}}
body{{background:radial-gradient(120% 140% at 50% 0%,#A30F0F 0%,#8B0000 45%,#5C0000 100%);
font-family:"Segoe UI",Arial,sans-serif;color:#fff;display:flex;align-items:center;justify-content:center}}
.box{{width:600px;display:flex;flex-direction:column;align-items:center;text-align:center}}
.big{{font-size:{110 if missing is not None else 92}px;font-weight:800;letter-spacing:-3px;line-height:1;margin-top:18px}}
.small{{font-size:38px;font-weight:600;opacity:.92;margin-top:12px}}
.meter{{display:flex;gap:16px;width:520px;margin-top:40px}}
.brand{{position:absolute;bottom:34px;left:0;right:0;text-align:center;font-size:28px;font-weight:700;opacity:.85;letter-spacing:.5px}}
</style></head><body><div class="box">{TROPHY}<div class="big">{big}</div><div class="small">{small}</div>
<div class="meter">{slots}</div></div><div class="brand">UniCali · Ranking académico</div></body></html>'''


os.makedirs(OUT, exist_ok=True)
variants = [(f'ranking-faltan-{m}', m) for m in range(1, QUORUM + 1)] + [('ranking-activo', None)]
for name, missing in variants:
    src = os.path.join(OUT, name + '.html')
    with open(src, 'w', encoding='utf-8') as f:
        f.write(html(missing))
    png = os.path.join(OUT, name + '.png')
    subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--hide-scrollbars',
                    '--force-device-scale-factor=1', '--window-size=1200,630',
                    f'--screenshot={png}', 'file:///' + src.replace('\\', '/')],
                   check=True, capture_output=True, timeout=60)
    os.remove(src)
    print(name, os.path.getsize(png))
