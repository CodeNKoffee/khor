// English and Arabic for the website. English is the page itself; Arabic replaces each block whose English
// matches a key below (so an English edit without a translation simply stays English, never breaks).
// The choice is remembered on this device, and ?lang=ar / ?lang=en set it from a link.

const AR = {
  // ----- shared -----
  'Khor – Dubai Creek Live Wallpaper': 'خور – خلفية خور دبي الحيّة',
  'Install': 'التثبيت', 'Privacy': 'الخصوصية', 'Terms': 'الشروط', 'Source': 'المصدر', 'Wiki': 'الويكي',
  'Back to the water': 'العودة إلى الماء', 'Report a bug': 'أبلغ عن خلل',
  'Khor is an independent community project, not affiliated with any government entity.': 'خور مشروع مجتمعي مستقل، غير تابع لأي جهة حكومية.',
  'Copied to clipboard': 'نُسخ إلى الحافظة',
  'Copy': 'نسخ', 'Copied': 'تم النسخ',
  'Copied to clipboard. Paste it into Terminal': 'نُسخ إلى الحافظة. الصقه في تطبيق Terminal',
  "Couldn't copy automatically": 'تعذّر النسخ تلقائياً',
  'The command is selected: press ⌘C to copy it.': 'الأمر محدَّد: اضغط ⌘C لنسخه.',
  'Downloading Khor.zip': 'جارٍ تنزيل Khor.zip',
  'When it finishes, open it from Downloads and drag Khor into Applications.': 'عند انتهائه، افتحه من التنزيلات واسحب خور إلى مجلد التطبيقات.',

  // ----- landing page -----
  'Khor – Dubai Creek Live Wallpaper for Mac': 'خور – خلفية خور دبي الحيّة لأجهزة ماك',
  'for the story': 'للحكاية',
  'Khor <span class="ar" lang="ar">خور</span> · Dubai Creek Live Wallpaper': 'خور · خلفية خور دبي الحيّة',
  'Recognition<b>not yet earned</b>': 'التقدير<b>لم نستحقه بعد</b>',
  'An empty badge, on purpose.': 'شارة فارغة، عن قصد.',
  "Khor is free, independent and open source. We hope to put it in front of the Government of Dubai and Dubai's tourism team, and to earn a place in the innovation ecosystem the UAE builds for its creators. Until then, this spot stays empty.":
    'خور مجانية ومستقلة ومفتوحة المصدر. نأمل أن نعرضها على حكومة دبي وفريق السياحة فيها، وأن نستحق مكاناً في منظومة الابتكار التي تبنيها الإمارات لمبدعيها. وحتى ذلك الحين، يبقى هذا المكان فارغاً.',
  "Khor isn't affiliated with, or endorsed by, any government entity. This slot shows an official mark only if we're given written permission to use it.":
    'خور غير تابعة لأي جهة حكومية ولا معتمدة منها. ولن يظهر هنا أي شعار رسمي إلا بإذن كتابي باستخدامه.',
  "Your desktop,<br><em>but it's Dubai.</em>": 'سطح مكتبك،<br><em>لكنه دبي.</em>',
  'The Gulf right under your icons, the skyline 4.5 km across the water, and fish that follow your cursor. It runs on your own Mac with no developer account and costs nothing.':
    'الخليج تحت أيقوناتك مباشرةً، والأفق على بُعد 4.5 كم عبر الماء، وأسماك تتبع المؤشر. تعمل على جهازك دون حساب مطوّر، ومجاناً تماماً.',
  "<strong>Real sky.</strong> Day and night follow real Dubai time, with the real moon phase and the day\'s weather.": '<strong>سماء حقيقية.</strong> الليل والنهار يتبعان توقيت دبي الحقيقي، مع طور القمر الحقيقي وطقس اليوم.',
  '<strong>It notices you.</strong> Cursor, clicks, apps, music, calls: the scene reacts to each.': '<strong>تلاحظك.</strong> المؤشر والنقرات والتطبيقات والموسيقى والمكالمات: يتفاعل المشهد مع كلٍّ منها.',
  '<strong>It celebrates.</strong> National Day, Flag Day, Ramadan, both Eids and New Year light it up.': '<strong>تحتفل.</strong> اليوم الوطني ويوم العلم ورمضان والعيدان ورأس السنة تضيئها.',
  '828 m': '828 م', 'Burj, true scale': 'برج خليفة بمقياسه الحقيقي', 'accounts or fees': 'حسابات أو رسوم', 'UAE occasions': 'مناسبات إماراتية',
  'Download for Mac': 'حمّلها لأجهزة ماك',
  '<kbd>Esc</kbd> back to the water': '<kbd>Esc</kbd> العودة إلى الماء',
  'Try these on the water: <kbd>⌃</kbd><kbd>⌥</kbd><kbd>F</kbd> feed, <kbd>m</kbd> music, <kbd>1</kbd> done, <kbd>4</kbd> long error, <kbd>n</kbd> night, <kbd>t</kbd> special days, <kbd>x</kbd> sound on/off, or just click.':
    'جرّب على الماء: <kbd>⌃</kbd><kbd>⌥</kbd><kbd>F</kbd> للإطعام، <kbd>m</kbd> موسيقى، <kbd>1</kbd> اكتمال، <kbd>4</kbd> خطأ طويل، <kbd>n</kbd> ليل، <kbd>t</kbd> المناسبات، <kbd>x</kbd> الصوت، أو انقر فقط.',
  '<b>Install guide</b><span>Step by step</span>': '<b>دليل التثبيت</b><span>خطوة بخطوة</span>',
  '<b>Wiki</b><span>How it works</span>': '<b>الويكي</b><span>كيف تعمل</span>',
  '<b>Source code</b><span>Open, MIT</span>': '<b>الشيفرة المصدرية</b><span>مفتوحة، MIT</span>',
  '<b>Privacy</b><span>Nothing collected</span>': '<b>الخصوصية</b><span>لا نجمع شيئاً</span>',
  '<b>Terms</b><span>Plain language</span>': '<b>الشروط</b><span>بلغة واضحة</span>',
  'Ready in a minute': 'جاهزة في دقيقة',
  '<b>Download</b> Khor.zip and open it from your Downloads.': '<b>حمّل</b> ملف Khor.zip وافتحه من مجلد التنزيلات.',
  '<b>Drag Khor</b> into your Applications folder, then open it.': '<b>اسحب خور</b> إلى مجلد التطبيقات، ثم افتحها.',
  "<b>First time only:</b> macOS says it can't verify the developer, because Khor is free and isn't sold through Apple. Go to <b>System Settings → Privacy &amp; Security</b>, scroll down, and click <b>Open Anyway</b>.":
    '<b>في المرة الأولى فقط:</b> يقول macOS إنه لا يستطيع التحقق من المطوّر، لأن خور مجانية ولا تُباع عبر Apple. افتح <b>إعدادات النظام ← الخصوصية والأمن</b>، ومرّر للأسفل، وانقر <b>فتح على أي حال</b>.',
  'Look for <b lang="ar">خور</b> in your <b>menu bar</b>. Dubai is now behind your icons.<span class="kbd-only"> Press <kbd>⌃</kbd><kbd>⌥</kbd><kbd>F</kbd> to feed the fish.</span>':
    'ابحث عن <b lang="ar">خور</b> في <b>شريط القوائم</b>. دبي الآن خلف أيقوناتك. اضغط <kbd>⌃</kbd><kbd>⌥</kbd><kbd>F</kbd> لإطعام الأسماك.',
  'Free. Needs a Mac with Apple silicon on macOS 14.4 or later. Each release is built by GitHub from the public source code, with a checksum and a build attestation you can verify.':
    'مجانية. تحتاج جهاز ماك بشريحة Apple ونظام macOS 14.4 أو أحدث. يبني GitHub كل إصدار من الشيفرة المصدرية العامة، مع بصمة تحقق وشهادة بناء يمكنك التأكد منهما.',
  'Download Khor.zip': 'حمّل Khor.zip', 'Step-by-step guide': 'الدليل خطوة بخطوة',

  // ----- install guide -----
  'Install Khor – Dubai Creek Live Wallpaper': 'ثبّت خور – خلفية خور دبي الحيّة',
  'Download and install': 'التنزيل والتثبيت', 'Start it again': 'تشغيلها من جديد', 'Build from source': 'البناء من المصدر',
  'Dev tools': 'أدوات التطوير', 'What it reads': 'ما تقرؤه', 'Stay safe': 'ابقَ آمناً', 'Uninstall': 'إزالة التثبيت',
  'Trust and compliance': 'الثقة والامتثال', 'Install guide': 'دليل التثبيت', 'Install Khor on your Mac': 'ثبّت خور على جهازك',

  // ----- desktop icons and the trailer window -----
  'Documents': 'المستندات', 'Projects': 'المشاريع', 'Notes': 'ملاحظات',
  'Khor trailer.mp4': 'عرض خور',
  'That was a taste.': 'هذه مجرد لمحة.',
  'The full tour, with the whole scene and its sound, plays the first time you open Khor on your Mac.': 'الجولة الكاملة، بمشهدها كله وأصواتها، تُعرض أول مرة تفتح فيها خور على جهاز ماك.',
  'Replay': 'إعادة',
  // ----- desktop windows -----
  'Privacy policy': 'سياسة الخصوصية', 'Terms of use': 'شروط الاستخدام',
  'Source code': 'الشيفرة المصدرية', 'User guide': 'دليل المستخدم', 'Changelog': 'سجل التغييرات', 'Latest release': 'أحدث إصدار',
  'Welcome to Khor': 'مرحباً بك في خور',
  'Khor (<span lang="ar">خور</span>) is a free, open-source live wallpaper for Mac, made by <a href="https://hatemsoliman.dev" rel="author">Hatem Soliman</a>.': 'خور (<span lang="ar">خور</span>) خلفية حيّة مجانية ومفتوحة المصدر لأجهزة ماك، من صنع <a href="https://hatemsoliman.dev" rel="author">حاتم سليمان</a>.',
  'Press <kbd>⌃</kbd><kbd>⌥</kbd><kbd>F</kbd> to feed the fish.': 'اضغط <kbd>⌃</kbd><kbd>⌥</kbd><kbd>F</kbd> لإطعام الأسماك.',
  '<kbd>m</kbd> music, <kbd>n</kbd> night, <kbd>t</kbd> special days, <kbd>x</kbd> sound on or off.': '<kbd>m</kbd> موسيقى، <kbd>n</kbd> ليل، <kbd>t</kbd> المناسبات، <kbd>x</kbd> تشغيل الصوت أو إيقافه.',
  "Nothing here is official: Khor isn't affiliated with any government entity.": 'لا شيء هنا رسمي: خور غير تابعة لأي جهة حكومية.',
  // ----- link bar and UAE laws -----
  'Khor <span lang="ar">خور</span> · by <a href="https://hatemsoliman.dev" rel="author">Hatem Soliman</a>': 'خور · من صنع <a href="https://hatemsoliman.dev" rel="author">حاتم سليمان</a>',
  'FAQ': 'أسئلة شائعة', 'UAE laws': 'قوانين الإمارات',
  'Visit Dubai ↗': 'زوروا دبي ↗',
  'UAE laws Khor follows': 'قوانين الإمارات التي تلتزم بها خور',
  'Law': 'القانون', 'What Khor does': 'ما تفعله خور',
  'Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data': 'المرسوم بقانون اتحادي رقم 45 لسنة 2021 بشأن حماية البيانات الشخصية',
  'Khor collects no personal data. Its only automatic network use is a weather check, at launch and every 20 minutes, that fetches Dubai\'s weather by Dubai\'s coordinates, and can be switched off. A version check runs only when you click Check for updates. What it reads on your Mac stays on your Mac.': 'لا تجمع خور أي بيانات شخصية. استخدامها التلقائي الوحيد للشبكة فحصٌ للطقس عند التشغيل وكل 20 دقيقة، يجلب طقس دبي بإحداثيات دبي ويمكن إيقافه. ولا يجري فحص الإصدار إلا عندما تضغط «Check for updates». ما تقرؤه على جهازك يبقى على جهازك.',
  'Federal Decree-Law No. 34 of 2021 on Combating Rumours and Cybercrimes': 'المرسوم بقانون اتحادي رقم 34 لسنة 2021 في شأن مكافحة الشائعات والجرائم الإلكترونية',
  'No offensive content ships with Khor, and the Terms ask that any sound clips you add respect religions, the UAE, its symbols and other people.': 'لا تأتي خور بأي محتوى مسيء، وتطلب الشروط أن تحترم أي مقاطع صوتية تضيفها الأديان والإمارات ورموزها والآخرين.',
  'Federal Decree-Law No. 38 of 2021 on Copyright and Neighbouring Rights': 'المرسوم بقانون اتحادي رقم 38 لسنة 2021 في شأن حقوق المؤلف والحقوق المجاورة',
  'The scene, the خور wordmark and the icons are original work. Libraries are used under their licences (Three.js is MIT), and the built-in sounds are synthesised from scratch for Khor.': 'المشهد وشعار «خور» الكتابي والأيقونات أعمال أصلية. وتُستخدم المكتبات وفق تراخيصها (Three.js بترخيص MIT)، والأصوات المدمجة مركّبة من الصفر خصيصاً لخور.',
  'Federal Decree-Law No. 36 of 2021 on Trademarks': 'المرسوم بقانون اتحادي رقم 36 لسنة 2021 في شأن العلامات التجارية',
  'Khor uses no official logos, emblems or marks. Landmarks appear only as part of the skyline, and any official mark would appear only with written permission.': 'لا تستخدم خور أي شعارات أو رموز أو علامات رسمية. تظهر المعالم جزءاً من الأفق فقط، ولن يظهر أي شعار رسمي إلا بإذن كتابي.',
  'Read the laws themselves on the official <a href="https://uaelegislation.gov.ae/" rel="noopener">UAE Legislation</a> portal.': 'اقرأ نصوص القوانين على البوابة الرسمية <a href="https://uaelegislation.gov.ae/" rel="noopener">للتشريعات الإماراتية</a>.',
  // ----- author and questions -----
  'Made by <a href="https://hatemsoliman.dev" rel="author">Hatem Soliman</a>, free and open source.': 'من صنع <a href="https://hatemsoliman.dev" rel="author">حاتم سليمان</a>، مجانية ومفتوحة المصدر.',
  '<b>FAQ</b><span>Quick answers</span>': '<b>أسئلة شائعة</b><span>إجابات سريعة</span>',
  'Khor is an independent community project by <a href="https://hatemsoliman.dev" rel="author">Hatem Soliman</a>, not affiliated with any government entity.':
    'خور مشروع مجتمعي مستقل من صنع <a href="https://hatemsoliman.dev" rel="author">حاتم سليمان</a>، غير تابع لأي جهة حكومية.',
  'Questions': 'أسئلة', 'Questions and answers': 'أسئلة وأجوبة',
  'What is Khor?': 'ما هي خور؟',
  'Khor (خور, Arabic for “creek”) is a free, open-source live 3D wallpaper for Mac. It puts the Dubai skyline across clear Gulf water behind your desktop icons, with fish that follow your cursor, a sky that follows Dubai\'s real sun and moon, and wildlife that reacts to your apps, music and dev tools.':
    'خور خلفية حيّة ثلاثية الأبعاد لأجهزة ماك، مجانية ومفتوحة المصدر. تضع أفق دبي عبر مياه الخليج الصافية خلف أيقونات سطح المكتب، مع أسماك تتبع المؤشر، وسماء تتبع شمس دبي وقمرها الحقيقيين، وحياة برية تتفاعل مع تطبيقاتك وموسيقاك وأدوات التطوير.',
  'Who made Khor?': 'من صنع خور؟',
  'Khor is made by <a href="https://hatemsoliman.dev">Hatem Soliman</a>, a full-stack and AI automation engineer in Cairo, who publishes it on GitHub as <a href="https://github.com/CodeNKoffee">CodeNKoffee</a>. It is an independent project, not affiliated with any government entity.':
    'صنعها <a href="https://hatemsoliman.dev">حاتم سليمان</a>، مهندس برمجيات متكاملة وأتمتة بالذكاء الاصطناعي في القاهرة، وينشرها على GitHub باسم <a href="https://github.com/CodeNKoffee">CodeNKoffee</a>. وهي مشروع مستقل غير تابع لأي جهة حكومية.',
  'Is Khor free?': 'هل خور مجانية؟',
  'Yes. Khor is free with no account, ads or in-app purchases, and its source code is MIT-licensed.': 'نعم. خور مجانية بلا حساب ولا إعلانات ولا مشتريات داخلية، وشيفرتها المصدرية مرخّصة بترخيص MIT.',
  'Which Macs does Khor run on?': 'على أي أجهزة ماك تعمل خور؟',
  'Macs with Apple silicon (M1 or later) on macOS 14.4 Sonoma or newer.': 'أجهزة ماك بشرائح Apple (‏M1 أو أحدث) بنظام macOS 14.4 Sonoma أو أحدث.',
  "Why does macOS say it can't verify the developer?": 'لماذا يقول macOS إنه لا يستطيع التحقق من المطوّر؟',
  "Khor isn't distributed through Apple's paid developer programme, so macOS asks you to approve it once: open System Settings → Privacy &amp; Security and click Open Anyway. Each download is built by GitHub from the public source, with a checksum and a build attestation you can verify.":
    'لا تُوزَّع خور عبر برنامج المطوّرين المدفوع من Apple، لذا يطلب منك macOS الموافقة عليها مرة واحدة: افتح إعدادات النظام ← الخصوصية والأمان وانقر «فتح على أي حال». كل تنزيل يبنيه GitHub من الشيفرة العامة، مع بصمة تحقق وشهادة بناء يمكنك التأكد منهما.',
  'Does Khor collect any data?': 'هل تجمع خور أي بيانات؟',
  'No. Khor has no accounts, analytics or tracking. Its only automatic network use is a weather check, at launch and every 20 minutes, that asks Open-Meteo for Dubai\'s weather using Dubai\'s coordinates, never yours, and you can switch it off in the menu. The only other request is a version check, sent only when you click Check for updates.': 'لا. ليس في خور حسابات ولا تحليلات ولا تتبّع. استخدامها التلقائي الوحيد للشبكة فحصٌ للطقس عند التشغيل وكل 20 دقيقة، يسأل Open-Meteo عن طقس دبي بإحداثيات دبي لا بإحداثياتك، ويمكنك إيقافه من القائمة. والطلب الآخر الوحيد فحصٌ للإصدار، لا يُرسل إلا عندما تضغط «Check for updates».',
  'How do I feed the fish?': 'كيف أُطعم الأسماك؟',
  'Move the cursor over the desktop and press Control-Option-F (⌃⌥F). Food drops where the cursor is, and the fish swim over.': 'حرّك المؤشر فوق سطح المكتب واضغط Control-Option-F ‏(⌃⌥F). يسقط الطعام حيث المؤشر، وتسبح الأسماك إليه.',
  'Can I try Khor without installing it?': 'هل يمكنني تجربة خور دون تثبيتها؟',
  'Yes. The <a href="./index.html">live demo</a> runs the same scene in your browser, and the <a href="./intro.html">intro</a> is a 45-second tour.':
    'نعم. <a href="./index.html">العرض الحي</a> يشغّل المشهد نفسه في متصفحك، و<a href="./intro.html">المقدمة</a> جولة مدتها 45 ثانية.',
  'Khor – Dubai Creek Live Wallpaper. Free, no account, about a minute. Download it, drag it into Applications, and approve it once.':
    'خور – خلفية خور دبي الحيّة. مجانية، بلا حساب، وفي دقيقة تقريباً. حمّلها، واسحبها إلى التطبيقات، ووافق عليها مرة واحدة.',
  'Download Khor for Mac': 'حمّل خور لأجهزة ماك',
  '<b>Free</b><span>No account, no ads</span>': '<b>مجانية</b><span>بلا حساب ولا إعلانات</span>',
  '<b>Apple silicon</b><span>M1 or later</span>': '<b>شريحة Apple</b><span>M1 أو أحدث</span>',
  '<b>macOS 14.4+</b><span>Sonoma and newer</span>': '<b>macOS 14.4+</b><span>Sonoma وما بعده</span>',
  '<b>No Terminal</b><span>Just drag and open</span>': '<b>بلا Terminal</b><span>اسحب وافتح فقط</span>',
  'Download Khor': 'نزّل خور',
  "Use the button above. The official download comes from Khor's GitHub releases, built by GitHub from the public source code.":
    'استخدم الزر أعلاه. التنزيل الرسمي يأتي من إصدارات خور على GitHub، ويبنيه GitHub من الشيفرة المصدرية العامة.',
  'Move it to Applications': 'انقلها إلى التطبيقات',
  'Open <b>Khor.zip</b> from your Downloads. Drag <b>Khor</b> into your <b>Applications</b> folder, then double-click it. Keeping it in Applications is what lets you find it again later in Launchpad and Spotlight.':
    'افتح <b>Khor.zip</b> من التنزيلات. اسحب <b>خور</b> إلى مجلد <b>التطبيقات</b>، ثم انقر عليها مرتين. وجودها في التطبيقات هو ما يتيح لك العثور عليها لاحقاً في Launchpad وSpotlight.',
  'Approve it once': 'وافق عليها مرة واحدة',
  'macOS shows "Khor Not Opened" because it can\'t verify the developer. Khor is free and isn\'t distributed through Apple\'s paid program. Click <b>Done</b>, then open <b>System Settings → Privacy &amp; Security</b>, scroll down to "Khor was blocked", and click <b>Open Anyway</b>. macOS may ask for your Mac password or Touch ID. That\'s macOS confirming your choice: Khor itself never asks for it.':
    'يعرض macOS رسالة «لم يتم فتح Khor» لأنه لا يستطيع التحقق من المطوّر؛ فخور مجانية ولا توزَّع عبر برنامج Apple المدفوع. انقر <b>تم</b>، ثم افتح <b>إعدادات النظام ← الخصوصية والأمن</b>، ومرّر إلى «تم حظر Khor»، وانقر <b>فتح على أي حال</b>. قد يطلب macOS كلمة سر جهازك أو Touch ID، وهذا تأكيد من macOS لاختيارك: خور نفسها لا تطلبها أبداً.',
  'Say hello to the fish': 'سلّم على الأسماك',
  'A 45-second intro plays first, a tour of the scene from dawn to night; <b>Skip intro</b> jumps to the end, where you can choose to start Khor with your Mac. The Khor icon, <b lang="ar">خور</b>, appears in your menu bar, and Dubai appears behind your desktop icons. Move the cursor over the desktop, and press <kbd>⌃</kbd> <kbd>⌥</kbd> <kbd>F</kbd> (Control-Option-F) to throw food to the fish wherever the cursor is.':
    'تبدأ بمقدمة مدتها 45 ثانية، جولة في المشهد من الفجر حتى الليل؛ و<b>تخطَّ</b> ينقلك إلى نهايتها، حيث يمكنك اختيار تشغيل خور مع جهازك. تظهر أيقونة <b lang="ar">خور</b> في شريط القوائم، وتظهر دبي خلف أيقونات سطح المكتب. حرّك المؤشر فوق سطح المكتب واضغط <kbd>⌃</kbd> <kbd>⌥</kbd> <kbd>F</kbd> (Control-Option-F) لرمي الطعام للأسماك حيث يكون المؤشر.',
  'Optional: music and login': 'اختياري: الموسيقى وبدء التشغيل',
  'Allow <b>System Audio Recording</b> when asked, so the fish dance to whatever your Mac plays. Khor measures loudness only, and records nothing. To start Khor with your Mac, choose <b>Open at login</b> from the Khor menu.':
    'اسمح بـ<b>تسجيل صوت النظام</b> عند الطلب، لترقص الأسماك على ما يشغّله جهازك. خور تقيس مستوى الصوت فقط ولا تسجّل شيئاً. ولتشغيلها مع جهازك، اختر <b>فتح عند تسجيل الدخول</b> من قائمة خور.',
  'Start it again after quitting': 'شغّلها من جديد بعد الإنهاء',
  'Khor has no Dock icon or window: it lives in the menu bar. If you chose <b>Quit Khor</b>, open it again like any app:':
    'ليس لخور أيقونة في Dock ولا نافذة: فهي تعيش في شريط القوائم. إن اخترت <b>إنهاء خور</b>، افتحها من جديد كأي تطبيق:',
  '<b>Launchpad</b><span>Find the Khor icon and click it.</span>': '<b>Launchpad</b><span>ابحث عن أيقونة خور وانقرها.</span>',
  '<b>Spotlight</b><span>Press <kbd>⌘</kbd> <kbd>Space</kbd>, type Khor, press <kbd>Return</kbd>.</span>': '<b>Spotlight</b><span>اضغط <kbd>⌘</kbd> <kbd>Space</kbd>، واكتب Khor، ثم <kbd>Return</kbd>.</span>',
  '<b>Finder</b><span>Open Applications and double-click Khor.</span>': '<b>Finder</b><span>افتح التطبيقات وانقر خور مرتين.</span>',
  "Choose <b>Open at login</b> in the Khor menu so Khor starts with your Mac. Opening Khor while it's already running shows its menu.":
    'اختر <b>فتح عند تسجيل الدخول</b> من قائمة خور لتبدأ مع جهازك. وفتح خور وهي تعمل يُظهر قائمتها.',
  'Build from source (for developers)': 'البناء من المصدر (للمطوّرين)',
  "Prefer to build it yourself? Apple's free command line tools include git and everything else you need. Run these in Terminal:":
    'تفضّل بناءها بنفسك؟ أدوات سطر الأوامر المجانية من Apple تتضمن git وكل ما تحتاجه. شغّل هذه الأوامر في Terminal:',
  'This installs Khor into Applications. An app you build yourself isn\'t quarantined, so there\'s no "Open Anyway" step.':
    'يثبّت هذا خور في التطبيقات. والتطبيق الذي تبنيه بنفسك لا يُحجَر، فلا حاجة لخطوة «فتح على أي حال».',
  'Connect your dev tools (optional)': 'اربط أدوات التطوير (اختياري)',
  'The fish can celebrate when Claude Code finishes, react to failed terminal commands, and send flamingos flying when you commit. This uses the source folder (see <a href="#source">Build from source</a>). From the <code>khor</code> folder, run:':
    'يمكن للأسماك أن تحتفل حين ينتهي Claude Code، وأن تتفاعل مع أوامر الطرفية الفاشلة، وأن تُطلق الفلامنغو حين تحفظ تغييراتك. يستخدم هذا مجلد المصدر (انظر <a href="#source">البناء من المصدر</a>). من مجلد <code>khor</code>، شغّل:',
  'It changes': 'ما يتغيّر', 'How': 'كيف', 'Backup': 'النسخة الاحتياطية',
  'Adds a small script that sends events': 'يضيف سكربتاً صغيراً يرسل الأحداث', "Not needed (it's a new file)": 'غير لازمة (ملف جديد)',
  "Adds two hooks, unless they're already there": 'يضيف خطّافين، إن لم يكونا موجودين', 'Appends a clearly marked block': 'يُلحق مقطعاً معلَّماً بوضوح',
  'The terminal hook sends only "error" or "success", never the command you typed.': 'خطّاف الطرفية يرسل «خطأ» أو «نجاح» فقط، ولا يرسل الأمر الذي كتبته أبداً.',
  'What it reads, and what it never reads': 'ما تقرؤه، وما لا تقرؤه أبداً',
  'Reads, on your Mac only': 'تقرأ، على جهازك فقط', 'Never': 'أبداً',
  'Cursor position, so the fish can follow': 'موضع المؤشر، لتتبعه الأسماك',
  'Desktop clicks (window positions only), to feed the fish': 'النقرات على سطح المكتب (مواضع النوافذ فقط)، لإطعام الأسماك',
  'The name of the app in front, for moods': 'اسم التطبيق الأمامي، لتغيير المزاج',
  'Whether the microphone is in use, not what it hears': 'هل الميكروفون قيد الاستخدام، لا ما يسمعه',
  "Loudness of your Mac's sound, if you allow beat sync": 'مستوى صوت جهازك، إن سمحت بمزامنة الإيقاع',
  'Keystrokes, window contents or titles': 'ضغطات المفاتيح، أو محتوى النوافذ وعناوينها',
  'The room through your microphone': 'ما يدور في الغرفة عبر الميكروفون',
  'Accounts, analytics or tracking': 'حسابات أو تحليلات أو تتبّع',
  'Cursor, app or audio data sent over the internet': 'بيانات المؤشر أو التطبيقات أو الصوت المُرسَلة عبر الإنترنت',
  'Recordings of any kind': 'تسجيلات من أي نوع',
  '<b>Download only from the official places:</b> this site, or the Releases page of <code>github.com/CodeNKoffee/khor</code>. Never run a <code>Khor.app</code> someone sends you by message or email.':
    '<b>نزّل من المصادر الرسمية فقط:</b> هذا الموقع، أو صفحة الإصدارات في <code>github.com/CodeNKoffee/khor</code>. لا تشغّل أبداً <code>Khor.app</code> يرسله إليك أحد عبر رسالة أو بريد.',
  '<b>Verify it, if you like.</b> Each release lists a SHA-256 checksum, and GitHub records an attestation that it was built from this repository. In Terminal: <code>gh attestation verify Khor.zip --repo CodeNKoffee/khor</code>.':
    '<b>تحقّق منها إن شئت.</b> كل إصدار يذكر بصمة SHA-256، ويسجّل GitHub شهادة بأنه بُني من هذا المستودع. في Terminal: <code>gh attestation verify Khor.zip --repo CodeNKoffee/khor</code>.',
  '<b>Your password is only for macOS.</b> macOS may ask for it once, when you click Open Anyway. Khor itself never asks.':
    '<b>كلمة السر لـmacOS فقط.</b> قد يطلبها macOS مرة واحدة حين تنقر «فتح على أي حال». خور نفسها لا تطلبها أبداً.',
  '<b>Only use sound clips you have the right to use</b> and that respect others.': '<b>لا تستخدم إلا مقاطع صوتية يحق لك استخدامها</b> وتحترم الآخرين.',
  'Choose <b>Quit Khor</b> from the Khor menu.': 'اختر <b>إنهاء خور</b> من قائمة خور.',
  'Drag <b>Khor</b> from Applications to the Bin.': 'اسحب <b>خور</b> من التطبيقات إلى سلة المهملات.',
  'Optional: delete <code>~/Library/Application Support/Khor</code> (your sounds and snapshots).': 'اختياري: احذف <code>~/Library/Application Support/Khor</code> (أصواتك ولقطاتك).',
  'If you built from source or connected dev tools, this removes everything, hooks included, and backs up each file it edits. Run it from the <code>khor</code> folder:':
    'إن بنيتها من المصدر أو ربطت أدوات التطوير، فهذا يزيل كل شيء بما فيه الخطّافات، ويحفظ نسخة احتياطية من كل ملف يعدّله. شغّله من مجلد <code>khor</code>:',
  "<b>Independent.</b> Khor is a community project. It isn't affiliated with or endorsed by the Government of Dubai, its tourism bodies or any government entity, and it uses none of their logos or marks.":
    '<b>مستقلة.</b> خور مشروع مجتمعي، غير تابع لحكومة دبي أو جهاتها السياحية أو أي جهة حكومية ولا معتمد منها، ولا يستخدم أياً من شعاراتها أو علاماتها.',
  '<b>Privacy by design.</b> It collects no personal data. Its only automatic network use is a weather check, at launch and every 20 minutes, that fetches Dubai\'s weather by Dubai\'s coordinates and can be switched off. A version check runs only when you click Check for updates. This is in line with the UAE Personal Data Protection Law (Federal Decree-Law No. 45 of 2021).':
    '<b>الخصوصية في التصميم.</b> لا تجمع أي بيانات شخصية. استخدامها التلقائي الوحيد للشبكة فحصٌ للطقس عند التشغيل وكل 20 دقيقة، يجلب طقس دبي بإحداثيات دبي ويمكن إيقافه. ولا يجري فحص الإصدار إلا عندما تضغط «Check for updates». وهذا يتوافق مع قانون حماية البيانات الشخصية في الإمارات (المرسوم بقانون اتحادي رقم 45 لسنة 2021).',
  '<b>Respectful.</b> National and religious days are celebrated with care. The UAE flag colours appear only on national days, and Commemoration Day is quiet.':
    '<b>محترمة.</b> نحتفي بالمناسبات الوطنية والدينية بعناية. ألوان علم الإمارات تظهر في المناسبات الوطنية فقط، ويوم الشهيد هادئ.',
  '<b>Open and checked.</b> The source is MIT-licensed. Every change runs automated checks before it can reach the protected main branch. Downloads are built by GitHub from that source, with a public build attestation.':
    '<b>مفتوحة ومُراجَعة.</b> الشيفرة مرخّصة بـMIT. كل تغيير يمر بفحوص آلية قبل أن يصل إلى الفرع الرئيسي المحمي. ويبني GitHub التنزيلات من تلك الشيفرة مع شهادة بناء علنية.',
  '<b>Report a problem privately</b> through <a href="https://github.com/CodeNKoffee/khor/security/advisories/new">GitHub security advisories</a>.':
    '<b>أبلغ عن مشكلة بشكل خاص</b> عبر <a href="https://github.com/CodeNKoffee/khor/security/advisories/new">تنبيهات الأمان في GitHub</a>.',
  "Read the full <a href=\"./privacy.html\">Privacy Policy</a> and <a href=\"./terms.html\">Terms of Use</a>. This describes how the project is built. It isn't legal advice.":
    'اقرأ <a href="./privacy.html">سياسة الخصوصية</a> و<a href="./terms.html">شروط الاستخدام</a> كاملتين. يصف هذا كيف بُني المشروع، وليس استشارة قانونية.',

  // ----- legal pages: navigation and headings (the binding text stays English; see the notice below) -----
  'Privacy Policy – Khor': 'سياسة الخصوصية – خور', 'Terms of Use – Khor': 'شروط الاستخدام – خور',
  'Privacy Policy': 'سياسة الخصوصية', 'Terms of Use': 'شروط الاستخدام',
};

const LEGAL_NOTICE = {
  privacy: `<b>بالعربية، باختصار:</b> تطبيق خور يعمل على جهازك فقط. لا حسابات، ولا تحليلات، ولا تتبّع، ولا يُرسَل شيء عبر الإنترنت.
    يقرأ موضع المؤشر واسم التطبيق الأمامي ومستوى الصوت (إن سمحت) لتحريك المشهد، ولا يقرأ ضغطات المفاتيح ولا يسجّل شيئاً.
    الموقع لا يستخدم ملفات تعريف الارتباط؛ ويحفظ متصفحك فقط اختيارك للغة وكتم الصوت. نلتزم بقانون حماية البيانات الشخصية في الإمارات
    (المرسوم بقانون اتحادي رقم 45 لسنة 2021). <span>النص الكامل أدناه بالإنجليزية، وهو النص المعتمد.</span>`,
  terms: `<b>بالعربية، باختصار:</b> خور مجانية ومفتوحة المصدر بترخيص MIT، وتُقدَّم «كما هي» دون ضمانات.
    استخدمها بما يحترم القانون والآخرين، ولا تستخدم إلا مقاطع صوتية يحق لك استخدامها. لا تقدّم نسخة معدّلة على أنها رسمية.
    خور مستقلة وغير تابعة لأي جهة حكومية ولا تستخدم شعاراتها. <span>النص الكامل أدناه بالإنجليزية، وهو النص المعتمد.</span>`,
};

const norm = (s) => s.replace(/\s+/g, ' ').trim();
const original = new WeakMap();
let lang = 'en';

/** The Arabic for a string when the page is in Arabic, else the string itself. */
export const t = (en) => (lang === 'ar' && AR[en]) || en;

/** Wraps runs of adjacent <kbd> keys in one left-to-right group, so a combo reads ⌃ ⌥ F in Arabic too. */
function groupKeys() {
  const done = new Set();
  for (const k of document.querySelectorAll('kbd')) {
    if (done.has(k) || k.closest('.keys')) continue;
    const run = [k], gaps = [];
    let pending = [];
    for (let n = k.nextSibling; n; n = n.nextSibling) {
      if (n.nodeType === 3 && !n.textContent.trim()) pending.push(n);
      else if (n.nodeType === 1 && n.tagName === 'KBD') { run.push(n); gaps.push(...pending); pending = []; }
      else break;
    }
    run.forEach((x) => done.add(x));
    if (run.length < 2) continue;
    const box = document.createElement('span');
    box.className = 'keys';
    k.before(box);
    box.append(...run);
    gaps.forEach((g) => g.remove());
  }
}

function apply(next) {
  lang = next;
  const ar = lang === 'ar';
  const root = document.documentElement;
  root.lang = lang;
  root.dir = ar ? 'rtl' : 'ltr';
  if (!original.has(root)) original.set(root, document.title);
  document.title = ar ? AR[norm(original.get(root))] || original.get(root) : original.get(root);
  for (const el of document.body.querySelectorAll('*')) {
    if (!el.isConnected || el.closest('pre, code, script, style, svg, .lang-switch, [data-no-i18n]')) continue;
    if (original.has(el)) { el.innerHTML = original.get(el); }
    if (!ar) continue;
    const key = norm(el.innerHTML);
    if (AR[key]) { original.set(el, el.innerHTML); el.innerHTML = AR[key]; }
  }
  if (ar) groupKeys();
  const page = document.body.dataset.legal;
  let notice = document.querySelector('.ar-notice');
  if (ar && page && LEGAL_NOTICE[page] && !notice) {
    notice = document.createElement('p');
    notice.className = 'ar-notice';
    notice.lang = 'ar'; notice.dir = 'rtl';
    notice.innerHTML = LEGAL_NOTICE[page];
    document.querySelector('main h1')?.after(notice);
  } else if (!ar && notice) notice.remove();
  for (const b of document.querySelectorAll('.lang-switch button')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  document.dispatchEvent(new CustomEvent('khor-lang', { detail: lang }));
}

function remember(next) {
  try { localStorage.setItem('khor-lang', next); } catch { /* private mode */ }
}

function choose(next) {
  remember(next);
  // a ?lang= in the address would override the choice on reload, so drop it (keeping everything else)
  const url = new URL(location.href);
  if (url.searchParams.has('lang')) { url.searchParams.delete('lang'); history.replaceState(history.state, '', url); }
  apply(next);
}

// the switcher: a small segmented pill, put wherever the page has a [data-lang-slot], else top right
const sw = document.createElement('div');
sw.className = 'lang-switch';
sw.setAttribute('role', 'group');
sw.setAttribute('aria-label', 'Language · اللغة');
sw.setAttribute('data-no-food', '');
sw.innerHTML = '<button type="button" data-lang="en" lang="en">EN</button><button type="button" data-lang="ar" lang="ar">عربي</button>';
sw.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) choose(b.dataset.lang); });
(document.querySelector('[data-lang-slot]') || document.body).appendChild(sw);

let saved = null;
try { saved = localStorage.getItem('khor-lang'); } catch { /* private mode */ }
const asked = new URLSearchParams(location.search).get('lang');
if (asked === 'ar' || asked === 'en') remember(asked); // a language link carries over to the other pages
apply(asked === 'ar' || asked === 'en' ? asked : saved || ((navigator.language || '').toLowerCase().startsWith('ar') ? 'ar' : 'en'));
