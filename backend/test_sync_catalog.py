"""Unit tests of importer normalization, not a live API test."""
import unittest
from sync_catalog import normalized
A="00000000-0000-4000-8000-000000000001"
B="00000000-0000-4000-8000-000000000002"
T="00000000-0000-4000-8000-000000000003"
class CatalogTests(unittest.TestCase):
    def test_dedup_and_validate(self):
        artists=[{"artist_mbid":A,"artist_name":"Fixture"},{"artist_mbid":A,"artist_name":"Fixture"},{"artist_mbid":None,"artist_name":"Unmapped"}]
        songs=[{"recording_mbid":T,"track_name":"Fixture song","artist_mbids":[A],"artist_name":"Fixture"},{"recording_mbid":T,"track_name":"Fixture song","artist_mbids":[A]},{"recording_mbid":"bad","track_name":"Invalid"}]
        a,t,l=normalized(artists,songs)
        self.assertEqual(len(a),1);self.assertEqual(len(t),1);self.assertEqual(l,[(T,A,0)])
    def test_multi_artist_does_not_invent_name(self):
        a,t,l=normalized([], [{"recording_mbid":T,"track_name":"Fixture","artist_mbids":[A,B],"artist_name":"Combined"}])
        self.assertEqual(a,[]);self.assertEqual(len(t),1);self.assertEqual(len(l),2)
if __name__=="__main__":unittest.main()
