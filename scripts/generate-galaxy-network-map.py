"""Generates public/home/galaxy-network-map{,-mobile}.svg (issue #38).
Usage: python3 scripts/generate-galaxy-network-map.py public/home

Centre = the Clouds module (four entry ports, an internal bus, exits) inside a
governance ring. Three traced requests play one at a time; with
prefers-reduced-motion all three are drawn at once and numbered.
"""
import sys
from html import escape

OUT = sys.argv[1]
CREAM, BLUE, DARK, EBLUE, LAV, PEACH, TERRA = '#F9F5EE', '#000AFF', '#0000AF', '#3D5AFE', '#A5B2FF', '#FFC7AA', '#BE4200'
AF_MARK = ('M34.91 15.612H19.296v5.32h12.79v3.18h-12.79V32h-4.17V12.218H34.91zM18.07 9.137 11.748 15.4H6.361'
           'l-1.954 4.292H0L9.304 0h4.407zM7.9 12.023h7.248L11.51 4.09z')
STAR = ('M14.4727 0.337813C14.5286 -0.112604 15.2106 -0.112604 15.2664 0.337813L15.7342 4.1164C16.3383 8.99558 '
        '20.3524 12.8424 25.4437 13.4214L29.3866 13.8697C29.8566 13.9232 29.8566 14.5768 29.3866 14.6303L25.4437 '
        '15.0786C20.3524 15.6576 16.3383 19.5044 15.7342 24.3836L15.2664 28.1621C15.2106 28.6126 14.5286 28.6126 '
        '14.4727 28.1621L14.0049 24.3836C13.4008 19.5044 9.38669 15.6576 4.29538 15.0786L0.3525 14.6303C-0.1175 '
        '14.5768 -0.1175 13.9232 0.3525 13.8697L4.29538 13.4214C9.38669 12.8424 13.4008 8.99558 14.0049 4.1164'
        'L14.4727 0.337813Z')

# Each caption is backed by code; see the PR body for evidence.
STORIES = [
    ('Run this inside a TEE', 'acc CLI → Phala, confidential VM'),
    ('Call Claude through one API key', 'API → Anthropic'),
    ('Akash provider down: move my app', 'API → Akash → another Akash provider'),
]

TITLE = 'Clouds by Alternate Futures: one way in, many independent providers behind it'
DESC = (
    'A network map. At the centre is Clouds by Alternate Futures, drawn as a module with four entry ports: '
    'Dashboard, acc CLI, API and AI coding plugin. A governance ring around it is labelled billing, policy, secrets and monitoring, '
    'and every route passes through it. People and AI agents come in through the ports. '
    'From Clouds, routes branch to compute: public clouds (AWS, Google Cloud, Microsoft Azure, Oracle Cloud) and specialist providers '
    '(Phala for confidential VMs with TEE, Spheron for GPU machines, Akash for containers); to AI model APIs '
    '(language: OpenAI, Anthropic, Groq, Together, DeepSeek, OpenRouter, xAI; media: Stability, ElevenLabs, fal.ai); '
    'and to storage (IPFS, Filecoin via Lighthouse, Arweave via ArDrive Turbo, Storj). '
    'Below are Inference Hubs: one owned by Alternate Futures and others owned by people and companies who connect them; '
    'connected hubs send compute into Clouds to sell and earnings flow back to their owners. '
    'In a corner, an air-gapped Inference Hub stands alone inside its own boundary with no links. '
    'Three traced requests: 1, "Run this inside a TEE", from the acc CLI through Clouds to Phala. '
    '2, "Call Claude through one API key", from the API through Clouds to Anthropic. '
    '3, "Akash provider down: move my app", from the API to Akash, where one provider goes down and the app moves to another Akash provider.'
)

CYCLE = 24  # seconds; three stories of 8s each


class SVG:
    def __init__(self, p, w, h, fs):
        self.p, self.w, self.h = p, w, h
        self.lbl, self.sub, self.eye, self.big = fs
        self.parts = []

    def add(self, s):
        self.parts.append(s)

    def text(self, x, y, s, cls, anchor='start', extra=''):
        a = '' if anchor == 'start' else f' text-anchor="{anchor}"'
        self.add(f'<text x="{x}" y="{y}" class="{cls}"{a}{extra}>{escape(s)}</text>')

    def node(self, x, y, big=False):
        r = 6 if big else 4.5
        self.add(f'<circle cx="{x}" cy="{y}" r="{r * 2.2:.1f}" class="halo"/><circle cx="{x}" cy="{y}" r="{r}" class="dot"/>')

    def junction(self, x, y):
        self.add(f'<circle cx="{x}" cy="{y}" r="3.5" class="junc"/>')

    def line(self, d, cls='lnk', marker=None):
        m = f' marker-end="url(#{self.p}-{marker})"' if marker else ''
        self.add(f'<path d="{d}" class="{cls}"{m}/>')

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

    def fan(self, jx, jy, pts, bend=0.55):
        for (x, y) in pts:
            c = jx + (x - jx) * bend
            self.add(f'<path d="M{jx} {jy} C {c:.1f} {jy} {c:.1f} {y} {x} {y}" class="chain"/>')

    def item(self, x, y, name, sub=None, side=1, sub_dy=None, gap=16):
        ny = y - (6 if self.w > 600 else 5)
        self.node(x, ny)
        anchor = 'start' if side == 1 else 'end'
        tx = x + side * gap
        self.text(tx, y, name, 'lbl', anchor)
        if sub:
            self.text(tx, y + (sub_dy or round(self.lbl * 1.3)), sub, 'sub', anchor)
        return ny

    def pill(self, cx, cy, label, cls='ring-pill', h=24, pad=12, cw=None):
        w = (cw or len(label) * self.sub * 0.56) + pad * 2
        self.add(f'<rect x="{cx - w / 2:.1f}" y="{cy - h / 2}" width="{w:.1f}" height="{h}" rx="{h / 2}" class="{cls}"/>')
        self.text(cx, f'{cy + self.sub * 0.36:.1f}', label, cls + '-t', 'middle')

    def badge(self, x, y, n, cls='badge'):
        r = 11 if self.w > 600 else 10
        self.add(f'<g class="{cls}"><circle cx="{x}" cy="{y}" r="{r}" class="badge-c"/>'
                 f'<text x="{x}" y="{y + 4.5}" class="badge-t" text-anchor="middle">{n}</text></g>')

    def render(self):
        p = self.p
        story_css = []
        for i in range(len(STORIES)):
            story_css.append(f'.{p} .s{i}{{--d:{i * CYCLE / len(STORIES):g}s}}')
        style = f"""
.{p} text{{font-family:'Instrument Sans',ui-sans-serif,system-ui,sans-serif}}
.{p} .lbl{{fill:{CREAM};font-size:{self.lbl}px;font-weight:500}}
.{p} .sub{{fill:{LAV};font-size:{self.sub}px}}
.{p} .mono{{font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,monospace}}
.{p} .eye{{fill:{PEACH};font-size:{self.eye}px;font-weight:600;letter-spacing:.14em}}
.{p} .big{{fill:{CREAM};font-size:{self.big}px;font-weight:700;letter-spacing:-.01em}}
.{p} .name{{fill:{CREAM};font-weight:700;letter-spacing:-.02em}}
.{p} .flowlbl{{fill:{PEACH};font-size:{self.sub}px;font-weight:500}}
.{p} .halo{{fill:{LAV};opacity:.22}}
.{p} .dot{{fill:{CREAM}}}
.{p} .junc{{fill:{LAV}}}
.{p} .chain{{stroke:{LAV};stroke-width:1.25;opacity:.45;fill:none}}
.{p} .lnk{{stroke:{LAV};stroke-width:1.5;opacity:.5;fill:none}}
.{p} .flow-in{{stroke:{LAV};stroke-width:2;fill:none;opacity:.85}}
.{p} .flow-out{{stroke:{PEACH};stroke-width:2;fill:none}}
.{p} .core{{fill:{BLUE};stroke:{CREAM};stroke-opacity:.7;stroke-width:1.5}}
.{p} .core-rule{{stroke:{CREAM};stroke-opacity:.2;stroke-width:1}}
.{p} .bus{{stroke:{CREAM};stroke-opacity:.35;stroke-width:1.5;fill:none}}
.{p} .socket{{fill:{DARK};stroke:{CREAM};stroke-width:1.5}}
.{p} .ring{{fill:none;stroke:{LAV};stroke-opacity:.6;stroke-width:6}}
.{p} .ring-in{{fill:none;stroke:{DARK};stroke-width:2}}
.{p} .ring-pill{{fill:{DARK};stroke:{LAV};stroke-width:1.5}}
.{p} .ring-pill-t{{fill:{CREAM};font-size:{self.sub}px;font-weight:600}}
.{p} .band{{fill:{PEACH};fill-opacity:.06;stroke:{PEACH};stroke-opacity:.55;stroke-width:1.5}}
.{p} .tab{{fill:{DARK};stroke:{PEACH};stroke-opacity:.8;stroke-width:1.5}}
.{p} .hub{{fill:{BLUE};stroke:{PEACH};stroke-width:1.75}}
.{p} .slot{{stroke:{PEACH};stroke-width:2;stroke-linecap:round;opacity:.85}}
.{p} .led{{fill:{CREAM}}}
.{p} .moat{{fill:none;stroke:{PEACH};stroke-width:1.5}}
.{p} .moat-in{{stroke-opacity:.7}}
.{p} .moat-out{{stroke-opacity:.3}}
.{p} .capbox{{fill:{BLUE};fill-opacity:.35;stroke:{CREAM};stroke-opacity:.25}}
.{p} .quote{{fill:{CREAM};font-size:{self.big}px;font-weight:700}}
.{p} .quote-s{{fill:{CREAM};font-size:{self.lbl}px;font-weight:600}}
.{p} .trace{{stroke:{CREAM};stroke-width:3;stroke-linecap:round;stroke-linejoin:round;fill:none;stroke-dasharray:100 100;stroke-dashoffset:100;animation:{p}-draw {CYCLE}s linear infinite both;animation-delay:var(--d)}}
.{p} .trace-b{{animation-name:{p}-drawb}}
.{p} .fail{{stroke:{TERRA};stroke-width:3.5;stroke-linecap:round;fill:none;stroke-dasharray:3 3}}
.{p} .down{{opacity:0;animation:{p}-down {CYCLE}s linear infinite both;animation-delay:var(--d)}}
.{p} .down-c{{fill:{TERRA};stroke:{CREAM};stroke-width:1.5}}
.{p} .down-x{{stroke:{CREAM};stroke-width:2;stroke-linecap:round}}
.{p} .down-pill{{fill:{TERRA}}}
.{p} .down-pill-t{{fill:{CREAM};font-size:{self.sub}px;font-weight:600}}
.{p} .target{{fill:none;stroke:{CREAM};stroke-width:2}}
.{p} .port-hi{{fill:{CREAM};fill-opacity:.14;stroke:{CREAM};stroke-width:1.5}}
.{p} .badge-c{{fill:{DARK};stroke:{PEACH};stroke-width:1.5}}
.{p} .badge-t{{fill:{PEACH};font-size:{self.sub}px;font-weight:700}}
.{p} .story{{opacity:0;animation:{p}-story {CYCLE}s linear infinite both;animation-delay:var(--d)}}
.{p} .static-only{{display:none}}
.{p} .star{{fill:{LAV};transform-box:fill-box;transform-origin:center;animation:{p}-twinkle 6s ease-in-out infinite}}
{''.join(story_css)}
@keyframes {p}-story{{0%{{opacity:0}}2%{{opacity:1}}31%{{opacity:1}}33.3%{{opacity:0}}100%{{opacity:0}}}}
@keyframes {p}-draw{{0%,2%{{stroke-dashoffset:100}}11%,100%{{stroke-dashoffset:0}}}}
@keyframes {p}-drawb{{0%,14%{{stroke-dashoffset:100}}21%,100%{{stroke-dashoffset:0}}}}
@keyframes {p}-down{{0%,11%{{opacity:0}}12.5%,31%{{opacity:1}}33.3%,100%{{opacity:0}}}}
@keyframes {p}-twinkle{{0%,100%{{opacity:1;transform:scale(1)}}50%{{opacity:.5;transform:scale(.85)}}}}
@media (prefers-reduced-motion:reduce){{
.{p} .story,.{p} .down{{opacity:1;animation:none}}
.{p} .trace{{stroke-dashoffset:0;animation:none}}
.{p} .star{{animation:none}}
.{p} .anim-only,.{p} .port-hi,.{p} .target{{display:none}}
.{p} .static-only{{display:inline}}
}}
"""
        defs = (f'<defs><marker id="{p}-arrow-in" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
                f'<path d="M0 0L10 5L0 10z" fill="{LAV}"/></marker>'
                f'<marker id="{p}-arrow-out" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
                f'<path d="M0 0L10 5L0 10z" fill="{PEACH}"/></marker>'
                f'<radialGradient id="{p}-glow"><stop offset="0" stop-color="{EBLUE}" stop-opacity=".55"/>'
                f'<stop offset="1" stop-color="{EBLUE}" stop-opacity="0"/></radialGradient></defs>')
        head = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" class="{p}" role="img" '
                f'aria-labelledby="{p}-title {p}-desc"><title id="{p}-title">{escape(TITLE)}</title>'
                f'<desc id="{p}-desc">{escape(DESC)}</desc><style>{style}</style>{defs}'
                f'<rect width="{self.w}" height="{self.h}" rx="{28 if self.w > 600 else 22}" fill="{DARK}"/>')
        return head + '\n'.join(self.parts) + '</svg>\n'


def story_group(s, i, inner):
    s.add(f'<g class="story s{i}">' + ''.join(inner) + '</g>')


def captions(s, x, y, w, h, qsize=None):
    """Caption box: animated mode shows the active story; static mode lists all three."""
    s.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="16" class="capbox"/>')
    big = s.w > 600
    s.text(x + 20, y + 32, 'TRACED REQUESTS', 'eye')
    # animated: one at a time
    for i, (q, route) in enumerate(STORIES):
        qs = f' style="font-size:{qsize}px"' if qsize else ''
        g = [f'<text x="{x + 20}" y="{y + (74 if big else 64)}" class="quote"{qs}>“{escape(q)}”</text>',
             f'<text x="{x + 20}" y="{y + (102 if big else 88)}" class="sub">{i + 1} of 3 · {escape(route)}</text>']
        s.add(f'<g class="anim-only"><g class="story s{i}">' + ''.join(g) + '</g></g>')
    # static list
    rows = []
    step = 42 if big else 40
    for i, (q, route) in enumerate(STORIES):
        yy = y + (66 if big else 60) + step * i
        rows.append(f'<g><circle cx="{x + 31}" cy="{yy - 5}" r="{11 if big else 10}" class="badge-c"/>'
                    f'<text x="{x + 31}" y="{yy - 0.5}" class="badge-t" text-anchor="middle">{i + 1}</text>'
                    f'<text x="{x + 52}" y="{yy}" class="quote-s">“{escape(q)}”</text>'
                    f'<text x="{x + 52}" y="{yy + (18 if big else 16)}" class="sub">{escape(route)}</text></g>')
    s.add('<g class="static-only">' + ''.join(rows) + '</g>')


def desktop():
    s = SVG('afg-d', 1280, 980, (17, 15, 15, 22))
    s.star(470, 150, 20, 0)
    s.star(1240, 360, 18, 3.1)
    s.star(100, 760, 18, 4.2)
    s.star(1060, 60, 13, 1.8)

    # --- geometry ---
    CL, CR, CT, CB = 470, 810, 240, 460          # core module
    RL, RR, RT, RB = 436, 844, 206, 494          # governance ring
    BUS = 700
    E = (380, 385)
    ports = [('Dashboard', 356), ('acc CLI', 384), ('API', 412), ('AI coding plugin', 440)]
    pcy = {n: y - 5 for n, y in ports}

    # --- base links (faint) ---
    for n, y in ports:
        s.line(f'M{E[0]} {E[1]} C 425 {E[1]} 425 {pcy[n]} {CL - 7} {pcy[n]}')
    s.line(f'M{BUS} {RT - 70} V 86', 'lnk')                                   # public clouds trunk (via ring top)
    s.line(f'M{BUS} 300 H {RR} C 858 300 860 224 870 224')                     # specialist
    s.line(f'M{BUS} 420 H {RR} L 870 420 V 550')                                # AI language
    s.line('M870 420 H 1050 C 1062 420 1066 430 1066 446 V 508')               # AI media
    s.line(f'M 500 {CB} C 495 540 440 620 406 680')                            # storage
    # hubs flows (base, always visible)
    s.line('M560 846 C 560 700 548 560 545 470', 'flow-in', 'arrow-in')
    s.line('M766 846 C 760 700 672 560 666 470', 'flow-in', 'arrow-in')
    s.line('M700 462 C 712 560 876 700 876 846', 'flow-out', 'arrow-out')

    # --- governance ring ---
    s.add(f'<ellipse cx="640" cy="350" rx="330" ry="250" fill="url(#{s.p}-glow)"/>')
    s.add(f'<rect x="{RL}" y="{RT}" width="{RR - RL}" height="{RB - RT}" rx="44" class="ring"/>')
    s.add(f'<rect x="{RL}" y="{RT}" width="{RR - RL}" height="{RB - RT}" rx="44" class="ring-in"/>')
    s.pill(560, RT, 'Billing')
    s.pill(790, RT, 'Policy')
    s.pill(605, RB, 'Secrets')
    s.pill(775, RB, 'Monitoring')

    # --- core module ---
    s.add(f'<rect x="{CL}" y="{CT}" width="{CR - CL}" height="{CB - CT}" rx="18" class="core"/>')
    s.add(f'<path d="{AF_MARK}" fill="{CREAM}" transform="translate(492 262) scale(1.1)"/>')
    s.add('<text x="540" y="288" class="name" style="font-size:30px">Clouds</text>')
    s.text(540, 310, 'by Alternate Futures', 'sub')
    s.add(f'<line x1="486" y1="328" x2="{BUS - 16}" y2="328" class="core-rule"/>')
    s.add(f'<path d="M{BUS} {CT} V 435" class="bus"/>')
    for n, y in ports:
        s.add(f'<path d="M640 {pcy[n]} H {BUS}" class="bus"/>')
        s.add(f'<rect x="{CL - 7}" y="{pcy[n] - 7}" width="14" height="14" rx="4" class="socket"/>')
        if n == 'acc CLI':
            s.add(f'<text x="492" y="{y}" class="lbl"><tspan class="mono">acc</tspan> CLI</text>')
        else:
            s.text(492, y, n, 'lbl')
    s.add(f'<path d="M{BUS} 300 H {CR}" class="bus"/><path d="M{BUS} 420 H {CR}" class="bus"/>')

    # --- who comes in ---
    s.text(364, 356, 'WHO COMES IN', 'eye', 'end')
    s.text(364, 392, 'People and AI agents', 'big', 'end')
    s.node(*E, big=True)

    # --- public clouds ---
    s.text(BUS, 52, 'COMPUTE · PUBLIC CLOUDS', 'eye', 'middle')
    for left, right, y in [('AWS', 'Google Cloud', 92), ('Microsoft Azure', 'Oracle Cloud', 128)]:
        s.add(f'<path d="M{BUS - 24} {y - 6} H {BUS + 24}" class="chain"/>')
        s.item(BUS - 24, y, left, side=-1)
        s.item(BUS + 24, y, right)
        s.junction(BUS, y - 6)

    # --- specialist providers ---
    s.text(890, 120, 'COMPUTE · SPECIALIST PROVIDERS', 'eye')
    spec = [('Phala', 'confidential VMs (TEE)', 170), ('Spheron', 'GPU machines', 230), ('Akash', 'containers', 290)]
    s.fan(870, 224, [(900, y - 6) for _, _, y in spec])
    s.junction(870, 224)
    for n, sub, y in spec:
        s.item(900, y, n, sub)
    # two of Akash's independent providers (faint) for the failover story
    s.add('<path d="M975 284 H 1112" class="chain"/><path d="M1060 284 C 1080 284 1090 262 1130 262 C 1170 262 1180 284 1192 284" class="chain"/>')
    for x in (1120, 1200):
        s.add(f'<circle cx="{x}" cy="284" r="4.5" class="dot" opacity=".7"/>')

    # --- AI model APIs ---
    s.text(890, 400, 'AI MODEL APIS', 'eye')
    s.text(916, 446, 'Language', 'sub')
    s.text(1106, 446, 'Media', 'sub')
    base = 478
    lang = ['OpenAI', 'Anthropic', 'Groq', 'Together', 'DeepSeek', 'OpenRouter', 'xAI']
    media = ['Stability', 'ElevenLabs', 'fal.ai']
    s.fan(870, 550, [(900, base - 6 + 28 * i) for i in range(7)])
    s.junction(870, 550)
    s.fan(1066, 508, [(1090, base - 6 + 28 * i) for i in range(3)])
    s.junction(1066, 508)
    for i, n in enumerate(lang):
        s.item(900, base + 28 * i, n)
    for i, n in enumerate(media):
        s.item(1090, base + 28 * i, n)

    # --- storage ---
    s.text(364, 580, 'STORAGE', 'eye', 'end')
    st = [('IPFS', None, 618), ('Filecoin', 'via Lighthouse', 660), ('Arweave', 'via ArDrive Turbo', 722), ('Storj', None, 784)]
    s.fan(406, 680, [(380, y - 6) for _, _, y in st])
    s.junction(406, 680)
    for n, sub, y in st:
        s.item(380, y, n, sub, side=-1)

    # --- Inference Hubs ---
    s.add('<rect x="300" y="822" width="700" height="140" rx="22" class="band"/>')
    s.add('<rect x="324" y="807" width="170" height="30" rx="15" class="tab"/>')
    s.text(409, 827, 'INFERENCE HUBS', 'eye', 'middle')
    s.hub(560, 870)
    s.text(560, 920, 'Owned by', 'lbl', 'middle')
    s.text(560, 942, 'Alternate Futures', 'lbl', 'middle')
    for x in (760, 818, 876):
        s.hub(x, 870)
    s.text(818, 920, 'Owned by people and companies', 'lbl', 'middle')
    s.text(818, 942, 'who connect them', 'lbl', 'middle')
    s.text(712, 690, 'compute to sell', 'flowlbl', 'end')
    s.text(862, 740, 'earnings back to owners', 'flowlbl')

    # --- air-gapped hub: nothing connects to it ---
    gx, gy = 1180, 820
    s.add(f'<circle cx="{gx}" cy="{gy}" r="52" class="moat moat-in"/><circle cx="{gx}" cy="{gy}" r="64" class="moat moat-out"/>')
    s.hub(gx, gy)
    s.text(gx, 914, 'Air-gapped', 'lbl', 'middle')
    s.text(gx, 936, 'Inference Hub', 'lbl', 'middle')

    # --- traced requests ---
    def entry(port):
        return f'M{E[0]} {E[1]} C 425 {E[1]} 425 {pcy[port]} {CL - 7} {pcy[port]} M640 {pcy[port]} H {BUS}'

    def port_hi(port):
        y = pcy[port]
        w = {'Dashboard': 96, 'acc CLI': 76, 'API': 44, 'AI coding plugin': 142}[port]
        return f'<rect x="484" y="{y - 14}" width="{w}" height="28" rx="8" class="port-hi"/>'

    def target(x, y):
        return f'<circle cx="{x}" cy="{y}" r="11" class="target"/>'

    pl = 'pathLength="100"'
    story_group(s, 0, [port_hi('acc CLI'),
        f'<path d="{entry("acc CLI")} V 300 H {RR} C 858 300 860 164 876 164 H 893" {pl} class="trace"/>',
        target(900, 164)])
    s.add('<g class="static-only">'); s.badge(982, 164, 1); s.add('</g>')
    story_group(s, 1, [port_hi('API'),
        f'<path d="{entry("API")} V 420 H {RR} L 870 420 V 482 C 870 490 878 494 893 494" {pl} class="trace"/>',
        target(900, 494)])
    s.add('<g class="static-only">'); s.badge(1032, 494, 2); s.add('</g>')
    story_group(s, 2, [port_hi('API'),
        f'<path d="{entry("API")} V 300 H {RR} C 858 300 860 284 876 284 H 893 M975 284 H 1111" {pl} class="trace"/>',
        '<g class="down"><path d="M1060 284 H 1111" class="fail"/>'
        '<circle cx="1120" cy="284" r="9" class="down-c"/><path d="M1116 280 L1124 288 M1124 280 L1116 288" class="down-x"/>'
        '<rect x="1066" y="298" width="108" height="24" rx="12" class="down-pill"/>'
        '<text x="1120" y="315" class="down-pill-t" text-anchor="middle">provider down</text></g>',
        f'<path d="M1060 284 C 1080 284 1090 262 1130 262 C 1170 262 1180 284 1192 284" {pl} class="trace trace-b"/>',
        '<g class="down">' + target(1200, 284) + '</g>'])
    s.add('<g class="static-only">'); s.badge(1236, 284, 3); s.add('</g>')

    captions(s, 40, 40, 440, 186)
    return s.render()


def mobile():
    s = SVG('afg-m', 360, 1744, (15, 13, 13, 20))
    s.star(330, 214, 14, 0)
    s.star(318, 1240, 16, 3.4)
    s.star(24, 584, 10, 1.6)

    CL, CR, CT, CB = 50, 310, 326, 534
    RL, RR, RT, RB = 26, 334, 300, 560
    BUS, GATE = 230, 180
    E = (240, 241)
    ports = [('Dashboard', 420), ('acc CLI', 448), ('API', 476), ('AI coding plugin', 504)]
    pcy = {n: y - 5 for n, y in ports}
    SP = 14  # spine x

    def entry(port):
        return (f'M{E[0]} {E[1]} C 222 266 {GATE} 278 {GATE} {RT} V 313 H 38 V {pcy[port]} H 43 '
                f'M196 {pcy[port]} H {BUS} V 520 C {BUS} 530 {GATE} 524 {GATE} {CB} V {RB} C {GATE} 585 {SP} 575 {SP} 610')

    # base links
    s.line(f'M{E[0]} {E[1]} C 222 266 {GATE} 278 {GATE} {RT} V 313 H 38 V {pcy["AI coding plugin"]}')
    for n in pcy:
        s.line(f'M38 {pcy[n]} H 43')
    s.line(f'M{GATE} {CB} V {RB} C {GATE} 585 {SP} 575 {SP} 610 V 1514')
    s.line('M120 658 C 120 620 146 580 150 544', 'flow-in', 'arrow-in')
    s.line('M240 658 C 240 610 204 580 200 544', 'flow-in', 'arrow-in')
    s.line('M222 538 C 240 580 318 600 318 652', 'flow-out', 'arrow-out')

    # ring + core
    s.add(f'<ellipse cx="180" cy="430" rx="190" ry="170" fill="url(#{s.p}-glow)"/>')
    s.add(f'<rect x="{RL}" y="{RT}" width="{RR - RL}" height="{RB - RT}" rx="32" class="ring"/>')
    s.add(f'<rect x="{RL}" y="{RT}" width="{RR - RL}" height="{RB - RT}" rx="32" class="ring-in"/>')
    s.pill(100, RT, 'Billing', h=22, pad=10)
    s.pill(266, RT, 'Policy', h=22, pad=10)
    s.pill(80, RB, 'Secrets', h=22, pad=10)
    s.pill(282, RB, 'Monitoring', h=22, pad=10)
    s.add(f'<rect x="{CL}" y="{CT}" width="{CR - CL}" height="{CB - CT}" rx="16" class="core"/>')
    s.add(f'<path d="{AF_MARK}" fill="{CREAM}" transform="translate(66 344) scale(0.85)"/>')
    s.add('<text x="104" y="364" class="name" style="font-size:24px">Clouds</text>')
    s.text(104, 382, 'by Alternate Futures', 'sub')
    s.add(f'<line x1="64" y1="396" x2="{BUS - 12}" y2="396" class="core-rule"/>')
    s.add(f'<path d="M{BUS} 410 V 520 C {BUS} 530 {GATE} 524 {GATE} {CB}" class="bus"/>')
    for n, y in ports:
        s.add(f'<path d="M196 {pcy[n]} H {BUS}" class="bus"/>')
        s.add(f'<rect x="{CL - 6}" y="{pcy[n] - 6}" width="12" height="12" rx="3" class="socket"/>')
        if n == 'acc CLI':
            s.add(f'<text x="66" y="{y}" class="lbl"><tspan class="mono">acc</tspan> CLI</text>')
        else:
            s.text(66, y, n, 'lbl')

    # who comes in
    s.text(24, 222, 'WHO COMES IN', 'eye')
    s.text(24, 248, 'People and AI agents', 'big')
    s.node(*E, big=True)

    # hubs
    s.add('<rect x="40" y="610" width="308" height="254" rx="18" class="band"/>')
    s.add('<rect x="110" y="850" width="168" height="28" rx="14" class="tab"/>')
    s.text(194, 869, 'INFERENCE HUBS', 'eye', 'middle')
    s.hub(120, 680, 40)
    for i, t_ in enumerate(['Owned by', 'Alternate', 'Futures']):
        s.text(120, 728 + 19 * i, t_, 'lbl', 'middle')
    for hx in (226, 272, 318):
        s.hub(hx, 680, 40)
    for i, t_ in enumerate(['Owned by', 'people and', 'companies who', 'connect them']):
        s.text(272, 728 + 19 * i, t_, 'lbl', 'middle')
    # flow key (no room beside the arrows at this width)
    s.line('M60 806 H 84', 'flow-in', 'arrow-in')
    s.text(94, 811, 'compute to sell', 'flowlbl')
    s.line('M60 828 H 84', 'flow-out', 'arrow-out')
    s.text(94, 833, 'earnings back to owners', 'flowlbl')

    def group(y0, title):
        s.junction(SP, y0 - 5)
        s.text(30, y0, title, 'eye')

    y0 = 914
    group(y0, 'COMPUTE · PUBLIC CLOUDS')
    s.fan(SP, y0 - 5, [(42, y0 + 29 + 28 * i) for i in range(4)])
    for i, n in enumerate(['AWS', 'Google Cloud', 'Microsoft Azure', 'Oracle Cloud']):
        s.item(42, y0 + 34 + 28 * i, n, gap=14)

    y0 = 1056
    group(y0, 'COMPUTE · SPECIALIST')
    s.fan(SP, y0 - 5, [(42, y0 + 29 + 50 * i) for i in range(3)])
    for i, (n, sub) in enumerate([('Phala', 'confidential VMs (TEE)'), ('Spheron', 'GPU machines'), ('Akash', 'containers')]):
        s.item(42, y0 + 34 + 50 * i, n, sub, sub_dy=19, gap=14)
    s.add('<path d="M112 1185 H 224" class="chain"/><path d="M180 1185 C 200 1185 210 1166 260 1166 C 285 1166 290 1185 294 1185" class="chain"/>')
    for x in (230, 300):
        s.add(f'<circle cx="{x}" cy="1185" r="4.5" class="dot" opacity=".7"/>')

    y0 = 1258
    group(y0, 'AI MODEL APIS')
    s.text(56, y0 + 28, 'Language', 'sub')
    s.text(214, y0 + 28, 'Media', 'sub')
    b = y0 + 56
    s.fan(SP, y0 - 5, [(42, b - 5 + 26 * i) for i in range(7)])
    s.add(f'<path d="M{SP} {y0 - 5} C 44 {y0 - 5} 54 {y0 + 12} 84 {y0 + 12} H 172 C 182 {y0 + 12} 186 {y0 + 20} 186 {y0 + 30} V {b + 21}" class="chain"/>')
    s.fan(186, b + 21, [(200, b - 5 + 26 * i) for i in range(3)], bend=0.9)
    s.junction(186, b + 21)
    for i, n in enumerate(['OpenAI', 'Anthropic', 'Groq', 'Together', 'DeepSeek', 'OpenRouter', 'xAI']):
        s.item(42, b + 26 * i, n, gap=14)
    for i, n in enumerate(['Stability', 'ElevenLabs', 'fal.ai']):
        s.item(200, b + 26 * i, n, gap=14)

    y0 = 1514
    group(y0, 'STORAGE')
    st = [('IPFS', None, 0), ('Filecoin', 'via Lighthouse', 34), ('Arweave', 'via ArDrive Turbo', 86), ('Storj', None, 140)]
    s.fan(SP, y0 - 5, [(42, y0 + 29 + d) for _, _, d in st])
    for n, sub, d in st:
        s.item(42, y0 + 34 + d, n, sub, sub_dy=19, gap=14)

    gx, gy = 276, 1604
    s.add(f'<circle cx="{gx}" cy="{gy}" r="44" class="moat moat-in"/><circle cx="{gx}" cy="{gy}" r="54" class="moat moat-out"/>')
    s.hub(gx, gy, 40)
    s.text(gx, 1688, 'Air-gapped', 'lbl', 'middle')
    s.text(gx, 1707, 'Inference Hub', 'lbl', 'middle')

    # traced requests
    def port_hi(port):
        y = pcy[port]
        w = {'Dashboard': 84, 'acc CLI': 66, 'API': 38, 'AI coding plugin': 124}[port]
        return f'<rect x="60" y="{y - 12}" width="{w}" height="24" rx="7" class="port-hi"/>'

    def target(x, y):
        return f'<circle cx="{x}" cy="{y}" r="10" class="target"/>'

    pl = 'pathLength="100"'
    story_group(s, 0, [port_hi('acc CLI'),
        f'<path d="{entry("acc CLI")} V 1051 C 28 1051 30 1085 37 1085" {pl} class="trace"/>', target(42, 1085)])
    s.add('<g class="static-only">'); s.badge(118, 1085, 1); s.add('</g>')
    story_group(s, 1, [port_hi('API'),
        f'<path d="{entry("API")} V 1253 C 28 1253 30 1335 37 1335" {pl} class="trace"/>', target(42, 1335)])
    s.add('<g class="static-only">'); s.badge(142, 1335, 2); s.add('</g>')
    story_group(s, 2, [port_hi('API'),
        f'<path d="{entry("API")} V 1051 C 28 1051 30 1185 37 1185 M112 1185 H 221" {pl} class="trace"/>',
        '<g class="down"><path d="M180 1185 H 221" class="fail"/>'
        '<circle cx="230" cy="1185" r="8" class="down-c"/><path d="M226.5 1181.5 L233.5 1188.5 M233.5 1181.5 L226.5 1188.5" class="down-x"/>'
        '<rect x="180" y="1197" width="100" height="22" rx="11" class="down-pill"/>'
        '<text x="230" y="1212.5" class="down-pill-t" text-anchor="middle">provider down</text></g>',
        f'<path d="M180 1185 C 200 1185 210 1166 260 1166 C 285 1166 290 1185 293 1185" {pl} class="trace trace-b"/>',
        '<g class="down">' + target(300, 1185) + '</g>'])
    s.add('<g class="static-only">'); s.badge(330, 1185, 3); s.add('</g>')

    captions(s, 16, 16, 328, 172, qsize=16)
    return s.render()


if __name__ == '__main__':
    open(f'{OUT}/galaxy-network-map.svg', 'w').write(desktop())
    m = mobile()
    if m:
        open(f'{OUT}/galaxy-network-map-mobile.svg', 'w').write(m)
    print('ok')
