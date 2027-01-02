"""급식 받기: 방학(자료 없음)과 잠깐의 접속 실패는 정상, 오래 못 받으면 실패."""
import datetime as dt
import io
import json
import sys
import tempfile
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
import fetch_meal as fm  # noqa: E402

DOWN = urllib.error.URLError('Temporary failure in name resolution')


class MealTest(unittest.TestCase):
    def setUp(self):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.out = Path(d.name) / 'meal.json'
        self.today = (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=9)).date()

    def old(self, days_ago):
        o = {'from': (self.today - dt.timedelta(days=days_ago)).strftime('%Y%m%d'), 'days': {}}
        self.out.write_text(json.dumps(o), encoding='utf-8')
        return o

    def run_main(self, *replies):
        replies = [r if isinstance(r, Exception) else io.BytesIO(r.encode()) for r in replies]
        with mock.patch.object(fm, 'OUT', self.out), mock.patch.object(fm.time, 'sleep'), \
                mock.patch.object(fm.urllib.request, 'urlopen', side_effect=replies) as u:
            fm.main()
        return u.call_count

    def read(self):
        return json.loads(self.out.read_text(encoding='utf-8'))

    def test_vacation_is_normal(self):
        self.old(1)
        self.run_main('{"RESULT": {"CODE": "INFO-200"}}')
        self.assertEqual(self.read()['days'], {})
        self.assertEqual(self.read()['from'], self.today.strftime('%Y%m%d'))

    def test_retry_then_ok(self):
        self.assertEqual(self.run_main(DOWN, '{"RESULT": {"CODE": "INFO-200"}}'), 2)

    def test_short_outage_keeps_old(self):
        for bad in (DOWN, TimeoutError()):
            o = self.old(14)
            self.run_main(bad, bad, bad)
            self.assertEqual(self.read(), o)
        self.old(3)
        self.run_main('<html>점검</html>', '<html>', '<html>')

    def test_long_outage_fails(self):
        self.old(15)
        with self.assertRaises(SystemExit) as c:
            self.run_main(DOWN, DOWN, DOWN)
        self.assertNotIn(c.exception.code, (0, None))

    def test_bad_key_still_fails(self):
        self.old(1)
        with self.assertRaises(SystemExit):
            self.run_main('{"RESULT": {"CODE": "ERROR-290"}}')


if __name__ == '__main__':
    unittest.main()
