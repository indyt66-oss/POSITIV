import unittest
from youtube_collector import seconds
class DurationTests(unittest.TestCase):
    def test_seconds(self):
        for value,expected in [('PT59S',59),('PT1M',60),('PT1H2M3S',3723),('PT0S',0),('invalid',0)]:
            self.assertEqual(seconds(value),expected)
if __name__=='__main__':unittest.main()
