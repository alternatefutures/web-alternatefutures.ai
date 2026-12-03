"""Generates public/home/galaxy-network-map{,-mobile}.svg (issue #38). Usage: python3 scripts/generate-galaxy-network-map.py public/home"""
import sys
from html import escape

OUT = sys.argv[1]

CREAM = '#F9F5EE'
BLUE = '#000AFF'
DARK = '#0000AF'
EBLUE = '#3D5AFE'
LAV = '#A5B2FF'
PEACH = '#FFC7AA'

AF_MARK = ('M34.91 15.612H19.296v5.32h12.79v3.18h-12.79V32h-4.17V12.218H34.91zM18.07 9.137 11.748 15.4H6.361'
           'l-1.954 4.292H0L9.304 0h4.407zM7.9 12.023h7.248L11.51 4.09z')
STAR = ('M14.4727 0.337813C14.5286 -0.112604 15.2106 -0.112604 15.2664 0.337813L15.7342 4.1164C16.3383 8.99558 '
        '20.3524 12.8424 25.4437 13.4214L29.3866 13.8697C29.8566 13.9232 29.8566 14.5768 29.3866 14.6303L25.4437 '
        '15.0786C20.3524 15.6576 16.3383 19.5044 15.7342 24.3836L15.2664 28.1621C15.2106 28.6126 14.5286 28.6126 '
        '14.4727 28.1621L14.0049 24.3836C13.4008 19.5044 9.38669 15.6576 4.29538 15.0786L0.3525 14.6303C-0.1175 '
        '14.5768 -0.1175 13.9232 0.3525 13.8697L4.29538 13.4214C9.38669 12.8424 13.4008 8.99558 14.0049 4.1164'
        'L14.4727 0.337813Z')

TITLE = 'Clouds by Alternate Futures: one way in to many independent providers'
DESC = (
    'A network map drawn as a galaxy. Clouds by Alternate Futures sits at the centre. '
    'People and AI agents come in through the dashboard, the acc CLI, or AI coding assistants using the skills plugin. '
    'From the centre, Clouds connects to compute (Akash for containers, Phala for confidential VMs with TEE, Spheron for GPU machines), '
    'to AI model APIs (language: OpenAI, Anthropic, Groq, Together, DeepSeek, OpenRouter, xAI; media: Stability, ElevenLabs, fal.ai, World Labs), '
    'and to storage (IPFS, Filecoin via Lighthouse, Arweave via ArDrive Turbo, Storj). '
    'Below the centre are Inference Hubs: some owned by Alternate Futures, others owned by people and companies who connect them. '
    'Connected hubs send compute into Clouds to sell, and earnings flow back to their owners. '
    'In a corner, an air-gapped Inference Hub stands alone inside its own boundary, with no links to anything.'
)


class SVG:
    def __init__(self, p, w, h):
        self.p, self.w, self.h = p, w, h
        self.parts = []

    def add(self, s):
        self.parts.append(s)

    def text(self, x, y, s, cls, anchor='start'):
        a = '' if anchor == 'start' else f' text-anchor="{anchor}"'
        self.add(f'<text x="{x}" y="{y}" class="{cls}"{a}>{escape(s)}</text>')

    def node(self, x, y, big=False):
        r = 6 if big else 4.5
        self.add(f'<circle cx="{x}" cy="{y}" r="{r * 2.2:.1f}" class="halo"/>'
                 f'<circle cx="{x}" cy="{y}" r="{r}" class="dot"/>')

    def link(self, d, delay=0.0, cls='lnk', marker=None, pulse=True):
        m = f' marker-end="url(#{self.p}-{marker})"' if marker else ''
        self.add(f'<path d="{d}" class="{cls}"{m}/>')
        if pulse:
            self.add(f'<path d="{d}" class="pulse" pathLength="100" style="animation-delay:-{delay:.1f}s"/>')

    def star(self, x, y, size, delay):
        s = size / 29.74
        self.add(f'<g transform="translate({x - size / 2:.1f} {y - size / 2:.1f}) scale({s:.3f})">'
                 f'<path d="{STAR}" class="star" style="animation-delay:-{delay}s"/></g>')

    def hub(self, cx, cy, size=44):
        h = size / 2
        x, y = cx - h, cy - h
        g = [f'<rect x="{x}" y="{y}" width="{size}" height="{size}" rx="{size * 0.2:.0f}" class="hub"/>']
        for i in range(3):
            yy = y + size * (0.3 + 0.2 * i)
            g.append(f'<line x1="{x + size * 0.22:.1f}" y1="{yy:.1f}" x2="{x + size * 0.62:.1f}" y2="{yy:.1f}" class="slot"/>')
            g.append(f'<circle cx="{x + size * 0.76:.1f}" cy="{yy:.1f}" r="{size * 0.045:.1f}" class="led"/>')
        self.add('<g>' + ''.join(g) + '</g>')

    def core(self, cx, cy, r, mark_scale, clouds_size, by_size, top_k=0.62):
        p = self.p
        self.add(f'<circle cx="{cx}" cy="{cy}" r="{r * 1.9:.0f}" fill="url(#{p}-glow)" class="glow"/>')
        self.add(f'<circle cx="{cx}" cy="{cy}" r="{r * 1.33:.0f}" class="orbit"/>')
        self.add(f'<circle cx="{cx}" cy="{cy}" r="{r * 1.85:.0f}" class="orbit orbit-far"/>')
        self.add(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#{p}-core)" class="core"/>')
        mw, mh = 35 * mark_scale, 32 * mark_scale
        top = cy - r * top_k
        self.add(f'<path d="{AF_MARK}" fill="{CREAM}" transform="translate({cx - mw / 2:.1f} {top:.1f}) scale({mark_scale})"/>')
        self.text(cx, f'{top + mh + clouds_size * 1.05:.0f}', 'Clouds', 'clouds', 'middle')
        self.add(f'<text x="{cx}" y="{top + mh + clouds_size * 1.05 + by_size * 1.75:.0f}" class="by" '
                 f'text-anchor="middle">by Alternate Futures</text>')

    def render(self, font_sizes):
        p = self.p
        lbl, sub, eye, big, clouds, by = font_sizes
        style = f"""
.{p} text{{font-family:'Instrument Sans',ui-sans-serif,system-ui,sans-serif}}
.{p} .lbl{{fill:{CREAM};font-size:{lbl}px;font-weight:500}}
.{p} .sub{{fill:{LAV};font-size:{sub}px}}
.{p} .mono{{font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,monospace}}
.{p} .eye{{fill:{PEACH};font-size:{eye}px;font-weight:600;letter-spacing:.14em}}
.{p} .big{{fill:{CREAM};font-size:{big}px;font-weight:700;letter-spacing:-.01em}}
.{p} .clouds{{fill:{CREAM};font-size:{clouds}px;font-weight:700;letter-spacing:-.02em}}
.{p} .by{{fill:{LAV};font-size:{by}px;font-weight:500}}
.{p} .flowlbl{{fill:{PEACH};font-size:{sub}px;font-weight:500}}
.{p} .halo{{fill:{LAV};opacity:.22}}
.{p} .dot{{fill:{CREAM}}}
.{p} .junc{{fill:{LAV}}}
.{p} .logo{{color:{CREAM};fill:{CREAM}}}
.{p} .chain{{stroke:{LAV};stroke-width:1.25;opacity:.5;fill:none}}
.{p} .lnk{{stroke:{LAV};stroke-width:1.6;opacity:.65;fill:none}}
.{p} .flow-in{{stroke:{LAV};stroke-width:2;fill:none}}
.{p} .flow-out{{stroke:{PEACH};stroke-width:2;fill:none}}
.{p} .pulse{{stroke:{CREAM};stroke-width:2.4;stroke-linecap:round;fill:none;stroke-dasharray:7 93;stroke-dashoffset:100;opacity:0;animation:{p}-pulse 4.8s linear infinite}}
.{p} .star{{fill:{LAV};transform-box:fill-box;transform-origin:center;animation:{p}-twinkle 5.5s ease-in-out infinite}}
.{p} .glow{{animation:{p}-breathe 7s ease-in-out infinite}}
.{p} .orbit{{stroke:{LAV};stroke-width:1;opacity:.28;fill:none}}
.{p} .orbit-far{{opacity:.14}}
.{p} .core{{stroke:{CREAM};stroke-opacity:.55;stroke-width:1.5}}
.{p} .band{{fill:{PEACH};fill-opacity:.06;stroke:{PEACH};stroke-opacity:.55;stroke-width:1.5}}
.{p} .tab{{fill:{DARK};stroke:{PEACH};stroke-opacity:.8;stroke-width:1.5}}
.{p} .hub{{fill:{BLUE};stroke:{PEACH};stroke-width:1.75}}
.{p} .slot{{stroke:{PEACH};stroke-width:2;stroke-linecap:round;opacity:.85}}
.{p} .led{{fill:{CREAM}}}
.{p} .moat{{fill:none;stroke:{PEACH};stroke-width:1.5}}
.{p} .moat-in{{stroke-opacity:.7}}
.{p} .moat-out{{stroke-opacity:.3}}
@keyframes {p}-pulse{{0%{{stroke-dashoffset:100;opacity:0}}8%{{opacity:.95}}85%{{opacity:.95}}100%{{stroke-dashoffset:0;opacity:0}}}}
@keyframes {p}-twinkle{{0%,100%{{opacity:1;transform:scale(1)}}50%{{opacity:.45;transform:scale(.82)}}}}
@keyframes {p}-breathe{{0%,100%{{opacity:1}}50%{{opacity:.72}}}}
@media (prefers-reduced-motion:reduce){{.{p} .pulse{{display:none}}.{p} .star,.{p} .glow{{animation:none}}}}
"""
        defs = f"""<defs>
<radialGradient id="{p}-core" cx="50%" cy="42%" r="62%"><stop offset="0" stop-color="{EBLUE}"/><stop offset="1" stop-color="{BLUE}"/></radialGradient>
<radialGradient id="{p}-glow"><stop offset="0" stop-color="{EBLUE}" stop-opacity=".75"/><stop offset=".55" stop-color="{EBLUE}" stop-opacity=".18"/><stop offset="1" stop-color="{EBLUE}" stop-opacity="0"/></radialGradient>
<marker id="{p}-arrow-in" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{LAV}"/></marker>
<marker id="{p}-arrow-out" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{PEACH}"/></marker>
</defs>"""
        head = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" class="{p}" role="img" '
                f'aria-labelledby="{p}-title {p}-desc">'
                f'<title id="{p}-title">{escape(TITLE)}</title><desc id="{p}-desc">{escape(DESC)}</desc>'
                f'<style>{style}</style>{defs}'
                f'<rect width="{self.w}" height="{self.h}" rx="{28 if self.w > 600 else 22}" fill="{DARK}"/>')
        return head + '\n'.join(self.parts) + '</svg>\n'


import math, os, re

LOGO_DIR = os.environ.get('LOGO_DIR', '')
LOGOS = {}  # name -> (vbw, vbh, inner)
if LOGO_DIR and os.path.isdir(LOGO_DIR):
    for fn in os.listdir(LOGO_DIR):
        if fn.endswith('.svg'):
            t = open(os.path.join(LOGO_DIR, fn)).read()
            name = open(os.path.join(LOGO_DIR, fn[:-4] + '.name')).read().strip()
            vb = re.search(r'viewBox="([^"]+)"', t).group(1).split()
            inner = re.sub(r'^.*?<svg[^>]*>|</svg>\s*$', '', t, flags=re.S)
            LOGOS[name] = (float(vb[2]), float(vb[3]), inner)

DESC = DESC.replace('From the centre, Clouds connects to compute (',
    'From the centre, Clouds connects to compute: public clouds (AWS, Google Cloud, Microsoft Azure, Oracle Cloud) and specialist providers (')


def on_circle(cx, cy, r, y, side):
    dx = math.sqrt(max(r * r - (y - cy) ** 2, 0))
    return (round(cx + side * dx, 1), y)


def item(s, x, y, name, sub=None, side=1, lbl='lbl', sub_dy=22, gap=16):
    """Node (or logo mark) at (x, y-6-ish) plus label; side=1 label right, -1 label left."""
    ny = y - (6 if lbl == 'lbl' and s.w > 600 else 5)
    lg = LOGOS.get(name)
    if lg:
        vbw, vbh, inner = lg
        h = 20 if s.w > 600 else 18
        w = h * vbw / vbh
        s.add(f'<svg x="{x - w / 2:.1f}" y="{ny - h / 2:.1f}" width="{w:.1f}" height="{h}" viewBox="0 0 {vbw:g} {vbh:g}" '
              f'class="logo" aria-hidden="true">{inner}</svg>')
        off = w / 2 + 8
    else:
        s.node(x, ny)
        off = gap
    anchor = 'start' if side == 1 else 'end'
    tx = x + side * off
    if name == 'acc CLI':
        a = '' if side == 1 else ' text-anchor="end"'
        s.add(f'<text x="{tx:.1f}" y="{y}" class="{lbl}"{a}><tspan class="mono">acc</tspan> CLI</text>')
    else:
        s.text(f'{tx:.1f}', y, name, lbl, anchor)
    if sub:
        s.text(f'{tx:.1f}', y + sub_dy, sub, 'sub', anchor)
    return ny


def fan(s, jx, jy, pts, bend=0.55):
    """Branch curves from a junction (the end of a link from Clouds) to each item node."""
    for (x, y) in pts:
        cx1 = jx + (x - jx) * bend
        s.add(f'<path d="M{jx} {jy} C {cx1:.1f} {jy} {cx1:.1f} {y} {x} {y}" class="chain"/>')


def junction(s, x, y):
    s.add(f'<circle cx="{x}" cy="{y}" r="3.5" class="junc"/>')


def desktop():
    s = SVG('afg-d', 1200, 860)
    CX, CY, R = 600, 340, 96

    s.star(470, 200, 22, 0)
    s.star(1150, 300, 18, 3.1)
    s.star(112, 560, 18, 4.2)
    s.star(986, 40, 13, 1.8)

    # ---- links from Clouds ----
    doors = [('Dashboard', 188, None), ('acc CLI', 236, None), ('AI coding assistants', 284, 'with the skills plugin')]
    for i, ((_, y, _), yc) in enumerate(zip(doors, [306, 328, 350])):
        x2, y2 = on_circle(CX, CY, R, yc, -1)
        s.link(f'M404 {y - 6} C 455 {y - 6} {x2 - 50} {y2} {x2} {y2}', delay=i * 1.6)
    # public clouds (top centre): trunk up from the core
    s.link(f'M600 {CY - R} V 196', delay=0.6)
    # specialist providers
    x1, y1 = on_circle(CX, CY, R, 300, 1)
    s.link(f'M{x1} {y1} C 730 {y1} 740 182 780 182', delay=2.0)
    # AI language + media
    x1, y1 = on_circle(CX, CY, R, 362, 1)
    s.link(f'M{x1} {y1} C 730 {y1} 750 500 784 500', delay=2.8)
    x1, y1 = on_circle(CX, CY, R, 330, 1)
    s.link(f'M{x1} {y1} C 760 {y1} 760 362 820 362 H 940 C 958 362 966 380 966 404 V 452', delay=3.4)
    # storage
    x1, y1 = on_circle(CX, CY, R, 392, -1)
    s.link(f'M{x1} {y1} C 480 {y1 + 10} 460 504 432 504', delay=4.0)

    # ---- Inference Hubs flows ----
    af_hub = (470, 728)
    partner = [(640, 728), (698, 728), (756, 728)]
    s.link('M470 698 C 472 580 520 470 552 424', delay=1.2, cls='flow-in', marker='arrow-in')
    s.link('M646 698 C 640 600 628 480 620 436', delay=0.4, cls='flow-in', marker='arrow-in')
    s.link('M650 422 C 680 500 756 600 756 698', delay=2.8, cls='flow-out', marker='arrow-out')

    s.core(CX, CY, R, 1.7, 36, 15)

    # ---- who comes in ----
    s.text(388, 90, 'WHO COMES IN', 'eye', 'end')
    s.text(388, 123, 'People and AI agents', 'big', 'end')
    s.text(388, 149, 'come in through', 'sub', 'end')
    for name, y, sub in doors:
        item(s, 404, y, name, sub, side=-1)

    # ---- compute: public clouds (top centre). ----
    s.text(600, 52, 'COMPUTE · PUBLIC CLOUDS', 'eye', 'middle')
    s.add('<path d="M600 196 V 86" class="chain"/>')
    rows = [('AWS', 'Google Cloud', 92), ('Microsoft Azure', 'Oracle Cloud', 128)]
    for left, right, y in rows:
        s.add(f'<path d="M576 {y - 6} H 624" class="chain"/>')
        item(s, 576, y, left, side=-1)
        item(s, 624, y, right, side=1)
        junction(s, 600, y - 6)
    junction(s, 600, 196)

    # ---- compute: specialist providers ----
    s.text(804, 90, 'COMPUTE · SPECIALIST PROVIDERS', 'eye')
    spec = [('Akash', 'containers', 134), ('Phala', 'confidential VMs (TEE)', 194), ('Spheron', 'GPU machines', 254)]
    fan(s, 780, 182, [(812, y - 6) for _, _, y in spec])
    junction(s, 780, 182)
    for n, sub, y in spec:
        item(s, 812, y, n, sub)

    # ---- AI model APIs ----
    s.text(804, 340, 'AI MODEL APIS', 'eye')
    s.text(828, 394, 'Language', 'sub')
    s.text(1008, 394, 'Media', 'sub')
    lang = ['OpenAI', 'Anthropic', 'Groq', 'Together', 'DeepSeek', 'OpenRouter', 'xAI']
    media = ['Stability', 'ElevenLabs', 'fal.ai', 'World Labs']
    base = 426
    fan(s, 784, 500, [(812, base - 6 + 28 * i) for i in range(7)])
    junction(s, 784, 500)
    fan(s, 966, 452, [(992, base - 6 + 28 * i) for i in range(4)])
    junction(s, 966, 452)
    for i, n in enumerate(lang):
        item(s, 812, base + 28 * i, n)
    for i, n in enumerate(media):
        item(s, 992, base + 28 * i, n)

    # ---- storage ----
    s.text(388, 392, 'STORAGE', 'eye', 'end')
    st = [('IPFS', None, 432), ('Filecoin', 'via Lighthouse', 474), ('Arweave', 'via ArDrive Turbo', 536), ('Storj', None, 598)]
    fan(s, 432, 504, [(404, y - 6) for _, _, y in st])
    junction(s, 432, 504)
    for n, sub, y in st:
        item(s, 404, y, n, sub, side=-1)

    # ---- Inference Hubs ----
    s.add('<rect x="180" y="644" width="800" height="186" rx="22" class="band"/>')
    s.add('<rect x="204" y="629" width="170" height="30" rx="15" class="tab"/>')
    s.text(289, 649, 'INFERENCE HUBS', 'eye', 'middle')
    s.hub(*af_hub)
    s.text(470, 782, 'Owned by', 'lbl', 'middle')
    s.text(470, 804, 'Alternate Futures', 'lbl', 'middle')
    for c in partner:
        s.hub(*c)
    s.text(698, 782, 'Owned by people and companies', 'lbl', 'middle')
    s.text(698, 804, 'who connect them', 'lbl', 'middle')
    s.text(618, 566, 'compute to sell', 'flowlbl', 'end')
    s.text(752, 626, 'earnings back to owners', 'flowlbl')

    # ---- air-gapped hub: nothing connects to it ----
    gx, gy = 1092, 716
    s.add(f'<circle cx="{gx}" cy="{gy}" r="52" class="moat moat-in"/><circle cx="{gx}" cy="{gy}" r="64" class="moat moat-out"/>')
    s.hub(gx, gy)
    s.text(gx, 810, 'Air-gapped', 'lbl', 'middle')
    s.text(gx, 832, 'Inference Hub', 'lbl', 'middle')
    return s.render((17, 15, 15, 22, 36, 15))


def mobile():
    s = SVG('afg-m', 360, 1640)
    CX, CY, R = 180, 316, 76

    s.star(318, 44, 18, 0)
    s.star(300, 236, 12, 2.2)
    s.star(318, 1300, 16, 3.4)

    doors = [('Dashboard', 140, None), ('acc CLI', 170, None), ('AI coding assistants', 200, 'with the skills plugin')]
    for i, (_, y, _) in enumerate(doors):
        s.add(f'<path d="M330 {y - 5} C 340 {y - 5} 346 {y + 2} 346 {y + 12}" class="lnk"/>')
    s.link('M346 135 V 236 C 346 268 300 284 254 284', delay=0.6)
    junction(s, 346, 236)

    # one trunk from Clouds down the left edge; groups branch off it
    TRUNK_END = 1360
    s.link(f'M{CX - R} {CY} C 40 {CY} 20 {CY + 30} 20 {CY + 120} V {TRUNK_END}', delay=0.8)

    s.link('M120 520 V 366', delay=1.2, cls='flow-in', marker='arrow-in')
    s.link('M238 520 C 236 460 230 410 224 381', delay=0.4, cls='flow-in', marker='arrow-in')
    s.link('M250 352 C 296 390 318 450 318 520', delay=2.8, cls='flow-out', marker='arrow-out')

    s.core(CX, CY, R, 1.12, 28, 13, top_k=0.7)

    s.text(24, 44, 'WHO COMES IN', 'eye')
    s.text(24, 72, 'People and AI agents', 'big')
    s.text(24, 96, 'come in through', 'sub')
    for name, y, sub in doors:
        item(s, 330, y, name, sub, side=-1, sub_dy=19, gap=14)

    # hubs (heading tab sits on the band's bottom edge so the flows into Clouds stay clear)
    s.add('<rect x="40" y="440" width="308" height="232" rx="18" class="band"/>')
    s.add('<rect x="110" y="658" width="168" height="28" rx="14" class="tab"/>')
    s.text(194, 677, 'INFERENCE HUBS', 'eye', 'middle')
    s.hub(120, 540, 40)
    for i, t_ in enumerate(['Owned by', 'Alternate', 'Futures']):
        s.text(120, 588 + 19 * i, t_, 'lbl', 'middle')
    for hx in (226, 272, 318):
        s.hub(hx, 540, 40)
    for i, t_ in enumerate(['Owned by', 'people and', 'companies who', 'connect them']):
        s.text(272, 588 + 19 * i, t_, 'lbl', 'middle')
    s.text(226, 466, 'compute', 'flowlbl', 'end')
    s.text(226, 484, 'to sell', 'flowlbl', 'end')
    s.text(246, 494, 'earnings', 'flowlbl')
    s.text(246, 510, 'back', 'flowlbl')

    def group(y0, title):
        junction(s, 20, y0 - 5)
        s.text(36, y0, title, 'eye')

    # compute: public clouds
    y0 = 736
    group(y0, 'COMPUTE · PUBLIC CLOUDS')
    pub = ['AWS', 'Google Cloud', 'Microsoft Azure', 'Oracle Cloud']
    pts = [(48, y0 + 29 + 28 * i) for i in range(4)]
    fan(s, 20, y0 - 5, pts)
    for i, n in enumerate(pub):
        item(s, 48, y0 + 34 + 28 * i, n, gap=14)
    # compute: specialist
    y0 = 890
    group(y0, 'COMPUTE · SPECIALIST')
    spec = [('Akash', 'containers'), ('Phala', 'confidential VMs (TEE)'), ('Spheron', 'GPU machines')]
    fan(s, 20, y0 - 5, [(48, y0 + 29 + 50 * i) for i in range(3)])
    for i, (n, sub) in enumerate(spec):
        item(s, 48, y0 + 34 + 50 * i, n, sub, sub_dy=19, gap=14)
    # AI
    y0 = 1090
    group(y0, 'AI MODEL APIS')
    s.text(62, y0 + 28, 'Language', 'sub')
    s.text(214, y0 + 28, 'Media', 'sub')
    b = y0 + 56
    fan(s, 20, y0 - 5, [(48, b - 5 + 26 * i) for i in range(7)])
    s.add(f'<path d="M20 {y0 - 5} C 50 {y0 - 5} 60 {y0 + 12} 90 {y0 + 12} H 172 C 182 {y0 + 12} 186 {y0 + 20} 186 {y0 + 30} V {b + 34}" class="chain"/>')
    fan(s, 186, b + 34, [(200, b - 5 + 26 * i) for i in range(4)], bend=0.9)
    junction(s, 186, b + 34)
    for i, n in enumerate(['OpenAI', 'Anthropic', 'Groq', 'Together', 'DeepSeek', 'OpenRouter', 'xAI']):
        item(s, 48, b + 26 * i, n, gap=14)
    for i, n in enumerate(['Stability', 'ElevenLabs', 'fal.ai', 'World Labs']):
        item(s, 200, b + 26 * i, n, gap=14)
    # storage
    y0 = 1360
    group(y0, 'STORAGE')
    st = [('IPFS', None, 0), ('Filecoin', 'via Lighthouse', 34), ('Arweave', 'via ArDrive Turbo', 86), ('Storj', None, 140)]
    fan(s, 20, y0 - 5, [(48, y0 + 29 + d) for _, _, d in st])
    for n, sub, d in st:
        item(s, 48, y0 + 34 + d, n, sub, sub_dy=19, gap=14)

    gx, gy = 276, 1500
    s.add(f'<circle cx="{gx}" cy="{gy}" r="44" class="moat moat-in"/><circle cx="{gx}" cy="{gy}" r="54" class="moat moat-out"/>')
    s.hub(gx, gy, 40)
    s.text(gx, 1584, 'Air-gapped', 'lbl', 'middle')
    s.text(gx, 1603, 'Inference Hub', 'lbl', 'middle')
    return s.render((15, 13, 13, 20, 28, 13))


with open(f'{OUT}/galaxy-network-map.svg', 'w') as f:
    f.write(desktop())
with open(f'{OUT}/galaxy-network-map-mobile.svg', 'w') as f:
    f.write(mobile())
print('ok', sorted(LOGOS))
