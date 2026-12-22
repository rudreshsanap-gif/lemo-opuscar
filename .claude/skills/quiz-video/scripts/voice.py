#!/usr/bin/env python3
"""Speak a quiz: python3 voice.py content.json [--voice en-US-AndrewNeural] [--rate +8%] [--list hi] [--force]
Writes <folder of content.json>/voice/intro.mp3, q1.mp3, a1.mp3 … outro.mp3; then put "voice": true in content.json.
Uses Microsoft Edge's online voices (no key; needs speech.platform.bing.com). A person's own recordings with the same names work too."""
import asyncio, json, os, re, subprocess, sys
CACHE = os.environ.get('QUIZ_VIDEO_CACHE') or os.path.expanduser('~/.cache/quiz-video'); VENV = os.path.join(CACHE, 'venv'); PY = os.path.join(VENV, 'Scripts' if os.name == 'nt' else 'bin', 'python')
try: import edge_tts
except ImportError:
    if os.environ.get('QUIZ_VOICE_CHILD'): sys.exit('could not install edge-tts; check that pypi.org is reachable')
    os.makedirs(CACHE, exist_ok=True)
    if not os.path.exists(PY): subprocess.check_call([sys.executable, '-m', 'venv', VENV])
    subprocess.check_call([PY, '-m', 'pip', 'install', '-q', '--disable-pip-version-check', 'edge-tts']); sys.exit(subprocess.call([PY, os.path.abspath(__file__), *sys.argv[1:]], env={**os.environ, 'QUIZ_VOICE_CHILD': '1'}))
try:                                            # trust the certificates this machine is set up with (company or cloud proxies), on top of the package's own list
    from edge_tts import network
    if os.path.exists(os.environ.get('SSL_CERT_FILE', '')): network.SSL_CTX.load_verify_locations(os.environ['SSL_CERT_FILE'])
except (ImportError, AttributeError): pass
a = sys.argv[1:]; opt = lambda k, d=None: a[a.index('--' + k) + 1] if '--' + k in a else d
if '--list' in a:
    vs = asyncio.run(edge_tts.list_voices()); print('\n'.join(f"{v['ShortName']:40s} {v['Gender']}" for v in vs if v['Locale'].lower().startswith((opt('list') or '').lower()))); sys.exit()
if not a or not os.path.exists(a[0]): sys.exit(__doc__)
C = json.load(open(a[0], encoding='utf-8')); V = C.get('voice') if isinstance(C.get('voice'), dict) else {}; out = os.path.join(os.path.dirname(os.path.abspath(a[0])), V.get('dir', 'voice'))
BY = [('[\u0900-\u097f]', 'hi-IN-MadhurNeural'), ('[\u0980-\u09ff]', 'bn-IN-BashkarNeural'), ('[\u0a80-\u0aff]', 'gu-IN-NiranjanNeural'), ('[\u0b80-\u0bff]', 'ta-IN-ValluvarNeural'), ('[\u0c00-\u0c7f]', 'te-IN-MohanNeural'), ('[\u0c80-\u0cff]', 'kn-IN-GaganNeural'), ('[\u0d00-\u0d7f]', 'ml-IN-MidhunNeural'), ('[\u0600-\u06ff]', 'ar-SA-HamedNeural'), ('[\u3040-\u30ff]', 'ja-JP-KeitaNeural'), ('[\uac00-\ud7af]', 'ko-KR-InJoonNeural'), ('[\u4e00-\u9fff]', 'zh-CN-YunxiNeural'), ('[\u0400-\u04ff]', 'ru-RU-DmitryNeural')]
text = json.dumps(C, ensure_ascii=False); name = opt('voice') or V.get('name') or next((v for p, v in BY if len(re.findall(p, text)) > 20), 'en-US-AndrewNeural'); rate = opt('rate') or V.get('rate', '+8%')
plain = lambda s: re.sub(r'\s+', ' ', re.sub('[\U0001F000-\U0001FFFF\u2600-\u27BF\uFE0F\u200D_]', ' ', str(s))).strip()
intro, outro, lab = C.get('intro', {}), C.get('outro', {}), C.get('labels', {}); lines = {'intro': intro.get('say', ' '.join(x for x in (C.get('title'), C.get('subtitle')) if x)), 'outro': outro.get('say', ' '.join(outro.get('title', ['How many', 'did you get?'])) + ' ' + outro.get('cta', 'Comment your answer' if outro.get('bonus') else 'Comment your score') + '.')}
for i, q in enumerate(C['questions'], 1):
    k = q.get('kind') or C.get('kind') or 'text'; ans = q.get('answer', ''); ans = (lab.get('true', 'True') if ans in (True, 'true') else lab.get('false', 'False')).capitalize() if k == 'truefalse' else '' if k == 'oddone' else q.get('name') or ans
    lines[f'q{i}'] = q.get('say', ' '.join([q.get('question', '')] + [c.rstrip('.') + '.' for c in q.get('clues', [])]) if k in ('text', 'choice', 'truefalse', 'clues', 'picture') else ''); lines[f'a{i}'] = q.get('sayAnswer', ans)
os.makedirs(out, exist_ok=True); note = os.path.join(out, 'lines.json'); old = json.load(open(note, encoding='utf-8')) if os.path.exists(note) and '--force' not in a else {}
want = {n: [plain(s), name, rate] for n, s in lines.items() if plain(s)}
async def one(n, w, gate):
    f = os.path.join(out, n + '.mp3')
    if old.get(n) == w and os.path.exists(f): return
    async with gate:
        for k in range(4):
            try: await asyncio.wait_for(edge_tts.Communicate(w[0], w[1], rate=w[2]).save(f + '.part'), 40); os.replace(f + '.part', f); return
            except Exception as e:
                if os.path.exists(f + '.part'): os.remove(f + '.part')
                if k == 3: raise RuntimeError(f'{n}: the voice service did not answer ({type(e).__name__}: {str(e)[:120]}). Use recordings with these file names, or render without a voice.')
                await asyncio.sleep(1.5 * (k + 1))
async def main(): gate = asyncio.Semaphore(5); await asyncio.gather(*(one(n, w, gate) for n, w in want.items()))
try: asyncio.run(main())
except RuntimeError as e: sys.exit(str(e))
for n in old:                                   # clips this script made earlier for lines that are gone
    if n not in want and os.path.exists(os.path.join(out, n + '.mp3')): os.remove(os.path.join(out, n + '.mp3'))
json.dump(want, open(note, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(f'{len(want)} clips by {name} in {out}\nnow set "voice": true in {a[0]}' if not C.get('voice') else f'{len(want)} clips by {name} in {out}')
