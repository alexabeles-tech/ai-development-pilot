import unittest
from label import normalize_label

class LabelTests(unittest.TestCase):
    def test_normal(self):
        self.assertEqual(normalize_label('  Hello\t WORLD  '), 'hello world')
    def test_empty(self):
        self.assertEqual(normalize_label(' \n '), '')
    def test_unicode(self):
        self.assertEqual(normalize_label(' CAFÉ '), 'café')
    def test_type(self):
        for value in (None, 1, [], True):
            with self.subTest(value=value):
                with self.assertRaises(TypeError):
                    normalize_label(value)
