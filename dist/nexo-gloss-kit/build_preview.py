import re, pathlib, html
base=pathlib.Path(__file__).resolve().parent
source=(base/'src/NexoGlossIcon.tsx').read_text()
shapes={}
for icon in ('camera','chat','sparkle','weather','video','book','flower','focus','habits','notes','jobs','calendar','search','add'):
    m=re.search(r"\{icon === '%s' && <>(.*?)</>\}" % icon, source, flags=re.S)
    if not m: raise Exception('no match '+icon)
    s=m.group(1)
    if icon=='flower':
        s=''.join(f'<ellipse cx="50" cy="28" rx="10.4" ry="24" transform="rotate({a} 50 50)" fill="url(#pink)" stroke="#fff3ff" stroke-width=".6"/>' for a in [0,60,120,180,240,300])+'''<circle cx="50" cy="50" r="8.2" fill="#e80097" stroke="#ffcae9" stroke-width="1.4"/><circle cx="47" cy="47" r="3" fill="#fff" opacity=".48"/>'''
    elif icon=='calendar':
        s=s.split('{[0,1,2,3]')[0]+''.join(f'<rect x="{28+(i%2)*28}" y="{50+(i//2)*18}" width="17" height="9" rx="3" fill="#b4c1c1"/>' for i in range(4))
    for var in ['white','paper','pink','sun','ink']:
        s=s.replace('{'+var+'}',f'"url(#{var})"')
    s=s.replace('{...common}', '')
    s=s.replace('strokeWidth=', 'stroke-width=').replace('strokeLinecap=', 'stroke-linecap=').replace('strokeLinejoin=', 'stroke-linejoin=').replace('strokeOpacity=', 'stroke-opacity=').replace('fontSize=', 'font-size=').replace('fontWeight=', 'font-weight=').replace('fontFamily=', 'font-family=').replace('textAnchor=', 'text-anchor=').replace('letterSpacing=', 'letter-spacing=')
    if '{' in s: raise Exception('leftover expression '+icon+': '+s)
    shapes[icon] = s

def svg(icon):
    defs='''<defs>
<linearGradient id="paper" x1="0" x2=".1" y1="0" y2="1"><stop stop-color="#fffdf1"/><stop offset=".55" stop-color="#fff0c7"/><stop offset="1" stop-color="#f8bc77"/></linearGradient>
<linearGradient id="white" x1=".15" y1="0" x2=".85" y2="1"><stop stop-color="#fff"/><stop offset=".52" stop-color="#f4fff9"/><stop offset="1" stop-color="#b9cbd0"/></linearGradient>
<linearGradient id="pink" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#fff9ff"/><stop offset=".5" stop-color="#ffe8f7"/><stop offset="1" stop-color="#ef7ec8"/></linearGradient>
<linearGradient id="sun" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#fff2ab"/><stop offset=".52" stop-color="#ffd542"/><stop offset="1" stop-color="#f6a700"/></linearGradient>
<linearGradient id="ink" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#876c46"/><stop offset="1" stop-color="#423b39"/></linearGradient>
</defs>'''
    return '<svg class="nexo-gloss__symbol" viewBox="0 0 100 100" aria-hidden="true" focusable="false">'+defs+shapes[icon]+'</svg>'

def btn(icon,label,tone,size=90):
    return f'<button type="button" class="nexo-gloss" data-icon="{icon}" data-tone="{tone}" data-finish="candy" aria-label="{html.escape(label)}" aria-pressed="false" style="--ng-size:{size}px"><span class="nexo-gloss__orb">{svg(icon)}</span><span class="nexo-gloss__label" aria-hidden="true">{html.escape(label)}</span></button>'

original=[('camera','Câmera','graphite'),('chat','Mensagens','lime'),('sparkle','Brilho','rose'),('weather','Clima','aqua'),('video','Vídeo','lime'),('book','Livros','tangerine'),('flower','Flores','fuchsia')]
nexo=[('focus','Foco','coral'),('habits','Regras','lime'),('notes','Notas','tangerine'),('jobs','Vagas','violet'),('calendar','Calendário','aqua'),('search','Busca','rose')]
html_text='''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>NEXO — Gloss Kit</title><link rel="stylesheet" href="../src/NexoGlossIcon.css"/><style>
:root{font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#181818;background:#fbfaf8}
*{box-sizing:border-box}body{margin:0} .page{max-width:900px;margin:auto;padding:36px 20px 70px}.eyebrow{font-size:11px;font-weight:800;letter-spacing:.2em;color:#ff7750;text-transform:uppercase;margin-bottom:10px}.title{font-size:clamp(31px,5vw,49px);font-weight:800;letter-spacing:-.055em;line-height:1.06;margin:0 0 8px}.muted{color:#898888;line-height:1.45;margin:0}.top{display:flex;align-items:start;justify-content:space-between;gap:18px}.pill{border:1px solid #eee;border-radius:30px;padding:9px 13px;background:white;font-size:12px;font-weight:800}.section{background:white;border:1px solid #eee9e4;border-radius:26px;padding:24px 18px;margin-top:28px;box-shadow:0 16px 40px -38px #444}.section h2{font-size:19px;letter-spacing:-.02em;margin:0 0 4px}.section p{font-size:13px;color:#8b8888;margin:0}.showcase{display:flex;gap:3px;flex-wrap:wrap;justify-content:center;align-items:start;margin:27px auto 14px;max-width:570px}.showcase .nexo-gloss{--ng-label:#939393}.showcase .nexo-gloss__label{opacity:0;transition:opacity .2s}.showcase .nexo-gloss:hover .nexo-gloss__label,.showcase .nexo-gloss:focus .nexo-gloss__label,.showcase .nexo-gloss[aria-pressed="true"] .nexo-gloss__label{opacity:1}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));max-width:440px;gap:16px 8px;justify-items:center;margin:24px auto 12px}.tools{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:24px}.tools label{font-size:12px;color:#666;font-weight:650}.tools select,.tools input{accent-color:#ff7750;border:1px solid #ece9e5;background:white;border-radius:11px;padding:9px;max-width:170px}.status{font-size:13px;color:#7a746f;min-height:20px;margin-top:10px;text-align:center}.foot{padding-top:18px;font-size:12px;color:#a19f9c}.dark{background:#17171b;color:#f7f7f7}.dark .section{background:#222126;border-color:#333137}.dark .pill,.dark .tools select{background:#27262b;border-color:#39383d;color:white}.dark .muted,.dark .section p{color:#b9b6b6}.dark .nexo-gloss{--ng-selected-bg:#222126}.switch{margin-top:12px;display:inline-flex;gap:7px;align-items:center;font-size:12px;font-weight:700;color:#9b9691;cursor:pointer}
@media (max-width:450px){.page{padding:23px 12px}.showcase{gap:0;max-width:380px}.showcase .nexo-gloss{padding:3px;gap:4px}.showcase .nexo-gloss__label{font-size:10px}.grid{gap:9px 1px}.section{padding:20px 8px}}
</style></head><body><main class="page"><div class="top"><div><div class="eyebrow">NEXO / DESIGN SYSTEM</div><h1 class="title">Gloss Lab<span style="color:#ff805c">.</span></h1><p class="muted">Ícones com textura de doce, relevo 3D e toque responsivo.</p></div><span class="pill">01 / COMPONENT</span></div>
<section class="section"><h2>A referência visual</h2><p>Sete ícones circulares com brilho Candy Gloss.</p><div class="showcase">'''+''.join(btn(*it, size=91) for it in original)+'''</div></section>
<section class="section"><h2>Atalhos do NEXO</h2><p>Mesma linguagem visual, aplicada às funcionalidades do app.</p><div class="grid">'''+''.join(btn(*it,size=90) for it in nexo)+'''</div><div class="status" id="status" aria-live="polite">Selecione uma funcionalidade</div></section>
<section class="section"><h2>Personalizar</h2><p>Experimente os quatro acabamentos e o tamanho dos botões.</p><div class="tools"><label>Acabamento <select id="finish"><option value="candy">Candy gloss</option><option value="glass">Glass</option><option value="satin">Satin</option><option value="flat">Flat</option></select></label><label>Tamanho <input type="range" id="size" min="58" max="110" value="90"/></label><span class="pill" id="sizeValue">90px</span></div><label class="switch"><input id="dark" type="checkbox"/> Fundo escuro</label></section><p class="foot">Vetores originais em React + SVG + CSS. Inspirados na estética Candy Gloss, sem usar os arquivos do designer.</p></main><script>
const finish=document.querySelector('#finish'),size=document.querySelector('#size');
const buttons=Array.from(document.querySelectorAll('.nexo-gloss'));
function redraw(){for(const b of buttons){b.dataset.finish=finish.value;b.style.setProperty('--ng-size',Math.max(44,+size.value-(innerWidth<450?14:0))+'px')}document.querySelector('#sizeValue').textContent=size.value+'px'}
finish.addEventListener('change',redraw);size.addEventListener('input',redraw);addEventListener('resize',redraw);
buttons.forEach(b=>b.addEventListener('click',()=>{for(const x of buttons){x.setAttribute('aria-pressed',String(x===b));x.dataset.selected=String(x===b)}document.querySelector('#status').textContent='Selecionado: '+b.getAttribute('aria-label')}));
document.querySelector('#dark').addEventListener('change',e=>document.body.classList.toggle('dark',e.target.checked));redraw();
</script></body></html>'''
(base/'demo/preview.html').write_text(html_text)
print('wrote',base/'demo/preview.html', len(html_text),'chars')
