'use strict';
/* Customer page copy in Thai and English. Thai is the default and matches the
   server HTML, so search engines keep indexing the Thai page. Card names and
   the tagline come from Google Sheets and are intentionally not translated. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MWI18n = api;
})(typeof self !== 'undefined' ? self : this, function (root) {
  const messages = {
    th: {
      'meta.title': 'รับทำการ์ดแต่งงานออนไลน์ โปรโมชั่นประจำเดือน | MOBILE WEDDING INVITATION',
      'meta.description': 'รับทำการ์ดแต่งงานออนไลน์ (E-wedding card) ลิงก์เดียวจบ ครบทั้งคำเชิญ กำหนดการ แผนที่ นับถอยหลัง RSVP และแกลเลอรีภาพ แพ็กเกจเดียว พร้อมโปรโมชั่นประจำเดือน ดูราคาล่าสุดบนเว็บไซต์ ปรึกษาทาง LINE',
      'skip.collection': 'ข้ามไปยังคอลเลกชัน',
      'nav.main': 'เมนูหลัก',
      'nav.mobile': 'เมนูมือถือ',
      'nav.open': 'เปิดเมนูหลัก',
      'nav.menu': 'เมนู ☰',
      'nav.pricing': 'ราคา',
      'nav.order': 'วิธีสั่งซื้อ',
      'nav.story': 'เรื่องราวของเรา',
      'nav.collection': 'ผลงาน',
      'nav.contact': 'ติดต่อ',
      'nav.games': 'เกมครบรอบ',
      'nav.reviews': 'รีวิว',
      'hero.statsLabel': 'ผลงานโดยสรุป',
      'hero.statWorks': 'ผลงานที่ใช้จริง',
      'hero.statViews': 'ครั้งที่เข้าชมเว็บไซต์',
      'hero.statReviews': 'เสียงตอบรับจริง',
      'games.title': 'มากกว่าการ์ดแต่งงาน<br><span class="serif-em">เกมวันครบรอบ</span> ที่เปิดเล่นได้จริง',
      'games.intro': 'เปลี่ยนเรื่องราวของคุณสองคนให้เป็นเกมเล็ก ๆ ในลิงก์เดียว ส่งให้แฟนเปิดในวันครบรอบ แล้วค่อย ๆ ย้อนดูความทรงจำไปด้วยกัน',
      'games.point1': 'เก็บดาวทีละดวง แต่ละดวงคือรูปและเรื่องราวหนึ่งช่วงของคุณ',
      'games.point2': 'ควิซแฟนพันธุ์แท้ ทายเรื่องของเราสองคน',
      'games.point3': 'เพลง คลิป และเซอร์ไพรส์ตอนจบ ปรับให้เป็นของคุณได้ทั้งหมด',
      'games.cta': 'อยากได้เกมแบบนี้ ทัก LINE',
      'games.open': 'ดูตัวอย่าง',
      'games.shots': 'ภาพหน้าจอของ {title}',
      'games.label': 'เกมวันครบรอบ',
      'reviews.title': 'เสียงตอบรับจริง<br>หลังการ์ดถึงมือแขก',
      'reviews.note': 'ภาพแคปจากแชตจริงของลูกค้า แตะที่ภาพเพื่อดูขนาดเต็ม',
      'reviews.alt': 'ภาพแคปแชตจาก {name}',
      'detail.want': 'อยากได้แบบนี้ ทัก LINE',
      'detail.shot': 'ภาพหน้าจอ {n} ของ {title}',
      'header.cta': 'คุยกันทาง LINE ↗',
      'prefs.title': 'การแสดงผล',
      'prefs.language': 'เลือกภาษา',
      'theme.toDark': 'เปลี่ยนเป็นธีมมืด',
      'theme.toLight': 'เปลี่ยนเป็นธีมสว่าง',
      'hero.art': 'ตัวอย่างการ์ดแต่งงานออนไลน์',
      'hero.subtitle': 'ผลงานการ์ดแต่งงานออนไลน์ ที่คู่รักใช้จริง',
      'hero.description': 'ทุกแบบในหน้านี้คือเว็บไซต์ที่ส่งถึงแขกจริง <br>ลองเปิดดู กดเล่น แล้วเลือกสไตล์ที่ใช่ <br>เราทำให้เป็นเรื่องราวของคุณ ส่งต่อได้ด้วยลิงก์เดียว',
      'hero.cta': 'ดูผลงานทั้งหมด',
      'hero.learn': 'ดูราคาและสิ่งที่ได้',
      'hero.from': 'เริ่มต้นเรื่องราวของคุณ ในราคา',
      'price.before': '',
      'price.after': 'บาท',
      'pricing.title': 'ทุกเรื่องของวันสำคัญ<br>อยู่ด้วยกันใน<span class="serif-em">ลิงก์เดียว</span>',
      'pricing.intro': 'ไม่ใช่แค่ภาพคำเชิญ แต่เป็นพื้นที่เล็ก ๆ<br>ให้แขกได้รู้จักเรื่องราว และเตรียมตัวมาฉลองไปกับคุณ',
      'pricing.package': 'แพ็กเกจการ์ดแต่งงานออนไลน์',
      'pricing.packageNote': 'หนึ่งแพ็กเกจ สำหรับเรื่องราวที่เป็นคุณ',
      'pricing.cta': 'เริ่มคุยเรื่องการ์ดของเรา',
      'features.title': 'ใส่ความเป็นคุณได้ในทุกส่วน',
      'features.1': 'คำเชิญร่วมงาน',
      'features.2': 'บันทึกวันลงปฏิทิน',
      'features.3': 'กำหนดการงาน',
      'features.4': 'แผนที่สถานที่จัดงาน',
      'features.5': 'เรื่องราวบ่าวสาว',
      'features.6': 'นับถอยหลังวันสำคัญ',
      'features.7': 'ตอบรับเข้าร่วมงาน',
      'features.8': 'วิดีโอของเรา',
      'features.9': 'สมุดอวยพรออนไลน์',
      'features.10': 'แกลเลอรีภาพถ่าย',
      'features.note': 'รายละเอียดที่ต้องการในแต่ละส่วน คุยและปรับให้เข้ากับงานของคุณทาง LINE ได้เลยนะ<br>รายการนี้คือส่วนประกอบของบริการ ส่วนเว็บไซต์ตัวอย่างแต่ละแบบอาจแสดงรายละเอียดแตกต่างกัน',
      'order.title': 'เริ่มง่าย ๆ เหมือนคุยกับเพื่อน',
      'order.step1.title': 'เลือกแบบที่ชอบ',
      'order.step1.text': 'เลือกแบบการ์ดที่ถูกใจ หรือส่งไอเดียที่มีในใจมาคุยกัน',
      'order.step1.link': 'ดูแบบการ์ด',
      'order.step2.title': 'เล่าเรื่องของคุณให้เราฟัง',
      'order.step2.text': 'แจ้งรายละเอียดบ่าวสาว และทุกเรื่องราวที่อยากใส่ใน E-wedding card',
      'order.step2.link': 'ส่งรายละเอียดทาง LINE',
      'order.step3.title': 'พร้อมส่งความสุข',
      'order.step3.text': 'เมื่อการ์ดเป็นแบบที่คุณตั้งใจ ก็พร้อมส่งลิงก์คำเชิญให้คนที่คุณรัก',
      'story.lead': 'จากงานแต่งของเรา<br>สู่คำเชิญในวันสำคัญของคุณ',
      'story.p1': 'เราเรียนจบวิศวกรรมคอมพิวเตอร์ แต่จุดเริ่มต้นของการ์ดนี้ไม่ได้มาจากโจทย์ในห้องเรียนหรอกนะ มันมาจาก<strong>งานแต่งของเราเอง</strong> ตอนที่ต้องส่งการ์ดให้คนที่อยู่ไกล เราถึงรู้ว่าการส่งคำเชิญไปให้ถึงทุกคน ไม่ง่ายอย่างที่คิด',
      'story.p2': 'จะส่งเป็นรูปภาพก็รู้สึกว่ายังเล่าได้ไม่หมด ทั้งเรื่องของเรา กำหนดการ สถานที่ และรูปที่อยากแบ่งปัน เลยลองทำคำเชิญออนไลน์ขึ้นมา ให้<strong>ทุกเรื่องที่อยากบอก อยู่ในลิงก์เดียวกัน</strong> แขกจะอยู่ใกล้หรือไกล ก็เปิดดูและรู้สึกเป็นส่วนหนึ่งของวันนั้นได้',
      'story.p3': 'วันนี้เราเลยอยากช่วยทำพื้นที่เล็ก ๆ แบบนั้นให้คู่อื่นบ้าง ไม่ต้องรู้ศัพท์เทคนิคก็ได้ แค่เล่าว่าอยากให้การ์ดเป็นแบบไหน แล้วเราค่อยมาช่วยกันทำให้มัน<strong>เป็นคำเชิญที่เป็นคุณ</strong> จริง ๆ',
      'story.signoff': 'ด้วยความยินดี เหมือนเพื่อนช่วยเพื่อน ♡',
      'promise.label': 'สิ่งที่เราให้คุณเสมอ',
      'promise.edits': 'แก้ฟรีไม่จำกัด จนถึงวันงาน',
      'promise.price': 'ราคาเดียว ไม่มีจ่ายเพิ่ม',
      'promise.custom': 'ออกแบบตามสไตล์คุณ ไม่ใช้เทมเพลต',
      'promise.editsTitle': 'แก้ฟรีไม่จำกัดครั้ง',
      'promise.editsText': 'ปรับข้อความ รูป เพลง หรือกำหนดการได้ทุกเมื่อ จนถึงวันงาน',
      'promise.priceTitle': 'ราคาเดียว ไม่มีจ่ายเพิ่ม',
      'promise.priceText': 'ไม่มีค่าแก้งาน ไม่มีค่าเปลี่ยนสไตล์ จ่ายครั้งเดียวจบ',
      'promise.customTitle': 'ออกแบบตามสไตล์คุณ',
      'promise.customText': 'ไม่มีเทมเพลตตายตัว ส่งสี ธีม หรือภาพที่ชอบมา แล้วเราออกแบบให้เป็นของคุณ',
      'faq.title': 'คำถามที่พบบ่อย',
      'faq.intro': 'เรื่องที่บ่าวสาวมักถามก่อนเริ่มทำการ์ด ถ้ายังสงสัยตรงไหน ทักมาคุยทาง LINE ได้เลย',
      'faq.q1': 'แก้ไขการ์ดได้กี่ครั้ง?',
      'faq.a1': 'ไม่จำกัดครั้ง และไม่มีค่าใช้จ่าย แก้ได้จนถึงวันงาน ทั้งข้อความ รูป เพลง และกำหนดการ แค่บอกเราทาง LINE',
      'faq.q2': 'มีค่าใช้จ่ายเพิ่มภายหลังไหม?',
      'faq.a2': 'ไม่มีแน่นอน ราคาแพ็กเกจการ์ดแต่งงานคือราคาเดียว รวมทุกส่วนในรายการ ไม่มีค่าแก้งานหรือค่าเปลี่ยนสไตล์',
      'faq.q3': 'ต้องเลือกจากเทมเพลตไหม?',
      'faq.a3': 'ไม่ต้อง เราไม่มีเทมเพลตตายตัว ออกแบบตามสไตล์ที่บ่าวสาวอยากได้ ส่งสี ธีม หรือภาพตัวอย่างที่ชอบมาได้ ระหว่างทำก็ขอปรับสไตล์ได้',
      'faq.q4': 'ส่งการ์ดให้แขกยังไง?',
      'faq.a4': 'ส่งเป็นลิงก์ทาง LINE หรือโซเชียลได้ทันที แขกเปิดดูบนมือถือได้เลย ไม่ต้องติดตั้งแอป',
      'faq.q5': 'เกมวันครบรอบรวมอยู่ในแพ็กเกจไหม?',
      'faq.a5': 'เกมวันครบรอบเป็นบริการแยก คิดราคาต่างหากจากแพ็กเกจการ์ดแต่งงาน ทัก LINE เพื่อสอบถามราคาได้เลย',
      'collection.intro': 'หลากหลายเรื่องรัก หลากหลายสไตล์ — ลองเปิดแบบที่ถูกใจ แล้วมาคุยกัน',
      'collection.explore': 'สำรวจทั้งหมด',
      'collection.favorites': '♡ แบบที่ถูกใจ',
      'collection.featured': 'การ์ดแนะนำ',
      'collection.savedKicker': 'รายการโปรดของคุณ',
      'collection.loading': 'กำลังโหลด',
      'collection.count': '{count} แบบ',
      'collection.countOne': '{count} แบบ',
      'collection.categories': 'หมวดหมู่',
      'collection.all': 'ทั้งหมด',
      'collection.searchPlaceholder': 'ค้นหาการ์ดที่ใช่…',
      'collection.search': 'ค้นหาการ์ด',
      'collection.gathering': 'กำลังรวบรวมเรื่องราวดี ๆ…',
      'collection.retry': 'ลองใหม่',
      'collection.loadError': 'ยังโหลดคอลเลกชันไม่ได้ กรุณาลองอีกครั้ง',
      'collection.emptyTitle': 'ให้เรื่องราวที่ใช่ ค่อย ๆ พบคุณ',
      'collection.emptyFavorites': 'ลองบันทึกแบบที่คุณชอบด้วยปุ่มหัวใจ หรือเปลี่ยนตัวกรอง',
      'collection.emptySearch': 'ลองค้นหาด้วยคำอื่น หรือเลือกดูทุกคอลเลกชัน',
      'collection.reset': 'ดูคอลเลกชันทั้งหมด',
      'card.view': 'ดู {title}',
      'card.views': 'เปิดดู {count} ครั้ง',
      'card.hot': 'HOT',
      'card.popular': 'HOT · ยอดนิยม',
      'card.save': 'บันทึก {title}',
      'card.cover': 'ภาพหน้าปก {title}',
      'card.heroCover': 'หน้าปกการ์ด {title}',
      'card.noCover': 'ยังไม่มีภาพหน้าปก',
      'card.explore': 'สำรวจ {title}',
      'card.featureFallback': 'ค้นพบการ์ดแต่งงานที่เล่าเรื่องราวในแบบของคุณ',
      'contact.title': 'มีแบบที่ชอบแล้ว<br>หรือแค่มีไอเดีย ก็ทักมาได้เลย',
      'contact.text': 'มาคุยเรื่องการ์ดแต่งงานที่เป็นคุณกันนะ<br>ส่งแบบที่ถูกใจ พร้อมรายละเอียดที่อยากใส่ให้เราทาง LINE หรือเพจ Facebook',
      'contact.cta': 'คุยกันทาง LINE',
      'contact.fbCta': 'ทักแชทเพจ Facebook',
      'contact.qrAlt': 'สแกน QR Code เพื่อพูดคุยเรื่องการ์ดแต่งงานทาง LINE',
      'contact.qr': 'สแกนแล้วมาคุยกัน ♡',
      'contact.floating': 'ติดต่อเรา',
      'contact.floatingLabel': 'ติดต่อเราทาง LINE',
      'detail.close': 'ปิดรายละเอียด',
      'detail.frame': 'พรีวิวการ์ดแต่งงาน',
      'detail.live': 'เปิดพรีวิวสด',
      'detail.collection': 'คอลเลกชัน',
      'detail.site': 'เว็บไซต์ต้นฉบับ',
      'detail.original': 'เปิดเว็บไซต์ต้นฉบับ',
      'detail.save': '♡ เก็บไว้ในรายการโปรด',
      'detail.saved': '♥ บันทึกแล้ว',
      'detail.copy': 'คัดลอกลิงก์การ์ด ↗',
      'detail.privacy': 'พรีวิวสดจะเชื่อมต่อกับเว็บไซต์ภายนอกเมื่อคุณกดเปิดเท่านั้น บางเว็บไซต์อาจไม่อนุญาตให้ฝัง หรือแสดงผลต่างจากภาพหน้าปก คุณสามารถเปิดเว็บไซต์ต้นฉบับได้เสมอ',
      'detail.noDescription': 'ยังไม่มีรายละเอียดเพิ่มเติม',
      'detail.opening': 'กำลังเปิดพรีวิว… บางเว็บไซต์อาจไม่อนุญาตให้ฝัง กรุณาใช้ปุ่มเปิดเว็บไซต์ต้นฉบับได้เสมอ',
      'notice.notFound': 'ไม่พบการ์ดนี้ หรือยังไม่ได้เผยแพร่',
      'notice.favoritesBlocked': 'เบราว์เซอร์ไม่อนุญาตให้บันทึกรายการโปรด',
      'notice.copied': 'คัดลอกลิงก์การ์ดแล้ว',
      'notice.copyFailed': 'คัดลอกไม่ได้ กรุณาคัดลอก URL จากแถบที่อยู่',
      'notice.noPreview': 'ไม่มีลิงก์พรีวิวสำหรับการ์ดนี้',
      'footer.views': 'ยอดเข้าชมเว็บไซต์นี้:',
      'footer.times': 'ครั้ง',
      'footer.cta': 'ปรึกษาการ์ดทาง LINE ↗',
      'footer.note': 'ผลงานการ์ดแต่งงานออนไลน์ • ออกแบบและพัฒนาโดย MOBILE WEDDING INVITATION'
    },
    en: {
      'meta.title': 'Online Wedding Invitations, Monthly Promotions | MOBILE WEDDING INVITATION',
      'meta.description': 'Online wedding invitations (e-wedding cards) in a single link: invitation, schedule, map, countdown, RSVP and photo gallery. One package with a monthly promotion; see the latest price on our site. Chat with us on LINE.',
      'skip.collection': 'Skip to the collection',
      'nav.main': 'Main menu',
      'nav.mobile': 'Mobile menu',
      'nav.open': 'Open the main menu',
      'nav.menu': 'Menu ☰',
      'nav.pricing': 'Pricing',
      'nav.order': 'How to order',
      'nav.story': 'Our story',
      'nav.collection': 'Designs',
      'nav.contact': 'Contact',
      'nav.games': 'Anniversary games',
      'nav.reviews': 'Reviews',
      'hero.statsLabel': 'Our work at a glance',
      'hero.statWorks': 'live projects',
      'hero.statViews': 'site visits',
      'hero.statReviews': 'real reactions',
      'games.title': 'More than a wedding card:<br><span class="serif-em">anniversary games</span> you can actually play',
      'games.intro': 'Turn your story as a couple into a small game behind a single link. Send it on your anniversary and relive the memories together, one step at a time.',
      'games.point1': 'Collect the stars one by one; each holds a photo and a chapter of your story',
      'games.point2': 'A true-fan quiz about the two of you',
      'games.point3': 'Music, a video and an ending surprise, all made yours',
      'games.cta': 'Want a game like this? Message us on LINE',
      'games.open': 'Preview',
      'games.shots': 'Screenshots of {title}',
      'games.label': 'Anniversary game',
      'reviews.title': 'Real reactions<br>once the invitation lands',
      'reviews.note': 'Screenshots from real customer chats. Tap one to see it full size.',
      'reviews.alt': 'Chat screenshot from {name}',
      'detail.want': 'Want one like this? Message us on LINE',
      'detail.shot': 'Screenshot {n} of {title}',
      'header.cta': 'Chat on LINE ↗',
      'prefs.title': 'Display',
      'prefs.language': 'Choose language',
      'theme.toDark': 'Switch to dark theme',
      'theme.toLight': 'Switch to light theme',
      'hero.art': 'Online wedding invitation examples',
      'hero.subtitle': 'Online wedding invitations real couples have sent',
      'hero.description': 'Every design on this page is a live site that reached real guests.<br>Open one, play with it, pick the style you love,<br>and we will make it your story, shared with a single link.',
      'hero.cta': 'See all our work',
      'hero.learn': 'Pricing and what you get',
      'hero.from': 'Begin your story for',
      'price.before': 'THB',
      'price.after': '',
      'pricing.title': 'Every part of your big day, <br>together in <span class="serif-em">one link</span>',
      'pricing.intro': 'More than a picture of an invitation, it’s a little space <br>where guests get to know your story and get ready to celebrate with you.',
      'pricing.package': 'Online wedding invitation package',
      'pricing.packageNote': 'One package, for a story that’s all yours',
      'pricing.cta': 'Let’s talk about your invitation',
      'features.title': 'Make every part feel like you',
      'features.1': 'Your invitation to the celebration',
      'features.2': 'Save the date to guests’ calendars',
      'features.3': 'The order of the day',
      'features.4': 'Venue map and directions',
      'features.5': 'How the two of you met',
      'features.6': 'Counting down to the big day',
      'features.7': 'Guests reply in a tap',
      'features.8': 'A video of the two of you',
      'features.9': 'Wishes from your guests',
      'features.10': 'Your favourite photos',
      'features.note': 'We’ll go through each part with you on LINE and shape it around your wedding. <br>This list describes the service; each sample website may show different details.',
      'order.title': 'As easy as chatting with a friend',
      'order.step1.title': 'Pick a design you love',
      'order.step1.text': 'Choose an invitation you like, or tell us about the idea you have in mind.',
      'order.step1.link': 'See the designs',
      'order.step2.title': 'Tell us your story',
      'order.step2.text': 'Send us the couple’s details and everything you’d like in your e-wedding card.',
      'order.step2.link': 'Send details on LINE',
      'order.step3.title': 'Ready to share the joy',
      'order.step3.text': 'Once the invitation feels just right, send the link to everyone you love.',
      'story.lead': 'From our own wedding <br>to the invitation for yours',
      'story.p1': 'I graduated in computer engineering, but this invitation didn’t start as a classroom project. It started with <strong>our own wedding</strong>. When we had to send invitations to people far away, we learned that reaching everyone wasn’t as simple as it sounds.',
      'story.p2': 'A picture alone couldn’t say it all: our story, the schedule, the venue and the photos we wanted to share. So we made an online invitation, with <strong>everything we wanted to say in one link</strong>. Near or far, every guest could open it and feel part of the day.',
      'story.p3': 'Now we’d love to make that little space for other couples too. You don’t need to know any tech terms. Just tell us how you’d like your invitation to feel, and together we’ll make it <strong>an invitation that’s truly you</strong>.',
      'story.signoff': 'With joy, like a friend helping a friend ♡',
      'promise.label': 'What we always promise',
      'promise.edits': 'Unlimited free edits until your wedding day',
      'promise.price': 'One price, no extra charges',
      'promise.custom': 'Designed in your style, no templates',
      'promise.editsTitle': 'Unlimited free edits',
      'promise.editsText': 'Change the words, photos, music or schedule any time, right up to your wedding day',
      'promise.priceTitle': 'One price, nothing extra',
      'promise.priceText': 'No editing fees and no restyling fees. Pay once and you’re done',
      'promise.customTitle': 'Made in your style',
      'promise.customText': 'No fixed templates. Send us the colours, theme or pictures you love and we’ll design it around you',
      'faq.title': 'Good to know',
      'faq.intro': 'What couples usually ask before we start. Anything else, just ask us on LINE.',
      'faq.q1': 'How many times can we make changes?',
      'faq.a1': 'As many as you like, free of charge, right up to your wedding day: words, photos, music and schedule. Just tell us on LINE.',
      'faq.q2': 'Will there be extra charges later?',
      'faq.a2': 'Never. The wedding invitation package is one price and covers everything on the list, with no editing or restyling fees.',
      'faq.q3': 'Do we have to pick a template?',
      'faq.a3': 'No. We have no fixed templates and design around the style you want. Send us colours, a theme or pictures you love, and you can still change the style along the way.',
      'faq.q4': 'How do guests get the invitation?',
      'faq.a4': 'You send it as a link on LINE or social media straight away. Guests open it on their phone, with no app to install.',
      'faq.q5': 'Is the anniversary game part of the package?',
      'faq.a5': 'The anniversary game is a separate service, priced apart from the wedding invitation package. Ask us on LINE for a quote.',
      'collection.intro': 'So many love stories, so many styles. Open the ones you like, then let’s talk.',
      'collection.explore': 'Explore all',
      'collection.favorites': '♡ Favourites',
      'collection.featured': 'Featured invitation',
      'collection.savedKicker': 'YOUR FAVOURITES',
      'collection.loading': 'Loading',
      'collection.count': '{count} designs',
      'collection.countOne': '{count} design',
      'collection.categories': 'Categories',
      'collection.all': 'All',
      'collection.searchPlaceholder': 'Search for your design…',
      'collection.search': 'Search designs',
      'collection.gathering': 'Gathering lovely stories…',
      'collection.retry': 'Try again',
      'collection.loadError': 'We couldn’t load the collection. Please try again.',
      'collection.emptyTitle': 'The right story will find you',
      'collection.emptyFavorites': 'Save designs you love with the heart button, or change the filter.',
      'collection.emptySearch': 'Try another word, or browse every collection.',
      'collection.reset': 'See the whole collection',
      'card.view': 'View {title}',
      'card.views': '{count} views',
      'card.hot': 'HOT',
      'card.popular': 'HOT · Most viewed',
      'card.save': 'Save {title}',
      'card.cover': 'Cover of {title}',
      'card.heroCover': 'Invitation cover for {title}',
      'card.noCover': 'No cover image yet',
      'card.explore': 'Explore {title}',
      'card.featureFallback': 'Discover a wedding invitation that tells your story, your way.',
      'contact.title': 'Found a design you love, <br>or just have an idea? Say hello.',
      'contact.text': 'Let’s talk about a wedding invitation that feels like you. <br>Send us the design you like and the details you’d like to include on LINE or our Facebook page.',
      'contact.cta': 'Chat on LINE',
      'contact.fbCta': 'Message our Facebook page',
      'contact.qrAlt': 'Scan the QR code to chat with us about your wedding invitation on LINE',
      'contact.qr': 'Scan and say hello ♡',
      'contact.floating': 'Contact us',
      'contact.floatingLabel': 'Contact us on LINE',
      'detail.close': 'Close details',
      'detail.frame': 'Wedding invitation preview',
      'detail.live': 'Open live preview',
      'detail.collection': 'Collection',
      'detail.site': 'Original website',
      'detail.original': 'Open the original website',
      'detail.save': '♡ Save to favourites',
      'detail.saved': '♥ Saved',
      'detail.copy': 'Copy invitation link ↗',
      'detail.privacy': 'The live preview connects to the external website only when you open it. Some websites don’t allow embedding or may look different from the cover. You can always open the original website.',
      'detail.noDescription': 'No further details yet.',
      'detail.opening': 'Opening the preview… Some websites don’t allow embedding. You can always use the button to open the original website.',
      'notice.notFound': 'This invitation can’t be found or isn’t published yet.',
      'notice.favoritesBlocked': 'Your browser doesn’t allow saving favourites.',
      'notice.copied': 'Invitation link copied',
      'notice.copyFailed': 'Couldn’t copy. Please copy the URL from the address bar.',
      'notice.noPreview': 'There’s no preview link for this invitation.',
      'footer.views': 'Visits to this site:',
      'footer.times': '',
      'footer.cta': 'Talk to us on LINE ↗',
      'footer.note': 'Online wedding invitations • Designed and built by MOBILE WEDDING INVITATION'
    }
  };
  const LANGUAGES = ['th', 'en'];
  const STORAGE_KEY = 'mw-lang';
  let current = 'th';

  // A ?lang= link wins over the saved choice; the browser language is never used.
  function resolveLanguage(search, stored) {
    let requested = null;
    try { requested = new URLSearchParams(search || '').get('lang'); } catch {}
    if (LANGUAGES.includes(requested)) return requested;
    return LANGUAGES.includes(stored) ? stored : 'th';
  }
  function format(text, params) {
    return String(text).replace(/\{(\w+)\}/g, (match, name) => params && name in params ? String(params[name]) : match);
  }
  function t(key, params) {
    const table = messages[current] || messages.th;
    const value = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : messages.th[key];
    return value == null ? key : format(value, params);
  }
  function apply(doc) {
    doc.documentElement.lang = current;
    doc.title = t('meta.title');
    const description = doc.querySelector('meta[name="description"]');
    if (description) description.setAttribute('content', t('meta.description'));
    doc.querySelectorAll('[data-i18n]').forEach(el => {
      const value = t(el.dataset.i18n);
      // Messages come only from this file, so markup such as <br> is trusted.
      if (value.includes('<')) el.innerHTML = value; else el.textContent = value;
    });
    doc.querySelectorAll('[data-i18n-attr]').forEach(el => {
      for (const binding of el.dataset.i18nAttr.split(/\s+/)) {
        const [attr, key] = binding.split(':');
        if (attr && key) el.setAttribute(attr, t(key));
      }
    });
    doc.querySelectorAll('[data-lang-option]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.langOption === current));
    });
  }
  function setLanguage(lang, options = {}) {
    if (!LANGUAGES.includes(lang)) return;
    const changed = lang !== current;
    current = lang;
    if (options.persist) {
      try { root.localStorage.setItem(STORAGE_KEY, lang); } catch {}
      // Keep a shared ?lang= link from overriding the visitor's new choice on reload.
      try {
        const url = new URL(root.location.href);
        if (url.searchParams.has('lang')) {
          if (lang === 'th') url.searchParams.delete('lang'); else url.searchParams.set('lang', lang);
          root.history.replaceState(root.history.state, '', url);
        }
      } catch {}
    }
    if (root.document) {
      if (changed || options.force) apply(root.document);
      root.dispatchEvent(new CustomEvent('mw:languagechange', {detail: {lang}}));
    }
  }
  function init() {
    let stored = null;
    try { stored = root.localStorage.getItem(STORAGE_KEY); } catch {}
    const lang = resolveLanguage(root.location.search, stored);
    // The server HTML is Thai, so a Thai visit needs no rewrite.
    if (lang !== 'th') setLanguage(lang, {force: true});
    root.document.addEventListener('click', event => {
      const option = event.target.closest && event.target.closest('[data-lang-option]');
      if (option) setLanguage(option.dataset.langOption, {persist: true});
    });
  }
  if (root && root.document && root.location) init();
  return {messages, resolveLanguage, t, setLanguage, language: () => current};
});
