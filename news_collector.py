import json,urllib.request,xml.etree.ElementTree as ET,re,html
from pathlib import Path
from datetime import datetime,timezone
from email.utils import parsedate_to_datetime
SOURCES=[('Good Good Good','https://www.goodgoodgood.co/rss.xml','en','Monde'),('Positive News','https://www.positive.news/feed/','en','Monde'),('Good News Network','https://www.goodnewsnetwork.org/feed/','en','Monde')]
OUT=Path('data/news.json')
def main():
    old=json.loads(OUT.read_text()) if OUT.exists() else {'articles':[]}
    items={x['url']:x for x in old['articles']}
    success=0
    for name,url,lang,region in SOURCES:
        try:
            req=urllib.request.Request(url,headers={'User-Agent':'POSITIV RSS reader/1.0'})
            with urllib.request.urlopen(req,timeout=25) as r: root=ET.fromstring(r.read(3000000))
            for x in root.findall('.//item'):
                title=x.findtext('title','').strip(); link=x.findtext('link','').strip()
                if not title or not link.startswith('https://'):continue
                try: date=parsedate_to_datetime(x.findtext('pubDate','')).isoformat()
                except Exception:continue
                items[link]={'title':title,'url':link,'source':name,'language':lang,'region':region,'category':'Initiatives positives','published':date}
            success+=1
        except Exception as e: print(name,type(e).__name__)
    if not success:raise SystemExit('Aucun flux accessible')
    OUT.write_text(json.dumps({'updated':datetime.now(timezone.utc).isoformat(),'articles':sorted(items.values(),key=lambda x:x['published'],reverse=True)[:300]},ensure_ascii=False,indent=2))
if __name__=='__main__':main()
