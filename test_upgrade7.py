import unittest
from upgrade7 import home_patch,block_end
from pathlib import Path
class PatchTest(unittest.TestCase):
 def test_home(self):
  fixture='''@Composable fun HomeScreen() {
 val coroutineScope = rememberCoroutineScope()
 if (shouldShowLogInAlert) { AlertDialog(title={Text("Warning")}) }
 Box { Crossfade(loading) { loading ->
 if (homeData.isEmpty()) { OfflineErrorState(onRetry=onRefresh); return@Crossfade }
 LazyColumn { itemsIndexed(homeShelves, key = { _, item -> item.hashCode() }) { index, item -> Text("Song") }
 item { Column { ChartTitle(); Text("old chart") } }
 } } }
}'''
  result=home_patch(fixture)
  for wanted in ['Mahawi Chart','ListenTogetherDestination','Retry music feed','doneShowLogInAlert(true)','Open downloaded music']:
   self.assertIn(wanted,result)
  for removed in ['ChartTitle()','OfflineErrorState(','old chart','AlertDialog(title']:
   self.assertNotIn(removed,result)
  self.assertIn('Text("Song")',result)
 def test_preserve_strings(self):
  x='{ val a = "}"; /* { */ if (true) { x() } }'
  self.assertEqual(block_end(x,0),len(x))
 def test_companion(self):
  p=Path(__file__).parent/'patches/MahawiCompanion.java'
  s=p.read_text();self.assertNotIn('CheckBox check=',s);self.assertNotIn('Open official YouTube Music search',s);self.assertIn('MahawiPortrait.load',s)
if __name__=='__main__':unittest.main()
