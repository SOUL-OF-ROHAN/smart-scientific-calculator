import subprocess
import re

edge = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
url = r"file:///C:/Users/LENVO/smart-scientific-calculator/test.html"

res = subprocess.run([edge, "--headless=new", "--disable-gpu", "--dump-dom", url], capture_output=True, text=True, timeout=10)

for label in ['totalCount', 'passedCount', 'failedCount', 'duration']:
    m = re.search(r'id="' + label + r'"[^>]*>(.*?)</div>', res.stdout)
    if m:
        print(f"{label}: {m.group(1)}")

failures = re.findall(r'<li class="test-item failed">([\s\S]*?)</li>\s*<div class="error-trace">([\s\S]*?)</div>', res.stdout)
print(f"Total failures: {len(failures)}")
for idx, (item, err) in enumerate(failures, 1):
    name_m = re.search(r'<span>(.*?)</span>', item)
    name = name_m.group(1) if name_m else "Unknown"
    print(f"\n[{idx}] {name}\n    Error: {err.strip()}")
