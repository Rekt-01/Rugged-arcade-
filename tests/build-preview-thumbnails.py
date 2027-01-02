"""Generate small local gallery previews from exact public reveal CIDs.
No NFTs are modified; only thumbnails are generated. Limited rate, no API key.
Usage: python3 tests/build-preview-thumbnails.py
"""
import base64, hashlib, io, json, pathlib, threading, time, urllib.request, datetime
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
root=pathlib.Path(__file__).resolve().parents[1]
data=json.loads((root/'orphan-index.json').read_text())
out=root/'orphan-thumbs.json'
old=json.loads(out.read_text()) if out.exists() else {}
if old.get('metadataRoot')!=data['metadataRoot']: old={}
rows=old.get('previews',{})
day=int(datetime.datetime.now(datetime.timezone.utc).timestamp()//86400)
ids=sorted(set(range(1,25))|{373,426,864,1035}|{((day+i)*137+17)%1111+1 for i in range(8)})
lock=threading.Lock();next_request=0
def rate_limit():
    global next_request
    with lock:
        ts=max(time.monotonic(),next_request)
        next_request=ts+0.65
    time.sleep(max(0,ts-time.monotonic()))
def get(i):
    cid=data['tokens'][i-1][0]
    if str(i) in rows and rows[str(i)].get('cid')==cid:return
    digest=base64.b32decode(cid[1:].upper()+'='*((-len(cid[1:]))%8))[4:]
    for gateway in ['https://ipfs.filebase.io/ipfs/','https://gateway.pinata.cloud/ipfs/']:
        try:
            rate_limit()
            with urllib.request.urlopen(gateway+cid,timeout=12) as res:
                blob=res.read(12*1024*1024+1)
            if len(blob)>12*1024*1024 or hashlib.sha256(blob).digest()!=digest:raise ValueError('CID mismatch')
            with Image.open(io.BytesIO(blob)) as img:
                if max(img.size)>8192:raise ValueError('Too large')
                thumb=img.convert('RGBA').resize((160,160),Image.Resampling.NEAREST)
                buf=io.BytesIO();thumb.save(buf,format='PNG',optimize=True)
            with lock:rows[str(i)]={'cid':cid,'src':'data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()}
            print(i,'verified',flush=True);return
        except Exception as e:
            print(i,'unavailable',type(e).__name__,flush=True)
            if getattr(e,'code',None)==429:time.sleep(30)
with ThreadPoolExecutor(max_workers=2) as ex:list(ex.map(get,ids))
out.write_text(json.dumps({'metadataRoot':data['metadataRoot'],'previews':rows},separators=(',',':'))+'\n')
print('Previews verified',len(rows),'/',len(ids),'bytes',out.stat().st_size)
