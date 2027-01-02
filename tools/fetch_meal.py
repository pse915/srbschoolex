"""서라벌여자중학교 급식(나이스 교육정보 개방 포털) → components/explore/data/meal.json
열쇠: 환경변수 NEIS_KEY (GitHub 저장소 Settings → Secrets → Actions 에 NEIS_KEY 로 넣음).
열쇠가 없어도 동작하지만 하루 호출 수가 적게 제한된다. 오늘부터 14일치를 받는다.
방학처럼 급식이 없는 기간은 정상이다(빈 식단으로 저장, 처음 화면에서는 급식 칸을 숨김).
나이스에 잠깐 접속이 안 될 때도 전에 받은 식단을 그대로 두고 정상으로 끝낸다.
전에 받은 식단의 기간(14일)이 다 지나도록 한 번도 못 받았을 때만 실패로 알린다."""
import datetime, http.client, json, os, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / 'components/explore/data/meal.json'
ATPT, SCHOOL = 'R10', '8771121'   # 경상북도교육청, 서라벌여자중학교
DAYS = 14                          # 한 번에 받는 기간
WAITS = (20, 40)                   # 접속이 안 되면 20초, 40초 뒤에 다시 시도


class NeisDown(Exception):
    """나이스에 접속하지 못함(주소 찾기 실패, 시간 초과, 점검 화면 등)"""


def get_json(url):
    for wait in WAITS + (None,):
        try:
            return json.load(urllib.request.urlopen(url, timeout=30))
        except (OSError, http.client.HTTPException, ValueError) as e:
            why = '%s: %s' % (type(e).__name__, getattr(e, 'reason', '') or '응답을 읽지 못함')
            if wait is None:
                raise NeisDown(why)
            print('나이스 접속 실패(%s), %d초 뒤 다시 시도' % (why, wait))
            time.sleep(wait)


def still_valid(old, today):
    """전에 받은 식단의 기간이 아직 남아 있는가"""
    try:
        last = datetime.datetime.strptime(old['from'], '%Y%m%d').date()
    except (KeyError, TypeError, ValueError):
        return False
    return (today - last).days <= DAYS


def clean(dish):
    out = []
    for d in re.split(r'<br\s*/?>', dish or ''):
        d = re.sub(r'\([0-9.\s]*\)', '', d)          # 알레르기 번호 (5.6.10)
        d = re.sub(r'[ㅡ*#&@]+$', '', d.strip()).strip()
        if d:
            out.append(d)
    return out


def main():
    kst = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None) + datetime.timedelta(hours=9)
    a = kst.strftime('%Y%m%d'); b = (kst + datetime.timedelta(days=DAYS)).strftime('%Y%m%d')
    q = {'Type': 'json', 'pIndex': 1, 'pSize': 100, 'ATPT_OFCDC_SC_CODE': ATPT, 'SD_SCHUL_CODE': SCHOOL,
         'MLSV_FROM_YMD': a, 'MLSV_TO_YMD': b}
    if os.environ.get('NEIS_KEY'):
        q['KEY'] = os.environ['NEIS_KEY']
    url = 'https://open.neis.go.kr/hub/mealServiceDietInfo?' + urllib.parse.urlencode(q)
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    try:
        j = get_json(url)
    except NeisDown as e:
        if still_valid(old, kst.date()):
            print('::notice::나이스에 접속하지 못해 %s에 받은 급식을 그대로 둡니다 (%s)' % (old['from'], e)); return
        sys.exit('나이스에 %d일 넘게 접속하지 못했습니다 (%s)' % (DAYS, e))
    days = {}
    if 'mealServiceDietInfo' in j:
        for r in j['mealServiceDietInfo'][1]['row']:
            meal = {'1': 'breakfast', '2': 'lunch', '3': 'dinner'}.get(str(r['MMEAL_SC_CODE']), 'lunch')
            days.setdefault(r['MLSV_YMD'], {})[meal] = {'menu': clean(r['DDISH_NM']), 'kcal': r.get('CAL_INFO', '')}
    else:
        code = j.get('RESULT', {}).get('CODE')
        if code != 'INFO-200':           # INFO-200 = 자료 없음(방학 등)
            sys.exit('NEIS 오류: %s' % j)
    new = {'school': '서라벌여자중학교', 'from': a, 'days': days}
    if {k: v for k, v in old.items() if k != 'saved'} == new:
        print('변경 없음'); return
    new['saved'] = kst.strftime('%Y-%m-%d %H:%M')
    OUT.write_text(json.dumps(new, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('급식 %d일 저장' % len(days) if days else '앞으로 %d일 동안 급식 없음(방학·휴일) — 정상' % DAYS)


if __name__ == '__main__':
    main()
