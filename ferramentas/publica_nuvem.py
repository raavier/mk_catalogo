#!/usr/bin/env python3
"""Publica o último commit no Firebase Hosting pelo Cloud Shell, sem o login do Firebase: usa o do gcloud.
Uso: python3 ferramentas/publica_nuvem.py          (com --confere, só monta a lista e não envia nada)
Mesmos arquivos do publicar.sh. Pela API REST do Hosting: cria a versão, envia o que mudou, fecha e publica."""
import gzip, hashlib, io, json, os, re, subprocess, sys, tarfile, urllib.error, urllib.request
SITE = 'cavaleiro-mago'; API = 'https://firebasehosting.googleapis.com/v1beta1/'
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
cfg = json.loads(subprocess.check_output(['git', 'show', 'HEAD:firebase.json']))['hosting']
itens = re.search(r'git archive HEAD (.*?) \|', open('publicar.sh').read()).group(1).split()


def fora(p):
    """Os `ignore` do firebase.json, para os formatos que ele usa."""
    for g in cfg.get('ignore', []):
        r = re.escape(g).replace(r'\*\*/', '(?:.*/)?').replace(r'\*\*', '.*').replace(r'\*', '[^/]*')
        if re.fullmatch(r, p): return True
    return False


arqs = {}
with tarfile.open(fileobj=io.BytesIO(subprocess.check_output(['git', 'archive', 'HEAD', *itens]))) as t:
    for m in t:
        if m.isfile() and not fora(m.name):
            z = gzip.compress(t.extractfile(m).read(), 9, mtime=0); arqs['/' + m.name] = (hashlib.sha256(z).hexdigest(), z)
sobra = set(cfg) - {'site', 'public', 'ignore', 'headers', 'cleanUrls', 'trailingSlash'}
if sobra: sys.exit(f'firebase.json tem opções que este script não conhece: {sobra}')
serve = {}
if cfg.get('headers'): serve['headers'] = [{**({'glob': h['source']} if 'source' in h else {'regex': h['regex']}), 'headers': {x['key']: x['value'] for x in h['headers']}} for h in cfg['headers']]
if 'cleanUrls' in cfg: serve['cleanUrls'] = cfg['cleanUrls']
if 'trailingSlash' in cfg: serve['trailingSlashBehavior'] = 'ADD' if cfg['trailingSlash'] else 'REMOVE'
print(len(arqs), 'arquivos'); assert '/index.html' in arqs and '/jogo/index.html' in arqs
if '--confere' in sys.argv: print(json.dumps(serve, indent=1), *sorted(arqs), sep='\n'); sys.exit()
passe = subprocess.check_output(['gcloud', 'auth', 'print-access-token'], text=True).strip()


def pede(url, metodo, corpo=None, tipo='application/json'):
    d = json.dumps(corpo).encode() if isinstance(corpo, dict) else corpo
    q = urllib.request.Request(url, d, {'Authorization': 'Bearer ' + passe, 'Content-Type': tipo, 'x-goog-user-project': SITE}, method=metodo)
    try:
        with urllib.request.urlopen(q) as r: return json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e: sys.exit(f'Não publiquei. Erro {e.code} em {metodo}: {e.read().decode()[:600]}')


v = pede(f'{API}sites/{SITE}/versions', 'POST', {'config': serve})['name']
r = pede(f'{API}{v}:populateFiles', 'POST', {'files': {p: h for p, (h, _) in arqs.items()}})
por = {h: z for h, z in arqs.values()}; falta = r.get('uploadRequiredHashes', [])
for n, h in enumerate(falta, 1): pede(f"{r['uploadUrl']}/{h}", 'POST', por[h], 'application/octet-stream'); print(f'enviado {n} de {len(falta)}')
pede(f'{API}{v}?update_mask=status', 'PATCH', {'status': 'FINALIZED'})
pede(f'{API}sites/{SITE}/releases?versionName={v}', 'POST', {})
print('Publicado: https://cavaleiro-mago.web.app')
