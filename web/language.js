const labels={
 Home:'الرئيسية',Search:'بحث',Library:'المكتبة',Profile:'الحساب','Your library':'مكتبتك',
 'A little music for today':'موسيقى ليومك','Choose a mood':'اختر مزاجك',All:'الكل',Music:'موسيقى',
 Playlists:'قوائم التشغيل',Artists:'الفنانون',Albums:'الألبومات',Songs:'الأغاني','Liked songs':'الأغاني المفضلة',
 'Listening history':'سجل الاستماع','Now playing':'قيد التشغيل','New playlist':'قائمة جديدة',
 'Local Music':'موسيقى محلية','Import audio':'استيراد صوت','Offline music':'موسيقى دون اتصال',
 'From the studio':'من الاستوديو',Featured:'مختارات','Recently played':'آخر ما استمعت إليه',
 'Made for you':'صُممت لك','Trending now':'الرائج الآن','Profile & settings':'الحساب والإعدادات',
 Playback:'التشغيل','AI settings':'إعدادات الذكاء الاصطناعي','Shared music':'الموسيقى المشتركة','Daylight mode':'الوضع النهاري','Daylight':'نهاري','Use dark mode':'الوضع الداكن','Find a setting':'ابحث في الإعدادات','Home highlights':'مختارات الرئيسية','Storage & devices':'التخزين والأجهزة','Voice & greetings':'الصوت والترحيب','Gemini API key':'مفتاح Gemini API','Save AI settings':'حفظ إعدادات الذكاء الاصطناعي','Test saved connection':'اختبار الاتصال','Preferences & privacy':'التفضيلات والخصوصية','Listening':'الاستماع','Listen Together':'استمعوا معًا','Music preferences':'تفضيلات الموسيقى',
 'Reduce motion':'تقليل الحركة','Enable motion':'تفعيل الحركة',Speed:'السرعة','Crossfade (seconds)':'تداخل الأغاني بالثواني',
 'Sleep timer (minutes)':'مؤقت النوم بالدقائق','Sign in':'تسجيل الدخول','Sign out':'تسجيل الخروج',
 'Upload song':'رفع أغنية','Save song':'حفظ الأغنية','Owner password':'كلمة مرور المالك',
 Lyrics:'الكلمات',Queue:'قائمة الانتظار',Play:'تشغيل',Pause:'إيقاف مؤقت',Next:'التالي',Previous:'السابق',
 'Join room':'انضم إلى الغرفة','Create room':'أنشئ غرفة','End room':'إنهاء الغرفة','Leave room':'مغادرة الغرفة',
 'Backup & restore':'النسخ الاحتياطي والاستعادة','Your playlists':'قوائمك',Skip:'تخطّ',Continue:'متابعة'
}
export function language(read){
 document.body.classList.toggle('reduce',read('reduce',false))
 if(!read('arabic',false))return
 document.documentElement.lang='ar';document.documentElement.dir='rtl'
 const translate=node=>{
  if(node.nodeType===3){
   const key=node.data.trim()
   if(Object.hasOwn(labels,key)&&!node.parentElement.closest('.tile,.trackrow,.line,#messages,.player-track-heading,#miniMeta,.verse-stage,.bulletin,.plain-lyric-text,.banner-copy,option'))node.data=labels[key]
  }else if(node.nodeType===1){
   for(const k of ['aria-label','placeholder'])if(Object.hasOwn(labels,node.getAttribute(k)))node.setAttribute(k,labels[node.getAttribute(k)])
   node.childNodes.forEach(translate)
  }
 }
 translate(document.body)
 new MutationObserver(rows=>rows.forEach(r=>r.addedNodes.forEach(n=>{if(n.isConnected)translate(n)}))).observe(document.body,{subtree:true,childList:true})
}
Object.assign(labels,{
 'Welcome to MahawiPlay':'مرحبًا بك في MahawiPlay','Your music. Your mood. Your Mahawi.':'موسيقاك على مزاجك مع مهاوي.',
 'Your languages':'لغاتك','Your favorite genres':'أنواع الموسيقى المفضلة لديك','Your favorite artists':'فنانوك المفضلون',
 'Meet TULIP':'تعرّف على TULIP',Song:'الأغنية',Singer:'المغني','Song title':'عنوان الأغنية','Singer or artist':'اسم الفنان','Play song':'تشغيل الأغنية','Watch here':'شاهد هنا','Ask TULIP…':'اسأل TULIP…','Song search':'البحث عن أغنية','Good morning.':'صباح الخير','Good afternoon.':'طاب يومك','Good evening.':'مساء الخير',
 'Daily mix':'مزيج اليوم',Memories:'ذكرياتي',Appearance:'المظهر','Sound studio':'استوديو الصوت',
 'Music letter':'رسالة موسيقية','Choose a song':'اختر أغنية','Nothing playing':'لا توجد أغنية قيد التشغيل','Pick a song':'اختر أغنية',
 'Your music will appear here.':'ستظهر موسيقاك هنا.','Start your collection':'ابدأ مجموعتك',
 'Import music from this device or add songs for everyone in your studio.':'استورد الموسيقى من هذا الجهاز أو أضف أغاني للجميع في الاستوديو.',
 'Open studio':'افتح الاستوديو','Open web dashboard and rooms':'افتح لوحة التحكم والغرف','Import local audio':'استيراد ملف صوتي',
 'Refresh music':'تحديث الموسيقى','Refresh storage':'تحديث التخزين','Search songs, artists or playlists':'ابحث عن أغنية أو فنان أو قائمة تشغيل',
 'Search music, artists, playlists…':'ابحث عن الموسيقى والفنانين والقوائم…','Search your library':'ابحث في مكتبتك',
 'Search music':'البحث عن الموسيقى','Browse all':'تصفّح الكل','Recent searches':'عمليات البحث الأخيرة','Top result':'أفضل نتيجة',
 'No results to display.':'لا توجد نتائج.','No matching tracks available.':'لا توجد أغانٍ مطابقة.','Popular artists':'فنانون مشهورون',
 'Trending now':'الرائج الآن','Discover artists':'اكتشف فنانين','Explore playlists':'استكشف قوائم التشغيل','Based on your listening':'بناءً على استماعك',
 'New playlist':'قائمة تشغيل جديدة','Create playlist':'إنشاء قائمة تشغيل','Create a playlist':'إنشاء قائمة تشغيل','Playlist name':'اسم القائمة',
 'Play queue':'قائمة التشغيل الحالية','Add to queue':'إضافة إلى قائمة الانتظار','Play next':'تشغيل تاليًا','View lyrics':'عرض الكلمات',
 'Add to liked songs':'إضافة إلى المفضلة','Remove from liked songs':'إزالة من المفضلة','Save offline':'حفظ دون اتصال','Delete offline copy':'حذف النسخة المحفوظة',
 'Edit playlist':'تعديل القائمة','Save name':'حفظ الاسم','Hide from recommendations':'إخفاء من التوصيات','See all ›':'عرض الكل','‹ Back':'رجوع',
 'Invite a friend':'دعوة صديق','Copy link':'نسخ الرابط','Display name':'الاسم المعروض','Room code':'رمز الغرفة',
 'Suggest song':'اقترح أغنية','Play for everyone':'تشغيل للجميع','Send message':'إرسال رسالة','Message the room':'اكتب رسالة للغرفة',
 'Save Our Playlist':'حفظ قائمتنا','Undo vote':'إلغاء التصويت','Remove song':'إزالة الأغنية','Block for room':'حظر في الغرفة',
 'Manage room':'إدارة الغرفة','Resume room':'متابعة الغرفة','Listen together':'استمعوا معًا','Room ended or membership expired.':'انتهت الغرفة أو صلاحية العضوية.',
 Vote:'تصويت',Remove:'إزالة',Create:'إنشاء',Clear:'مسح',Saved:'محفوظ',Identify:'تعرّف على الأغنية',
 'Main navigation':'القائمة الرئيسية','Track options':'خيارات الأغنية','Your liked music':'أغانيك المفضلة',Settings:'الإعدادات',
 'Music encyclopedia':'موسوعة الموسيقى','Saved preferences & privacy':'التفضيلات والخصوصية','System status':'حالة النظام',
 'Favorite artists':'الفنانون المفضلون','Mahawi settings':'إعدادات مهاوي','Find a Song':'العثور على أغنية','Generate playlist':'إنشاء قائمة تلقائية',
 'Search saved lyrics':'البحث في الكلمات المحفوظة','Find by lyrics':'البحث بالكلمات','Enter a lyric phrase':'أدخل عبارة من الأغنية',
 'Lyrics workshop':'محرر الكلمات','Play / pause':'تشغيل أو إيقاف مؤقت','Mark now & advance':'سجّل الوقت وانتقل للسطر التالي',
 'Save timing & translation':'حفظ التوقيت والترجمة','Save selected line as a card':'حفظ السطر المحدد كبطاقة','One translated line per original line':'أدخل سطرًا مترجمًا لكل سطر أصلي',
 'Lyrics settings':'إعدادات الكلمات','Import lyrics':'استيراد الكلمات','Save lyrics':'حفظ الكلمات','Text size':'حجم النص','Timing (ms)':'التوقيت بالمللي ثانية',
 'Share studio play counts':'مشاركة إحصاءات التشغيل مع الاستوديو','Stop sharing studio play counts':'إيقاف مشاركة إحصاءات التشغيل',
 'Home sections':'أقسام الرئيسية',Plum:'برقوقي',Petal:'وردي',Midnight:'منتصف الليل',Mood:'المزاج',Artwork:'صورة الألبوم',
 'Midnight & sleep timer':'الوضع الليلي ومؤقت النوم','Time capsule':'ذكريات قديمة','Enable equalizer':'تفعيل معادل الصوت','Auto volume':'ضبط الصوت تلقائيًا',
 'Bass boost':'تعزيز الجهير','Reset bands':'إعادة ضبط الترددات','Return to direct playback':'العودة إلى التشغيل المباشر',
 'Bulk upload':'رفع عدة أغانٍ','Manage artists':'إدارة الفنانين','Home announcement':'إعلان الصفحة الرئيسية','Update banner':'تحديث الإعلان',
 'Start upload':'بدء الرفع','Studio activity':'نشاط الاستوديو','Set artwork':'تعيين الغلاف','Remove artwork':'حذف الغلاف',
 'I authorize offline copies':'أسمح بحفظ نسخ دون اتصال','I have permission to share this recording':'لدي إذن بمشاركة هذا التسجيل',
 'I have permission to use these translations and share selected lyrics.':'لدي إذن باستخدام هذه الترجمات ومشاركة الكلمات المحددة.',
 'I can share all selected files':'لدي إذن بمشاركة كل الملفات المحددة','Artist for all tracks':'الفنان لجميع الأغاني',
 title:'العنوان',artist:'الفنان',album:'الألبوم',genre:'النوع',license:'الترخيص',Album:'الألبوم',License:'الترخيص',
 'Export library':'تصدير المكتبة','Choose audio output':'اختر مخرج الصوت','Audio output':'مخرج الصوت',Volume:'مستوى الصوت',
 Shuffle:'تشغيل عشوائي',Repeat:'تكرار',Share:'مشاركة',Jump:'انتقال',Blur:'ضبابية',Devices:'الأجهزة',Back:'رجوع'
})
