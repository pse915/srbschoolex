"""서라벌여자중학교 학사일정(나이스 SchoolSchedule) → components/explore/data/events.json
방학식·졸업식·입학식·개학식·목련제는 테마가 바뀌는 날(k), 체육대회 등은 처음 화면에 남은 날만 알리는 날(k 없음).
열쇠: 환경변수 NEIS_KEY. 열쇠가 없으면 한 번에 5줄만 받을 수 있어 며칠씩 나누어 받는다.
학교가 나이스에 새 학년도 일정을 올리면 다음 날 아침 저절로 들어온다."""
import datetime as dt
import json
import os
import re
import sys
import urllib.parse
from pathlib import Path

from fetch_meal import ATPT, SCHOOL, NeisDown, get_json

OUT = Path(__file__).resolve().parents[1] / 'components/explore/data/events.json'
NOTICE = re.compile(r'체육대회|체육한마당|운동회|수학여행|수련|체험학습|발표회|개교기념|종업식|공개의 날')


def rows(a, b, key):
    out, page, size = [], 1, 1000 if key else 5
    while True:
        q = {'Type': 'json', 'pIndex': page, 'pSize': size, 'ATPT_OFCDC_SC_CODE': ATPT, 'SD_SCHUL_CODE': SCHOOL,
             'AA_FROM_YMD': a.strftime('%Y%m%d'), 'AA_TO_YMD': b.strftime('%Y%m%d')}
        if key:
            q['KEY'] = key
        j = get_json('https://open.neis.go.kr/hub/SchoolSchedule?' + urllib.parse.urlencode(q))
        if 'SchoolSchedule' not in j:
            if j.get('RESULT', {}).get('CODE') == 'INFO-200':      # 자료 없음
                return out
            sys.exit('NEIS 오류: %s' % j.get('RESULT'))
        total = j['SchoolSchedule'][0]['head'][0]['list_total_count']
        out += [(r['AA_YMD'], r['EVENT_NM'].strip()) for r in j['SchoolSchedule'][1]['row']]
        if not key or len(out) >= total:
            return out
        page += 1


def parse(sched):
    """[(날짜, 행사 이름)] → [{d, k, n}]"""
    sched = sorted(set(sched))
    day = lambda s: dt.date(int(s[:4]), int(s[4:6]), int(s[6:]))
    found, last = {}, {}
    closing = [day(d) for d, n in sched if '방학식' in n]

    def add(d, k, n):
        e = found.setdefault((d, k), [])
        if n not in e:
            e.append(n)
    for d, n in sched:
        season = 'summer' if d[4:6] in ('06', '07', '08') else 'winter'
        if '졸업' in n:
            add(d, 'graduation', n)
        elif '입학식' in n or '개학' in n or '시업식' in n:
            add(d, 'opening', n)
        elif '방학식' in n:
            add(d, season, '여름방학식' if n == '방학식' and season == 'summer' else '겨울방학식' if n == '방학식' else n)
        elif re.search(r'(여름|겨울)\s*방학', n):
            # 방학식이 따로 적혀 있지 않으면 방학 첫날을 쓴다
            t, kind = day(d), 'summer' if '여름' in n else 'winter'
            if (kind not in last or (t - last[kind]).days > 20) and not any(0 <= (t - c).days <= 5 for c in closing):
                add(d, kind, n)
            last[kind] = t
        elif '목련제' in n or '축제' in n:
            add(d, 'festival', n)
        elif NOTICE.search(n):
            add(d, '', n)
    out = []
    for (d, k), names in sorted(found.items()):
        names.sort(key=lambda n: ('입학' not in n, n))
        e = {'d': d, 'n': '·'.join(names)}
        if k:
            e['k'] = k
        out.append(e)
    return out


def main():
    kst = dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) + dt.timedelta(hours=9)
    key, today = os.environ.get('NEIS_KEY'), kst.date()
    a, end, sched = today - dt.timedelta(days=45), today + dt.timedelta(days=400), []
    step = 450 if key else 3
    while a <= end:
        b = min(end, a + dt.timedelta(days=step - 1))
        sched += rows(a, b, key)
        a = b + dt.timedelta(days=1)
    if not sched:
        print('받은 일정이 없어 전에 받은 것을 그대로 둡니다')
        return
    # 맨 앞이 방학 한가운데면 '방학 첫날'로 잘못 세지 않도록 최근 15일만 남긴다
    lo = (today - dt.timedelta(days=15)).strftime('%Y%m%d')
    new = {'school': '서라벌여자중학교', 'days': [e for e in parse(sched) if e['d'] >= lo]}
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    if {k: v for k, v in old.items() if k != 'saved'} == new:
        print('변경 없음')
        return
    new['saved'] = kst.strftime('%Y-%m-%d %H:%M')
    OUT.write_text(json.dumps(new, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('학사일정 %d건 저장' % len(new['days']))


if __name__ == '__main__':
    try:
        main()
    except NeisDown as e:
        print('::notice::나이스에 접속하지 못해 전에 받은 학사일정을 그대로 둡니다 (%s)' % e)
