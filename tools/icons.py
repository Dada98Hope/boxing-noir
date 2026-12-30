"""Draws the app icons: python3 tools/icons.py (needs macOS, whose sips turns them into PNG).

Each icon becomes public/icons/<id>.svg for the settings, PNGs for home screens
(180 for iPhones, 192 and 512 for Android) and a manifest that installs the game
with it. Everything important stays inside the middle 80%, because Android may
cut the icon to a circle. Names and order are in public/js/data/icons.js.
"""
import json, math, pathlib, subprocess
from concurrent.futures import ThreadPoolExecutor

public = pathlib.Path(__file__).resolve().parent.parent / 'public'
out = public / 'icons'
def grad(i,a,b,x2=0,y2=1): return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
def rad(i,a,b): return f'<radialGradient id="{i}" cy=".4" r=".75"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></radialGradient>'
def glove(main,dark,light,cuff,stripe):
    return f'''<path d="M184 338C150 300 138 236 152 178C166 118 220 88 284 92C352 96 396 140 396 208C396 262 380 306 356 338Z" fill="{main}"/>
<path d="M396 208C396 262 380 306 356 338H270C330 310 352 250 340 170C336 140 322 112 306 95C360 104 396 146 396 208Z" fill="{dark}"/>
<path d="M190 150C204 126 230 114 258 114" stroke="{light}" stroke-width="18" stroke-linecap="round" fill="none"/>
<path d="M150 232C120 232 106 262 118 292C130 324 168 338 204 328C240 318 262 292 256 268C250 244 224 244 206 252C190 258 176 232 150 232Z" fill="{main}" stroke="{dark}" stroke-width="12" stroke-linejoin="round"/>
<rect x="176" y="346" width="188" height="74" rx="18" fill="{cuff}"/><path d="M176 383h188" stroke="{stripe}" stroke-width="16"/>'''
def svg(body,defs=""): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>{defs}</defs>{body}</svg>'
def at(x, y, k, body, r=0, cx=256, cy=256, flip=False): return f'<g transform="translate({x} {y}) rotate({r}) scale({-k if flip else k} {k}) translate({-cx} {-cy})">{body}</g>'
RED = ('#E5433F', '#A92521', '#FF9A8F', '#FFF6E8', '#E5433F')
REDCUFF = ('#E5433F', '#A92521', '#FF9A8F', '#A92521', '#FFF6E8') # for white backgrounds
BLUE = ('#2F6BE0', '#1E4BAA', '#8FB4FF', '#FFF6E8', '#2F6BE0')
WHITE = ('#FFFFFF', '#C9D0DE', '#FFFFFF', '#16181F', '#FFFFFF')
star = lambda x, y, r, c: '<path d="M' + 'L'.join(f'{x+(r if i%2==0 else r*.42)*math.sin(math.radians(i*36)):.1f} {y-(r if i%2==0 else r*.42)*math.cos(math.radians(i*36)):.1f}' for i in range(10)) + f'Z" fill="{c}" stroke="{c}" stroke-width="{r*.12:.0f}" stroke-linejoin="round"/>'
bg=lambda f:f'<rect width="512" height="512" fill="{f}"/>'
I={}
I['glove']=svg(bg('url(#b)')+glove('#E5433F','#A92521','#FF9A8F','#FFF6E8','#E5433F'),grad('b','#FFD98A','#F2A53A'))
# belt
I['belt']=svg(bg('url(#b)')+'<path d="M0 190Q256 120 512 190V330Q256 400 0 330Z" fill="#15161B"/><path d="M0 206Q256 136 512 206M0 314Q256 384 512 314" stroke="#F0C552" stroke-width="6" fill="none" stroke-dasharray="16 12"/><circle cx="256" cy="256" r="150" fill="#8A5F0E"/><circle cx="256" cy="256" r="140" fill="url(#g)"/><circle cx="256" cy="256" r="112" fill="none" stroke="#8A5F0E" stroke-width="8"/><path d="M180 306L166 206l54 38 36-66 36 66 54-38-14 100Z" fill="#8A5F0E"/><path d="M184 328h144" stroke="#8A5F0E" stroke-width="16" stroke-linecap="round"/><circle cx="256" cy="276" r="15" fill="#E5433F"/>',grad('b','#B62A2E','#6B1015')+grad('g','#FFE9A0','#E0A52E',1,1))
# corners
I['corners']=svg('<path d="M0 0H512L0 512Z" fill="#E0403C"/><path d="M512 0V512H0Z" fill="#2F6BE0"/><path d="M512 0L0 512" stroke="#fff" stroke-width="14"/>'+at(262, 256, .92, glove(*WHITE)))
# bell
I['bell']=svg(bg('url(#b)')+'<rect x="238" y="72" width="36" height="52" rx="14" fill="#8A93A8"/><circle cx="256" cy="262" r="156" fill="#8A5F0E"/><circle cx="256" cy="254" r="156" fill="url(#g)"/><circle cx="256" cy="254" r="108" fill="none" stroke="#B57E1B" stroke-width="10"/><path d="M150 214C162 168 196 138 236 130" stroke="#FFF7D6" stroke-width="16" stroke-linecap="round" fill="none"/><circle cx="256" cy="254" r="34" fill="#6E4A08"/><circle cx="256" cy="250" r="26" fill="#C9CFDC"/><path d="M262 256L372 372" stroke="#3A4258" stroke-width="22" stroke-linecap="round"/><circle cx="376" cy="376" r="34" fill="#E5433F"/>',grad('b','#24365F','#0C1430')+grad('g','#FFE08A','#D9992A',1,1))
heart='M256 420C120 330 84 262 84 200C84 142 126 104 174 104C212 104 240 124 256 154C272 124 300 104 338 104C386 104 428 142 428 200C428 262 392 330 256 420Z'
# heart
I['heart']=svg(bg('url(#b)')+f'<g transform="translate(256 262) scale(.98) translate(-256 -262)"><path d="{heart}" fill="#F0384A"/><path d="M428 200C428 262 392 330 256 420C240 409 225 399 212 389C330 330 380 250 376 112C408 128 428 160 428 200Z" fill="#B91F36"/><path d="M126 190C130 164 148 148 172 146" stroke="#FFB3B8" stroke-width="18" stroke-linecap="round" fill="none"/><path d="M96 262H186L214 206L252 326L286 236L302 262H416" stroke="#fff" stroke-width="20" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>',grad('b','#1E2432','#0A0C12'))
# contender
I['contender']=svg(bg('url(#b)')+'<path d="M96 512C100 428 170 392 256 392C342 392 412 428 416 512Z" fill="#D8322E"/><path d="M206 350H306V404C306 430 206 430 206 404Z" fill="#C98F68"/><path d="M118 232C118 130 176 82 256 82C336 82 394 130 394 232C394 326 338 384 256 384C174 384 118 326 118 232Z" fill="#2F6BE0"/><path d="M118 232C118 130 176 82 256 82C264 82 272 82.500 280 83.500C200 96 160 150 160 236C160 310 190 356 232 382C162 372 118 318 118 232Z" fill="#1E4BAA"/><path d="M168 236C168 186 200 168 256 168C312 168 344 186 344 236C344 306 312 350 256 350C200 350 168 306 168 236Z" fill="#E3AB80"/><path d="M188 210L238 222M324 210L274 222" stroke="#3A2418" stroke-width="15" stroke-linecap="round"/><circle cx="216" cy="248" r="12" fill="#1A1210"/><ellipse cx="298" cy="250" rx="28" ry="19" fill="#8A4F78"/><path d="M280 252H316" stroke="#1A1210" stroke-width="9" stroke-linecap="round"/><path d="M256 246V282H244" stroke="#B57A52" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M220 314C244 324 270 322 292 306" stroke="#7A2F28" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M160 196C156 158 172 132 200 126C236 118 276 118 312 126C340 132 356 158 352 196C326 172 290 166 256 166C222 166 186 172 160 196Z" fill="#6C9BFF"/><path d="M256 122V165" stroke="#2F6BE0" stroke-width="9"/><path d="M134 214C130 250 136 290 154 318C168 312 172 296 168 280C160 258 158 238 160 214C152 206 142 206 134 214ZM378 214C382 250 376 290 358 318C344 312 340 296 344 280C352 258 354 238 352 214C360 206 370 206 378 214Z" fill="#6C9BFF"/><path d="M206 352C236 368 276 368 306 352" stroke="#16181F" stroke-width="15" stroke-linecap="round" fill="none"/>',grad('b','#FFC65C','#F0862F'))
# neon
def neon(p,c,l): return ''.join(f'<path d="{p}" fill="none" stroke="{c}" stroke-width="{w}" opacity="{o}" stroke-linejoin="round" stroke-linecap="round"/>' for w,o in ((54,.10),(38,.16),(26,.28)))+f'<path d="{p}" fill="none" stroke="{l}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/>'
I['neon']=svg(bg('url(#b)')+neon('M184 338C150 300 138 236 152 178C166 118 220 88 284 92C352 96 396 140 396 208C396 262 380 306 356 338Z','#FF2E9A','#FFC2E2')+neon('M256 268C250 244 224 244 206 252C190 258 176 232 150 232C120 232 106 262 118 292C130 324 168 338 204 328','#FF2E9A','#FFC2E2')+neon('M190 372H354M190 412H354','#1FE0FF','#D2FAFF'),rad('b','#2A1148','#0B0416'))
# poster
rays=''.join(f'<path d="M256 256L{256+520*math.cos(math.radians(a)):.0f} {256+520*math.sin(math.radians(a)):.0f}L{256+520*math.cos(math.radians(a+11.25)):.0f} {256+520*math.sin(math.radians(a+11.25)):.0f}Z" fill="#D9482F"/>' for a in [i*22.5 for i in range(16)])
I['poster']=svg(bg('#F4E3BE')+rays+'<circle cx="256" cy="256" r="178" fill="#F4E3BE"/><circle cx="256" cy="256" r="164" fill="none" stroke="#1F3A4D" stroke-width="8"/><g transform="translate(262 254) scale(.68) translate(-256 -256)">'+glove('#1F3A4D','#12242F','#6F93A8','#D9482F','#F4E3BE')+'</g>')
# a black glove with a champion's star
I['ace'] = svg(bg('url(#b)') + at(262, 258, 1.02, glove('#23262F', '#12141A', '#7C8496', '#F0C552', '#23262F')) + star(290, 196, 44, '#F0C552'), grad('b', '#F0514B', '#9C1D1A'))
# the ring from above


ropes = ''.join(f'<rect x="{a}" y="{a}" width="{512-2*a}" height="{512-2*a}" rx="14" fill="none" stroke="{c}" stroke-width="9"/>' for a, c in ((84, '#E5433F'), (104, '#FFFFFF'), (124, '#4C86F5')))
posts = ''.join(f'<rect x="{x-27}" y="{y-27}" width="54" height="54" rx="14" fill="{c}"/>' for x, y, c in ((104, 104, '#FFF'), (408, 104, '#E5433F'), (104, 408, '#2F6BE0'), (408, 408, '#FFF')))
I['ring'] = svg(bg('#11141C') + '<rect x="76" y="76" width="360" height="360" rx="18" fill="url(#b)"/>' + ropes + posts + '<circle cx="256" cy="256" r="100" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="6"/>' + star(256, 260, 66, '#FFF6E8'), rad('b', '#4C7FD0', '#1C3C7C'))
# a champion's belt with a glove on the plate
gem = ''.join(f'<path d="M{x} 226l24 30-24 30-24-30Z" fill="{c}" stroke="#8A5F0E" stroke-width="6"/>' for x, c in ((58, '#E5433F'), (454, '#2F6BE0')))
I['title'] = svg(bg('url(#b)') + '<path d="M0 186Q256 130 512 186V326Q256 382 0 326Z" fill="#14161C"/><path d="M0 200Q256 144 512 200M0 312Q256 368 512 312" stroke="#F0C552" stroke-width="7" fill="none"/>' + gem + '<path d="M256 84L330 118L406 152V300C406 366 330 404 256 432C182 404 106 366 106 300V152L182 118Z" fill="#8A5F0E"/><path d="M256 100L324 132L392 162V298C392 354 324 390 256 416C188 390 120 354 120 298V162L188 132Z" fill="url(#g)"/>' + at(261, 262, .62, glove(*REDCUFF)), grad('b', '#1FA06A', '#0A4B31') + grad('g', '#FFE9A0', '#E0A52E', 1, 1))
# red and blue gloves meet
I['touch'] = svg('<path d="M0 0H256V512H0Z" fill="#5E1518"/><path d="M256 0H512V512H256Z" fill="#14285E"/>' + star(256, 142, 46, '#F0C552') + at(164, 318, .6, glove(*RED), 0, flip=True) + at(348, 318, .6, glove(*BLUE)))
# the king of the ring
crown = '<path d="M150 178L132 74L200 122L256 58L312 122L380 74L362 178Z" fill="#F0C552" stroke="#8A5F0E" stroke-width="10" stroke-linejoin="round"/><circle cx="256" cy="140" r="14" fill="#E5433F"/>'
king = '<path d="M158 170H354V268C354 340 310 376 256 376C202 376 158 340 158 268Z" fill="#E3AB80"/><path d="M158 252C176 282 210 288 256 276C302 288 336 282 354 252V286C354 360 306 400 256 412C206 400 158 360 158 286Z" fill="#6B3A1E"/><path d="M190 208L238 218M322 208L274 218" stroke="#3A2418" stroke-width="14" stroke-linecap="round"/><circle cx="216" cy="240" r="12" fill="#1A1210"/><ellipse cx="298" cy="240" rx="28" ry="18" fill="#8A4F78"/><path d="M280 242H316" stroke="#1A1210" stroke-width="9" stroke-linecap="round"/><path d="M226 316Q256 328 286 316" stroke="#E3AB80" stroke-width="11" fill="none" stroke-linecap="round"/>'
I['king'] = svg(bg('url(#b)') + at(256, 246, .92, king + crown, cy=236) + at(124, 382, .4, glove(*RED), 0, flip=True) + at(388, 382, .4, glove(*RED)), grad('b', '#6A3FC4', '#2A1560'))

def manifest(k, up, here):
    icons = [{'src': f'{here}{k}-{n}.png', 'sizes': f'{n}x{n}', 'type': 'image/png', 'purpose': p} for n in (192, 512) for p in ('any', 'maskable')]
    return json.dumps({'name': 'Boxing Noir', 'short_name': 'Boxing Noir', 'start_url': up, 'scope': up, 'display': 'standalone', 'orientation': 'portrait',
                       'background_color': '#07080A', 'theme_color': '#07080A', 'icons': icons}, indent=1) + '\n'

def png(job):
    k, n = job
    subprocess.run(['sips', '-s', 'format', 'png', out / f'{k}.svg', '--resampleWidth', str(n), '--out', out / f'{k}-{n}.png'], check=True, capture_output=True)

for k, v in I.items():
    (out / f'{k}.svg').write_text(v + '\n')
    (out / f'{k}.webmanifest').write_text(manifest(k, '../', ''))
(public / 'manifest.webmanifest').write_text(manifest('glove', './', 'icons/'))
with ThreadPoolExecutor(6) as pool:
    list(pool.map(png, [(k, n) for k in I for n in (180, 192, 512)]))
print(len(I), 'icons')
