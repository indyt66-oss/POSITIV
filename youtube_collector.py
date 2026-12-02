import os,json,re,urllib.parse,urllib.request,urllib.error
from datetime import datetime,timezone,timedelta
from pathlib import Path
KEY=os.environ.get('YOUTUBE_API_KEY','')
OUT=Path('data/videos.json')
def api(endpoint,**params):
    params['key']=KEY.strip()
    try:
        with urllib.request.urlopen('https://www.googleapis.com/youtube/v3/'+endpoint+'?'+urllib.parse.urlencode(params),timeout=30) as r:
            return json.load(r)['items']
    except urllib.error.HTTPError as e:
        try:
            error=json.load(e).get('error',{})
            reason=error.get('errors',[{}])[0].get('reason','unknown')
            message=str(error.get('message',''))
            # Never log a credential, even if echoed by the API.
            message=message.replace(KEY.strip(),'[REDACTED]') if KEY.strip() else message
            message=re.sub(r'AIza[\w-]+','[REDACTED]',message)
            details=[str(d.get('reason','')) for d in error.get('details',[]) if isinstance(d,dict)]
        except Exception: reason,message,details='unknown','',[]
        raise SystemExit(f'YouTube {endpoint} HTTP {e.code}: {reason}; {message[:300]}; {details}') from None
def seconds(s):
    m=re.fullmatch(r'PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?',s)
    return sum(int(x or 0)*n for x,n in zip(m.groups(),(3600,60,1))) if m else 0
def main():
    if not KEY: raise SystemExit('Secret YOUTUBE_API_KEY absent')
    old=json.loads(OUT.read_text()) if OUT.exists() else []
    videos={v['id']:v for v in old if 0<v.get('duration',0)<=600}
    themes={'Science':'science découverte positive','Nature':'protection nature animaux sauvetage','Solidarité':'solidarité initiative positive','Innovation':'innovation écologique solution'}
    theme=list(themes)[datetime.now(timezone.utc).timetuple().tm_yday%len(themes)]
    hits=api('search',part='snippet',q=themes[theme],type='video',maxResults=50,videoEmbeddable='true',safeSearch='strict',relevanceLanguage='fr')
    ids=[x['id']['videoId'] for x in hits]
    if ids:
        for x in api('videos',part='snippet,contentDetails,status',id=','.join(ids)):
            d=seconds(x['contentDetails']['duration'])
            if not 0<d<=600 or not x['status'].get('embeddable') or x['status'].get('privacyStatus')!='public': continue
            i=x['id']; s=x['snippet']
            videos[i]={**videos.get(i,{}),'id':i,'title':s['title'],'theme':theme,'source':'YouTube','channel':s['channelTitle'],'published':s['publishedAt'],'url':'https://www.youtube.com/watch?v='+i,'duration':d,'status':videos.get(i,{}).get('status','pending_review')}
    OUT.write_text(json.dumps(sorted(videos.values(),key=lambda x:x['published'],reverse=True)[:500],ensure_ascii=False,indent=2)+'\n')
    print('Candidates:',len(videos))
if __name__=='__main__':main()
