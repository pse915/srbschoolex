"""나이스 학사일정 → 테마 날짜 (2026학년도 실제 일정 모양)."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
import fetch_events as F  # noqa: E402


class Events(unittest.TestCase):
    def test_parse(self):
        s = [('20260303', '개학식'), ('20260303', '입학식'), ('20260701', '1학기 기말고사'), ('20260721', '방학식'), ('20260722', '여름방학'), ('20260723', '여름방학'),
             ('20260812', '개학식'), ('20261224', '목련제'), ('20261225', '성탄절'), ('20261230', '종업식'), ('20261230', '졸업식')]
        s += [('202701%02d' % d, '겨울방학') for d in range(1, 32)]
        got = [(e['d'], e.get('k'), e['n']) for e in F.parse(s)]
        self.assertEqual(got, [('20260303', 'opening', '입학식·개학식'), ('20260721', 'summer', '여름방학식'), ('20260812', 'opening', '개학식'), ('20261224', 'festival', '목련제'),
                               ('20261230', None, '종업식'), ('20261230', 'graduation', '졸업식'), ('20270101', 'winter', '겨울방학')])


if __name__ == '__main__':
    unittest.main()
