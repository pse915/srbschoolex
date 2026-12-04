"""서라벌여자중학교 급식(나이스 교육정보 개방 포털) → components/explore/data/meal.json
열쇠: 환경변수 NEIS_KEY (GitHub 저장소 Settings → Secrets → Actions 에 NEIS_KEY 로 넣음).
열쇠가 없어도 동작하지만 하루 호출 수가 적게 제한된다. 오늘부터 14일치를 받는다."""
import datetime, json, os, re, sys, urllib.parse, urllib.request
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / 'components/explore/data/meal.json'
ATPT, SCHOOL = 'R10', '8771121'   # 경상북도교육청, 서라벌여자중학교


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
    a = kst.strftime('%Y%m%d'); b = (kst + datetime.timedelta(days=14)).strftime('%Y%m%d')
    q = {'Type': 'json', 'pIndex': 1, 'pSize': 100, 'ATPT_OFCDC_SC_CODE': ATPT, 'SD_SCHUL_CODE': SCHOOL,
         'MLSV_FROM_YMD': a, 'MLSV_TO_YMD': b}
    if os.environ.get('NEIS_KEY'):
        q['KEY'] = os.environ['NEIS_KEY']
    url = 'https://open.neis.go.kr/hub/mealServiceDietInfo?' + urllib.parse.urlencode(q)
    j = json.load(urllib.request.urlopen(url, timeout=30))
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
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    if {k: v for k, v in old.items() if k != 'saved'} == new:
        print('변경 없음'); return
    new['saved'] = kst.strftime('%Y-%m-%d %H:%M')
    OUT.write_text(json.dumps(new, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('급식 %d일 저장' % len(days))


if __name__ == '__main__':
    main()
