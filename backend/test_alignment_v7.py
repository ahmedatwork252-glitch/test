import unittest
from alignment_v7 import validated_line

class AlignmentValidationTest(unittest.TestCase):
    def test_valid(self):
        line={"start":1,"end":3,"text":"Hello world"}
        words=[{"word":"Hello","start":1.1,"end":1.6,"score":.9},{"word":"world","start":2,"end":2.7,"score":.8}]
        self.assertEqual(len(validated_line(line,words)["words"]),2)
    def test_uncertain(self):
        line={"start":1,"end":3,"text":"Hello world"}
        for words in ([],[{"word":"Hello","start":1.1,"end":1.6,"score":.9}],
                      [{"word":"Hello","start":1.1,"end":1.6,"score":.9},{"word":"world","start":2,"end":2.7,"score":.1}],
                      [{"word":"Hello","start":1.1,"end":1.6,"score":.9},{"word":"different","start":2,"end":2.7,"score":.8}]):
            self.assertEqual(validated_line(line,words)["words"],[])
if __name__=="__main__":unittest.main()
