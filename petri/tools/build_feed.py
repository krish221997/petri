# Builds src/lib/feed.json from real treg pulls (22 Dec 2026). Window: last 90 days.
import json, datetime, statistics as st, os
S = os.environ.get('PETRI_PULLS', 'pulls/')  # folder holding the raw treg pulls
NOW = datetime.datetime(2026, 12, 22, tzinfo=datetime.timezone.utc)
def rdays(r): return r['days'] if r.get('days') is not None else (NOW - igdate(r['id'])).total_seconds() / 86400
def igdate(i): return datetime.datetime.fromtimestamp(((int(i) >> 23) + 1314220021300) / 1000, datetime.UTC)
ig = {r['shortcode']: r for r in json.load(open(S + 'ig_fresh.json'))}
old = {(v['handle'], v['views']): v for v in json.load(open('src/lib/videos.json'))}
cre = json.load(open(S + 'creators.json')) if os.path.exists(S + 'creators.json') else {}
MED = {'pedrambuilds': 24060, 'ai.zygis': 3380, 'deanbuildsai': 78337}
for h, c in cre.items():
    ok = [r['plays'] for r in (c.get('reels') or []) if r.get('plays') is not None and not r.get('likely_pinned') and rdays(r) >= 1]
    allr = [r['plays'] for r in (c.get('reels') or []) if r.get('plays') is not None and not r.get('likely_pinned')]
    if len(ok) >= 3: MED[h] = round(st.median(ok))
    elif len(allr) >= 3: MED[h] = round(st.median(allr))

FORMAT = {  # format id per video, from caption + transcript
    'Dg8vemVyLvN': 'connect', 'DerFZ3CuwUH': 'connect', 'De7V3pbTWX6': 'connect',
    'DfqIsaWh_lx': 'agents', 'De_3hwXIBYi': 'list', 'DeMoUFfOMdR': 'list', 'DgP6f32vdxA': 'list', 'Df1OTnNheVE': 'list',
    'DhNDnHOBrTC': 'list', 'DhCUE7aINcD': 'list', 'DfSrDF-Riau': 'list', 'DdrK2xeJY15': 'list', 'DeR9G-JNf-8': 'versus',
}
OFF = ['DeXCbYDS3vi', 'De4JE2aMa19', 'DgaY3sBhn1N', 'Dg8HCqPgACF', 'DfUWcP8JbOT', 'DgQE5V6t-Cs', 'DgTx63uh2gb', 'DeovB3NEysj']
OFF_WHY = {'DeXCbYDS3vi': 'About making AI videos, not agents', 'De4JE2aMa19': 'A meme, no product', 'DgaY3sBhn1N': 'Portuguese',
           'Dg8HCqPgACF': 'A planner app, not agents', 'DfUWcP8JbOT': 'A pet video', 'DgQE5V6t-Cs': 'A drinks ad',
           'DgTx63uh2gb': 'An image app', 'DeovB3NEysj': 'Russian'}
HOOK = {
    'Dg8vemVyLvN': 'Claude just killed YouTube.', 'DerFZ3CuwUH': 'Claude just killed Instagram.',
    'De7V3pbTWX6': 'Claude just destroyed Instagram with 13 free skills', 'DfqIsaWh_lx': 'I gave a Meta Ads campaign to a team of AI agents',
}
vids = []
for code, r in ig.items():
    d = (NOW.timestamp() - r['createdUtc']) / 86400
    if d > 90 or code in OFF: continue
    if code not in FORMAT: continue
    u = r['username']
    first = (r['caption'] or '').split('\n')[0].strip()
    vids.append(dict(id=code, platform='instagram', handle=u, name=r['displayName'] or u, views=r['views'], comments=r['comments'],
        likes=r['likes'], shares=r['reshares'], posted=datetime.datetime.fromtimestamp(r['createdUtc'], datetime.UTC).strftime('%Y-%m-%d'),
        days=round(d, 1), poster=r['thumbnail'], avatar=r['avatarUrl'], url=f"https://www.instagram.com/reel/{code}/", video=r.get('videoUrl'),
        caption=r['caption'], hook=HOOK.get(code, first), format=FORMAT[code], secs=round(r['durationSeconds']), verified=r['verified'],
        over=round(r['views'] / MED[u]) if u in MED else None, usual=MED.get(u)))
for (h, views), v in old.items():
    keep = {('androo.agi', 8636289): 'list', ('opusjake', 2678178): 'versus', ('agentmorphy', 1677574): 'agents', ('restructureai', 643000): 'agents',
            ('anmoltalksgrowthh', 388000): 'versus', ('Usam4krm', 403000): 'list', ('sheilamaharani14', 125300): 'agents', ('hackswithbanks4', 178800): 'list'}
    if (h, views) not in keep: continue
    p = v['posted']
    days = {'1 month ago': 30, '4 days ago': 4, '2 months ago': 60}.get(p)
    if days is None: days = (NOW - datetime.datetime.fromisoformat(p).replace(tzinfo=datetime.UTC)).days
    vids.append(dict(id=v['id'], platform=v['platform'], handle=h, name=v['name'], views=v['views'], comments=v.get('comments'), likes=v.get('likes'),
        shares=None, posted=p, days=days, poster=v['poster'], avatar=v.get('avatar'), url=v['url'], video=None, caption=v['caption'], hook=v['hook'],
        format=keep[(h, views)], secs=v.get('secs'), verified=False, over=round(views / MED[h]) if h in MED else v.get('over'), usual=MED.get(h)))
vids.sort(key=lambda v: -v['views'])
for v in vids:
    v['perDay'] = round(v['views'] / max(v['days'], 1))
    v['rising'] = v['days'] <= 14 and v['perDay'] >= 50000
    v['cpk'] = round(v['comments'] / v['views'] * 1000, 1) if v.get('comments') else None
    v['spk'] = round(v['shares'] / v['views'] * 1000, 1) if v.get('shares') else None
w = [r for r in ig.values() if (NOW.timestamp() - r['createdUtc']) / 86400 <= 90]
space = dict(checked=len(w), window=90, since='2026-09-23', medianViews=round(st.median([r['views'] for r in w])),
    medianCpk=round(st.median([r['comments'] / r['views'] * 1000 for r in w]), 1), medianSpk=round(st.median([r['reshares'] / r['views'] * 1000 for r in w if r['reshares']]), 1),
    medianSecs=round(st.median([r['durationSeconds'] for r in w])), commentCta=sum('comment' in (r['caption'] or '').lower() for r in w),
    filtered=[dict(handle=ig[c]['username'], views=ig[c]['views'], why=OFF_WHY[c]) for c in OFF], viral=len(vids))
fm = {}
for v in vids:
    f = fm.setdefault(v['format'], dict(id=v['format'], n=0, views=0, ids=[]))
    f['n'] += 1; f['views'] += v['views']; f['ids'].append(v['id'])
dots = []
for h, c in cre.items():
    med = MED.get(h)
    for r in c.get('reels') or []:
        if not med or not r.get('plays') or r.get('likely_pinned'): continue
        d = rdays(r)
        if d <= 90: dots.append(dict(h=h, d=round(d, 1), x=round(r['plays'] / med, 2), v=r['plays']))
def recent(c):
    out = []
    for r in c.get('reels') or []:
        if r.get('plays') is None or r.get('likely_pinned'): continue
        out.append(dict(code=r.get('code'), plays=r['plays'], days=round(rdays(r), 1)))
    return sorted(out, key=lambda x: -x['days'])
CRE = {h: dict(name=c.get('name'), followers=c.get('followers'), posts=c.get('posts'), verified=c.get('verified'), bio=c.get('bio'), url=c.get('external_url'), email=c.get('public_email'), emailFrom=c.get('email_source'), pic=c.get('profile_pic_url'), usual=MED.get(h), n=c.get('reels_n'), recent=recent(c)) for h, c in cre.items()}
json.dump(dict(creators=CRE, videos=vids, space=space, formats=list(fm.values()), dots=dots), open('src/lib/feed.json', 'w'), indent=1)
print(len(vids), 'videos', len(dots), 'dots', space)
for f in fm.values(): print(f['id'], f['n'], f['views'])
for v in vids: print(f"{v['handle']:<20}{v['views']:>9} {v['days']:>5}d over={v['over']} {v['format']} rising={v['rising']}")
