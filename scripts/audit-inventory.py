from pathlib import Path
import hashlib, json, re, sys
root = Path(__file__).resolve().parents[1]
files = sorted(p for p in root.rglob('*') if p.is_file() and not any(x in p.relative_to(root).parts for x in ('node_modules','coverage','.git','.vercel')) and p.name != 'AUDIT_REPORT.md')
patterns = {
 'GitHub token format': rb'(?<![A-Za-z0-9_])(?:gh[pousr]_[A-Za-z0-9]{30,255}|github_pat_[A-Za-z0-9_]{30,255})(?![A-Za-z0-9_])',
 'private key header': rb'-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----',
 'AWS access key format': rb'(?<![A-Z0-9])(?:AKIA|ASIA)[A-Z0-9]{16}(?![A-Z0-9])',
}
hits = []
for p in files:
    data = p.read_bytes()
    hashlib.sha256(data).digest()
    for name, pattern in patterns.items():
        if re.search(pattern, data): hits.append((str(p.relative_to(root)), name))
print('files read and hashed:', len(files))
print('credential pattern hits:', len(hits))
for hit in hits: print(*hit)
print('Deno artifacts:', [str(p.relative_to(root)) for p in files if p.name in {'deno.json','deno.jsonc','deno.lock','deps.ts','main.ts'}])
print('env files:', [str(p.relative_to(root)) for p in files if p.name == '.env' or (p.name.startswith('.env.') and p.name != '.env.example')])
code = [p for p in files if p.relative_to(root).parts[0] in ('src','api') and p.suffix in ('.js','.mjs')]
print('stargazers connection matches:', sum(len(re.findall(rb'\bstargazers\s*\(',p.read_bytes())) for p in code))
print('Deno runtime import matches:', sum(len(re.findall(rb'\bDeno\.|deno\.land|["\']jsr:',p.read_bytes())) for p in code))
print('runtime fixed-year candidates (includes trophy criteria, rank scores and XML namespace):')
for p in code:
    for i,line in enumerate(p.read_text().splitlines(),1):
        if re.search(r'\b20\d{2}\b',line) and 'http://www.w3.org/2000/svg' not in line:
            print(f'{p.relative_to(root)}:{i}: {line.strip()[:180]}')
print('package engines:',json.loads((root/'package.json').read_text())['engines'])
print('ZIP source tree:')
for p in files: print(p.relative_to(root))
sys.exit(bool(hits))
