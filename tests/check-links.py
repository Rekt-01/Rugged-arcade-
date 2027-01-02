from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
from collections import deque
root=Path(__file__).resolve().parents[1]
class P(HTMLParser):
 def __init__(self):super().__init__();self.urls=[]
 def handle_starttag(self,tag,attrs):
  for key,val in attrs:
   if key in ['href','src','poster','data-src'] and val:self.urls.append((tag,key,val))
seen=set();queue=deque(list(root.glob('*.html'))+[root/'arcade-3/index.html'])
missing=[];extern=set();num=0
while queue:
 p=queue.popleft()
 if p in seen:continue
 seen.add(p)
 x=P();x.feed(p.read_text(errors='replace'))
 for tag,key,v in x.urls:
  u=urlsplit(v)
  if u.scheme or u.netloc:
   if u.scheme in ('http','https'):extern.add(v)
   continue
  if not u.path:continue
  t=(p.parent/unquote(u.path)).resolve() if not u.path.startswith('/') else (root/unquote(u.path).lstrip('/')).resolve()
  if t.is_dir():t=t/'index.html'
  num+=1
  if not t.exists():missing.append((str(p.relative_to(root)),tag,key,v))
  elif t.suffix=='.html' and root in t.parents:queue.append(t)
print('HTML pages',len(seen),'local refs',num,'missing',missing)
assert not missing
print('External links',len(extern),'(not verified by local crawl)')
