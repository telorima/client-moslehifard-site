// src/modules/dashboard/i18n/fa.ts
/**
 * The dashboard in Persian, keyed by its English (see `./translate.ts` for why).
 *
 * THREE KINDS OF ENTRY, in this order:
 *  1. Interface copy — every literal the dashboard passes to `tr('…')`. The coverage test
 *     (`../__tests__/fa-coverage.test.ts`) fails on any literal missing here.
 *  2. Words the dashboard reads out of DATA rather than writing inline: section names and
 *     summaries from `lib/areas.ts`, field labels from the form schemas, axis names. The
 *     coverage test imports those arrays and checks each one too.
 *  3. Messages written by code the dashboard only DISPLAYS — Zod messages from the schemas,
 *     refusals from the Server Actions and `/api/uploads`, `mapError`'s defaults. Fixed ones
 *     are exact entries; ones with a value inside are in `FA_PATTERNS` below.
 *
 * A placeholder such as `{name}` must survive into the Persian, since `tr` fills it after
 * the lookup. Terms used throughout, kept consistent on purpose: project پروژه, design work
 * اثر طراحی, media entry مدخل رسانه, slug نامک, term گزینه, axis محور, cover image تصویر
 * کاور, description (alt text) توضیح.
 */

export const FA: Readonly<Record<string, string>> = {
  /* ── The shell, sign-in, overview ──────────────────────────────────────────────── */
  Dashboard: 'داشبورد',
  Overview: 'نمای کلی',
  'Content areas': 'بخش‌های محتوا',
  'Not built yet': 'هنوز ساخته نشده',
  soon: 'به‌زودی',
  'Signed in as': 'وارد شده به‌عنوان',
  administrator: 'مدیر',
  'Sign out': 'خروج',
  'Sign in': 'ورود',
  Language: 'زبان',
  Password: 'رمز عبور',
  'There is one administrator account. The password is set by whoever deploys the site, in {variable}.':
    'این داشبورد یک حساب مدیر دارد. رمز عبور را کسی که سایت را راه‌اندازی می‌کند در {variable} تعیین می‌کند.',
  'That password is not correct.': 'رمز عبور درست نیست.',
  'Too many failed attempts. Wait a few minutes and try again.':
    'تلاش‌های ناموفق زیادی انجام شده است. چند دقیقه صبر کنید و دوباره امتحان کنید.',
  '{count} projects in the archive': '{count} پروژه در آرشیو',
  'Saving here purges the public site’s cache for exactly the records that changed, so a change is visible at its public URL immediately — no rebuild, no deploy.':
    'ذخیره در این‌جا حافظهٔ پنهان سایت عمومی را فقط برای همان رکوردهایی که تغییر کرده‌اند پاک می‌کند؛ پس هر تغییر بی‌درنگ در نشانی عمومی‌اش دیده می‌شود، بدون ساخت یا استقرار دوباره.',
  'This screen could not be loaded': 'این صفحه بارگذاری نشد',
  'Try again': 'دوباره امتحان کنید',
  digest: 'کد پیگیری',
  'Back to the dashboard': 'بازگشت به داشبورد',

  /* ── Content areas (`lib/areas.ts`) ────────────────────────────────────────────── */
  'Index cards': 'کارت‌های صفحهٔ اصلی',
  Projects: 'پروژه‌ها',
  Design: 'طراحی',
  Media: 'رسانه',
  Studio: 'استودیو',
  Contact: 'تماس',
  Messages: 'پیام‌ها',
  'The front page: the photograph behind it in each theme, and what each column says, in both languages, with the picture behind it.':
    'صفحهٔ اصلی: عکس پس‌زمینهٔ آن در هر پوسته، و متن هر ستون به هر دو زبان، با تصویری که پشت آن است.',
  'The archive, 2013–2025. Title, blurb, description, location and client in both languages.':
    'آرشیو پروژه‌ها. عنوان، معرفی کوتاه، توضیحات، مکان و کارفرما به هر دو زبان.',
  'Objects, marks and details — the design works shown at /design.':
    'اشیا، نشان‌ها و جزئیات — آثار طراحی که در /design نمایش داده می‌شوند.',
  'Publications, awards, lectures and exhibitions.': 'انتشارات، جوایز، سخنرانی‌ها و نمایشگاه‌ها.',
  'The editorial block: manifesto, founders, team, alumni and awards. One record.':
    'بخش معرفی: بیانیه، بنیان‌گذاران، تیم، همکاران پیشین و جوایز. یک رکورد.',
  'The contact page’s own content — address, hours, careers, socials. One record.':
    'محتوای صفحهٔ تماس — نشانی، ساعت کاری، همکاری، شبکه‌های اجتماعی. یک رکورد.',
  'The inbox. Everything a stranger has sent through the public form.':
    'صندوق پیام‌ها. هر آنچه بازدیدکنندگان از فرم عمومی فرستاده‌اند.',

  /* ── Shared form and list vocabulary ───────────────────────────────────────────── */
  English: 'انگلیسی',
  Persian: 'فارسی',
  Save: 'ذخیره',
  'Save changes': 'ذخیرهٔ تغییرات',
  'Saved.': 'ذخیره شد.',
  'Saved. The public site is already showing it.':
    'ذخیره شد. سایت عمومی هم‌اکنون آن را نشان می‌دهد.',
  Cancel: 'انصراف',
  Edit: 'ویرایش',
  Delete: 'حذف',
  Close: 'بستن',
  Remove: 'حذف',
  Actions: 'عملیات',
  Title: 'عنوان',
  Slug: 'نامک',
  Year: 'سال',
  Status: 'وضعیت',
  Scale: 'مقیاس',
  Type: 'نوع',
  Types: 'نوع‌ها',
  Category: 'دسته',
  Area: 'مساحت',
  Order: 'ترتیب',
  Project: 'پروژه',
  Record: 'رکورد',
  Content: 'محتوا',
  Photographs: 'عکس‌ها',
  Team: 'تیم',
  Facts: 'مشخصات',
  Gallery: 'گالری',
  'Cover image': 'تصویر کاور',
  'Cover description': 'توضیح تصویر کاور',
  'new record': 'رکورد جدید',
  cover: 'کاور',
  image: 'تصویر',
  picture: 'تصویر',
  Image: 'تصویر',
  Item: 'مورد',
  Row: 'ردیف',
  Fact: 'مشخصه',
  'Team member': 'عضو تیم',
  Key: 'عنوان',
  Value: 'مقدار',
  Platform: 'پلتفرم',
  Handle: 'شناسه',
  Social: 'شبکهٔ اجتماعی',
  'Team · English': 'تیم · انگلیسی',
  'Team · Persian': 'تیم · فارسی',
  'Facts · English': 'مشخصات · انگلیسی',
  'Facts · Persian': 'مشخصات · فارسی',
  'Socials · English': 'شبکه‌های اجتماعی · انگلیسی',
  'Socials · Persian': 'شبکه‌های اجتماعی · فارسی',
  'Label · English': 'برچسب · انگلیسی',
  'Label · Persian': 'برچسب · فارسی',
  'Description · English': 'توضیح · انگلیسی',
  'Description · Persian': 'توضیح · فارسی',
  'English description': 'توضیح انگلیسی',
  'Persian description': 'توضیح فارسی',
  'Changing this moves the public URL. The old one stops resolving.':
    'تغییر این مقدار نشانی عمومی را جابه‌جا می‌کند و نشانی قبلی دیگر کار نمی‌کند.',
  'Lowercase words separated by single hyphens. It becomes the public URL.':
    'کلمه‌های لاتین با حروف کوچک که با یک خط تیره از هم جدا شده‌اند. نشانی عمومی از همین ساخته می‌شود.',
  'English on the left, Persian on the right. A field marked with an asterisk is required in BOTH languages: since prompt 14 an empty Persian field is a refusal, not a silent copy of the English one.':
    'انگلیسی در یک سو و فارسی در سوی دیگر. فیلدی که ستاره دارد در هر دو زبان الزامی است: فیلد فارسی خالی پذیرفته نمی‌شود و دیگر از روی انگلیسی پر نمی‌شود.',
  'Shown after the cover on the public page, in this order. Drag a row by its handle to reorder — or focus the handle and use the arrow keys. The order is saved with the record.':
    'در صفحهٔ عمومی پس از کاور و به همین ترتیب نمایش داده می‌شود. برای جابه‌جایی، ردیف را از دستگیره‌اش بکشید — یا روی دستگیره فوکوس کنید و از کلیدهای جهت استفاده کنید. ترتیب همراه رکورد ذخیره می‌شود.',
  'What the photograph shows — read aloud in place of it. Required once there is a cover.':
    'آنچه عکس نشان می‌دهد — به‌جای عکس خوانده می‌شود. وقتی کاور دارد الزامی است.',
  'What the photograph shows. Required once there is a cover.':
    'آنچه عکس نشان می‌دهد. وقتی کاور دارد الزامی است.',
  'What the image shows. Required once there is a cover.':
    'آنچه تصویر نشان می‌دهد. وقتی کاور دارد الزامی است.',
  'Clear the column sort to reorder. Dragging only means something in the archive’s own order.':
    'برای جابه‌جایی، مرتب‌سازی ستون را بردارید. کشیدن فقط در ترتیب خود آرشیو معنا دارد.',
  'Clear the column sort to reorder. Dragging only means something in the collection’s own order.':
    'برای جابه‌جایی، مرتب‌سازی ستون را بردارید. کشیدن فقط در ترتیب خود مجموعه معنا دارد.',
  '(required)': '(الزامی)',
  hidden: 'پنهان',
  'no term': 'بدون گزینه',
  'no response': 'بدون پاسخ',
  of: 'از',

  /* Field labels read from the form schemas (`*_LOCALE_FIELDS`). */
  Address: 'نشانی',
  Author: 'نویسنده',
  Blurb: 'معرفی کوتاه',
  Client: 'کارفرما',
  Context: 'زمینه',
  Description: 'توضیحات',
  Excerpt: 'گزیده',
  Location: 'مکان',
  Materials: 'مصالح',
  Outlet: 'رسانه',
  Scope: 'دامنهٔ کار',

  /* ── Delete dialog ──────────────────────────────────────────────────────────────── */
  'Delete {name}?': '{name} حذف شود؟',
  'This removes the {kind} from the database and from the public site immediately. It cannot be undone.':
    'این کار {kind} را بی‌درنگ از پایگاه داده و از سایت عمومی حذف می‌کند و برگشت‌پذیر نیست.',
  'That record no longer exists. Close this and refresh the list.':
    'این رکورد دیگر وجود ندارد. این پنجره را ببندید و فهرست را تازه کنید.',
  'Your session has expired. Reload the page and sign in again.':
    'نشست شما منقضی شده است. صفحه را دوباره بارگذاری کنید و دوباره وارد شوید.',
  project: 'پروژه',
  'design work': 'اثر طراحی',
  'media entry': 'مدخل رسانه',
  message: 'پیام',
  term: 'گزینه',

  /* ── Projects ───────────────────────────────────────────────────────────────────── */
  'New project': 'پروژهٔ جدید',
  'Create project': 'ایجاد پروژه',
  'Project created.': 'پروژه ایجاد شد.',
  'projects · both languages on one form': 'projects · هر دو زبان در یک فرم',
  'Projects, with their taxonomy and archive position':
    'پروژه‌ها، با دسته‌بندی و جایگاهشان در آرشیو',
  'No project matches those filters.': 'هیچ پروژه‌ای با این فیلترها مطابقت ندارد.',
  'No projects yet. Seed the database, or create one.':
    'هنوز پروژه‌ای نیست. پایگاه داده را مقداردهی کنید یا یک پروژه بسازید.',
  Search: 'جستجو',
  'Slug, English title, or Persian title': 'نامک، عنوان انگلیسی یا عنوان فارسی',
  Any: 'همه',
  Apply: 'اعمال',
  Clear: 'پاک کردن',
  '{total} projects': '{total} پروژه',
  '{matched} of {total} projects': '{matched} از {total} پروژه',
  'Optional, and empty is a normal state — a project with no photographs simply shows none. A description is required in both languages for every image you do add: it is what a reader who cannot see the photograph gets instead, and the Persian one is not filled in from the English, because a Persian screen reader would read out an English sentence.':
    'اختیاری است و خالی بودن حالتی عادی است — پروژهٔ بدون عکس، عکسی نشان نمی‌دهد. برای هر تصویری که اضافه می‌کنید توضیح به هر دو زبان الزامی است: این همان چیزی است که کاربری که عکس را نمی‌بیند به‌جای آن دریافت می‌کند، و توضیح فارسی از روی انگلیسی پر نمی‌شود، چون صفحه‌خوان فارسی جملهٔ انگلیسی را می‌خواند.',
  'Shown on the project card and as the first plate on its page.':
    'روی کارت پروژه و به‌عنوان نخستین تصویر در صفحهٔ آن نمایش داده می‌شود.',

  /* ── Design ─────────────────────────────────────────────────────────────────────── */
  'New design work': 'اثر طراحی جدید',
  'Create design work': 'ایجاد اثر طراحی',
  'Design work created.': 'اثر طراحی ایجاد شد.',
  'objects, marks and details': 'اشیا، نشان‌ها و جزئیات',
  'Design works, with their taxonomy and collection position':
    'آثار طراحی، با دسته‌بندی و جایگاهشان در مجموعه',
  'No design works yet. Seed the database, or create one.':
    'هنوز اثر طراحی‌ای نیست. پایگاه داده را مقداردهی کنید یا یک اثر بسازید.',
  'Optional, and empty is a normal state — a work with no photographs simply shows none. Every image you do add needs a description in both languages — the Persian one is not filled in from the English, because it is heard rather than read.':
    'اختیاری است و خالی بودن حالتی عادی است — اثر بدون عکس، عکسی نشان نمی‌دهد. هر تصویری که اضافه می‌کنید به توضیح به هر دو زبان نیاز دارد — توضیح فارسی از روی انگلیسی پر نمی‌شود، چون شنیده می‌شود نه خوانده.',
  "Shown on the card and as the first plate on the work's page.":
    'روی کارت و به‌عنوان نخستین تصویر در صفحهٔ اثر نمایش داده می‌شود.',

  /* ── Media ──────────────────────────────────────────────────────────────────────── */
  'New media entry': 'مدخل رسانهٔ جدید',
  'Create media entry': 'ایجاد مدخل رسانه',
  'Media entry created.': 'مدخل رسانه ایجاد شد.',
  'publications, awards, lectures and exhibitions': 'انتشارات، جوایز، سخنرانی‌ها و نمایشگاه‌ها',
  'Media entries, with their taxonomy and collection position':
    'مدخل‌های رسانه، با دسته‌بندی و جایگاهشان در مجموعه',
  'No media entries yet. Seed the database, or create one.':
    'هنوز مدخل رسانه‌ای نیست. پایگاه داده را مقداردهی کنید یا یک مدخل بسازید.',
  'Related project': 'پروژهٔ مرتبط',
  '— No related project —': '— بدون پروژهٔ مرتبط —',
  'Not every entry is about a project — awards and lectures often have none.':
    'همهٔ مدخل‌ها دربارهٔ یک پروژه نیستند — جوایز و سخنرانی‌ها اغلب پروژه‌ای ندارند.',
  'Optional, and empty is a normal state — an entry with no photographs simply shows none. A cover and a gallery, the same as a project: an exhibition or a lecture is photographed like anything else. A description is required in both languages for every image you add.':
    'اختیاری است و خالی بودن حالتی عادی است — مدخل بدون عکس، عکسی نشان نمی‌دهد. یک کاور و یک گالری، همانند پروژه: از نمایشگاه یا سخنرانی هم مثل هر چیز دیگری عکس گرفته می‌شود. برای هر تصویری که اضافه می‌کنید توضیح به هر دو زبان الزامی است.',
  "Shown on the card and as the first plate on this entry's page.":
    'روی کارت و به‌عنوان نخستین تصویر در صفحهٔ این مدخل نمایش داده می‌شود.',

  /* ── Index cards ────────────────────────────────────────────────────────────────── */
  'five records, one per column of the front page': 'پنج رکورد، یکی برای هر ستون صفحهٔ اصلی',
  'The five columns at {en} and {fa}. You can change what each one says in both languages and put a photograph behind it. The sections themselves — their ids, their URLs and their generated drawings — are fixed in code: the route tree and the shell transition are built on them, so a save here can never take a page off the site.':
    'پنج ستونِ {en} و {fa}. می‌توانید متن هر کدام را به هر دو زبان تغییر دهید و عکسی پشت آن بگذارید. خود بخش‌ها — شناسه، نشانی و طرح تولیدشده‌شان — در کد ثابت‌اند: ساختار مسیرها و جلوه‌های جابه‌جایی بر پایهٔ آن‌ها ساخته شده، پس ذخیره در این‌جا هرگز صفحه‌ای را از سایت حذف نمی‌کند.',
  'using the site’s own wording': 'با متن پیش‌فرض سایت',
  'has a picture': 'دارای تصویر',
  'one column of the front page': 'یک ستون از صفحهٔ اصلی',
  'This edits the words and the picture on the column that leads to {path}. The section itself — its id, its URL and its generated drawing — is fixed in code, because the route tree and the shell transition are built on it.':
    'این‌جا متن و تصویر ستونی را ویرایش می‌کنید که به {path} می‌رود. خود بخش — شناسه، نشانی و طرح تولیدشده‌اش — در کد ثابت است، چون ساختار مسیرها و جلوه‌های جابه‌جایی بر پایهٔ آن ساخته شده است.',
  'Saved. The front page is already showing it, in both languages.':
    'ذخیره شد. صفحهٔ اصلی هم‌اکنون آن را به هر دو زبان نشان می‌دهد.',
  /* The front page background (prompt 46) */
  'Front page background': 'پس‌زمینهٔ صفحهٔ اصلی',
  'The photograph behind the front page. One for each theme; an empty field shows the built-in photograph.':
    'عکسی که پشت صفحهٔ اصلی است. یکی برای هر پوسته؛ فیلد خالی عکس پیش‌فرض را نشان می‌دهد.',
  'Night picture (dark theme)': 'عکس شب (پوستهٔ تیره)',
  'Day picture (light theme)': 'عکس روز (پوستهٔ روشن)',
  'night picture': 'عکس شب',
  'day picture': 'عکس روز',
  'Built-in photograph — shown until you upload one':
    'عکس پیش‌فرض — تا وقتی عکسی بارگذاری نکنید نمایش داده می‌شود',
  'Saved. The front page is already showing it.':
    'ذخیره شد. صفحهٔ اصلی هم‌اکنون آن را نشان می‌دهد.',
  'Back to the five': 'بازگشت به پنج ستون',
  Words: 'متن',
  Picture: 'تصویر',
  'English on the left, Persian on the right. The fields start with the wording the column shows now, each language from its own: nothing is copied from the English into the Persian. Required in both languages.':
    'انگلیسی در یک سو و فارسی در سوی دیگر. فیلدها با متنی که ستون هم‌اکنون نشان می‌دهد پر شده‌اند، هر زبان از متن خودش: چیزی از انگلیسی به فارسی کپی نمی‌شود. در هر دو زبان الزامی است.',
  'The word on the column. Empty falls back to “{fallback}”.':
    'واژهٔ روی ستون. اگر خالی باشد «{fallback}» نمایش داده می‌شود.',
  'Optional. The picture the front page shows behind this column when the pointer is over it, on a large screen only, never on a phone or a tablet. A column with no picture shows its built-in one, a close-up of the front page photograph (one for each theme). Remove the picture to bring the built-in one back. A description is required in both languages for a picture you do add: it is what a reader who cannot see it gets instead, and the Persian one is not filled in from the English, because a Persian screen reader would read out an English sentence.':
    'اختیاری. تصویری که صفحهٔ اصلی وقتی نشانگر روی این ستون است پشت آن نشان می‌دهد؛ فقط روی نمایشگر بزرگ، نه روی گوشی و تبلت. ستون بدون تصویر، تصویر پیش‌فرض خودش را نشان می‌دهد که نمایی نزدیک از عکس صفحهٔ اصلی است (یکی برای هر پوسته). برای بازگرداندن تصویر پیش‌فرض، تصویر را حذف کنید. برای تصویری که اضافه می‌کنید توضیح به هر دو زبان الزامی است: این همان چیزی است که کاربری که تصویر را نمی‌بیند به‌جای آن دریافت می‌کند، و توضیح فارسی از روی انگلیسی پر نمی‌شود، چون صفحه‌خوان فارسی جملهٔ انگلیسی را می‌خواند.',
  'Column picture': 'تصویر ستون',
  'Built-in picture — shown until you upload one':
    'تصویر پیش‌فرض — تا وقتی تصویری بارگذاری نکنید نمایش داده می‌شود',
  'Fills the whole column on hover, edge to edge, cropped to it, with the same frame and light sweep as the built-in one, in both themes. The column is tall and narrow (about 1 : 2.7), so a tall portrait picture of at least 1200 × 3000 crops best.':
    'هنگام نگه‌داشتن نشانگر، تمام ستون را لبه تا لبه پر می‌کند و به اندازهٔ ستون بریده می‌شود، با همان قاب و درخشش تصویر پیش‌فرض، در هر دو پوسته. ستون بلند و باریک است (حدود ۱ به ۲٫۷)، پس تصویر عمودی بلند با اندازهٔ دست‌کم ۱۲۰۰ × ۳۰۰۰ بهتر بریده می‌شود.',
  'Picture description': 'توضیح تصویر',
  'What the photograph shows — read aloud in place of it. Required once there is a picture.':
    'آنچه عکس نشان می‌دهد — به‌جای عکس خوانده می‌شود. وقتی تصویر دارد الزامی است.',

  /* ── Contact ────────────────────────────────────────────────────────────────────── */
  'one record, saved as a whole': 'یک رکورد که یکجا ذخیره می‌شود',
  'Saved. /contact is already showing it, in both languages.':
    'ذخیره شد. صفحهٔ /contact هم‌اکنون آن را به هر دو زبان نشان می‌دهد.',
  Email: 'ایمیل',
  'English on the left, Persian on the right. Nothing is filled in from the English any more: since prompt 14 a Persian field left empty is stored empty, and a field marked with an asterisk is required in both languages.':
    'انگلیسی در یک سو و فارسی در سوی دیگر. دیگر چیزی از روی انگلیسی پر نمی‌شود: فیلد فارسی خالی، خالی ذخیره می‌شود و فیلدی که ستاره دارد در هر دو زبان الزامی است.',
  Socials: 'شبکه‌های اجتماعی',
  /* Prompt 23 — the lists `/contact` renders. */
  'Addresses and phones': 'نشانی‌ها و تلفن‌ها',
  'What /contact lists beside the form, in this order: Instagram, the addresses, the phones, the email. An address is a label (“Architecture studio”) and the address itself, in each language. A phone is one list for both languages: the number as it is shown, in Latin digits — the Persian page shows it in Persian digits — and the number to dial.':
    'آنچه صفحهٔ /contact کنار فرم فهرست می‌کند، به همین ترتیب: اینستاگرام، نشانی‌ها، تلفن‌ها، ایمیل. هر نشانی یک برچسب («آتلیه معماری») و خود نشانی است، به هر زبان. تلفن‌ها یک فهرست برای هر دو زبان‌اند: شماره همان‌طور که نمایش داده می‌شود، با رقم‌های لاتین — صفحهٔ فارسی آن را با رقم‌های فارسی نشان می‌دهد — و شماره‌ای که گرفته می‌شود.',
  'Addresses · English': 'نشانی‌ها · انگلیسی',
  'Addresses · Persian': 'نشانی‌ها · فارسی',
  addresses: 'نشانی‌ها',
  Phones: 'تلفن‌ها',
  Phone: 'تلفن',
  Display: 'نمایش',
  'Dial number': 'شمارهٔ تماس',
  Link: 'پیوند',
  'Display: 09124274133 or 021-22730054. Dial number: digits only, optionally a leading + — +989124274133.':
    'نمایش: 09124274133 یا 021-22730054. شمارهٔ تماس: فقط رقم، با + در ابتدا در صورت نیاز — +989124274133.',
  'A social with a link is a link on /contact, opening in a new tab; without one it is shown as text. The link is the full address, starting with https://.':
    'شبکه‌ای که پیوند دارد در صفحهٔ /contact پیوندی است که در زبانهٔ تازه باز می‌شود؛ بدون پیوند به‌صورت متن نمایش داده می‌شود. پیوند نشانی کامل است و با https:// آغاز می‌شود.',
  'Every address needs its text. Fill it in or remove the empty row.':
    'هر نشانی به متن خود نیاز دارد. آن را بنویسید یا ردیف خالی را حذف کنید.',
  'Every phone needs a number to show and a number to dial, the second in digits only, optionally with a leading +.':
    'هر تلفن به یک شمارهٔ نمایشی و یک شمارهٔ تماس نیاز دارد؛ شمارهٔ تماس فقط رقم است، با + در ابتدا در صورت نیاز.',
  'Type the number in Latin digits (0–9). The Persian page shows it in Persian digits.':
    'شماره را با رقم‌های لاتین (0–9) بنویسید. صفحهٔ فارسی آن را با رقم‌های فارسی نشان می‌دهد.',
  'A link must be a full address starting with https://, or left empty.':
    'پیوند باید نشانی کاملی باشد که با https:// آغاز می‌شود، یا خالی بماند.',
  /* Prompt 36 — a Google map per address. */
  'Google Maps link': 'پیوند نقشهٔ گوگل',
  'Map embed (optional)': 'کد نقشه (اختیاری)',
  'Map link: open the place in Google Maps, press Share and copy the link. Map embed: press Share → Embed a map and paste the code; without it, the map is found from the address text. Paste the same link and embed in both lists.':
    'پیوند نقشه: محل را در نقشهٔ گوگل باز کنید، «اشتراک‌گذاری» را بزنید و پیوند را کپی کنید. کد نقشه: «اشتراک‌گذاری ← جاسازی نقشه» را بزنید و کد را اینجا بچسبانید؛ بدون آن، نقشه از روی متن نشانی پیدا می‌شود. پیوند و کد یکسان را در هر دو فهرست بچسبانید.',
  'A map link must be a Google Maps link starting with https:// (google.com/maps, maps.app.goo.gl or goo.gl), or left empty.':
    'پیوند نقشه باید پیوندی از نقشهٔ گوگل باشد که با https:// آغاز می‌شود (google.com/maps، maps.app.goo.gl یا goo.gl)، یا خالی بماند.',
  'A map embed must be the code from Google Maps (Share → Embed a map) or its https://www.google.com/maps/embed address, or left empty.':
    'کد نقشه باید کدی از نقشهٔ گوگل («اشتراک‌گذاری ← جاسازی نقشه») یا نشانی https://www.google.com/maps/embed آن باشد، یا خالی بماند.',
  'The database has not been seeded yet, so there is no contact record to edit. Run {command} and reload this page.':
    'پایگاه داده هنوز مقداردهی نشده است، پس رکورد تماسی برای ویرایش وجود ندارد. {command} را اجرا کنید و این صفحه را دوباره بارگذاری کنید.',

  /* ── Messages ───────────────────────────────────────────────────────────────────── */
  Message: 'پیام',
  From: 'فرستنده',
  Subject: 'موضوع',
  Received: 'دریافت',
  Read: 'خوانده‌شده',
  Unread: 'خوانده‌نشده',
  '(unread)': '(خوانده‌نشده)',
  // The arrow points BACK, which is to the right in a right-to-left document.
  '← Messages': '→ پیام‌ها',
  '{unread} unread of {total}': '{unread} خوانده‌نشده از {total}',
  '{total} total': '{total} پیام',
  'Messages sent through the public contact form, newest first':
    'پیام‌هایی که از فرم تماس عمومی فرستاده شده‌اند، جدیدترین در ابتدا',
  'No messages yet.': 'هنوز پیامی نیست.',
  'the message from {sender}': 'پیام {sender}',

  /* ── Taxonomy ───────────────────────────────────────────────────────────────────── */
  '{count} term': '{count} گزینه',
  '{count} terms': '{count} گزینه',
  'across {count} axis': 'در {count} محور',
  'across {count} axes': 'در {count} محور',
  'No terms on this axis yet. Records cannot be saved with a value until one exists.':
    'این محور هنوز گزینه‌ای ندارد. تا یک گزینه ساخته نشود، رکوردی با این مقدار ذخیره نمی‌شود.',
  'That did not save. Try again.': 'ذخیره نشد. دوباره امتحان کنید.',
  '{count} record': '{count} رکورد',
  '{count} records': '{count} رکورد',
  'Show {label} on the site': 'نمایش {label} در سایت',
  '{count} record uses “{value}”, so it cannot be deleted without orphaning it. Clear the “show on site” checkbox instead — that takes the option off the public filter rail and leaves every record reachable.':
    '{count} رکورد از «{value}» استفاده می‌کند و حذف آن، رکورد را بی‌گزینه می‌گذارد. به‌جای حذف، تیک «نمایش در سایت» را بردارید — این کار گزینه را از فیلترهای سایت عمومی برمی‌دارد و همهٔ رکوردها در دسترس می‌مانند.',
  '{count} records use “{value}”, so it cannot be deleted without orphaning them. Clear the “show on site” checkbox instead — that takes the option off the public filter rail and leaves every record reachable.':
    '{count} رکورد از «{value}» استفاده می‌کنند و حذف آن، این رکوردها را بی‌گزینه می‌گذارد. به‌جای حذف، تیک «نمایش در سایت» را بردارید — این کار گزینه را از فیلترهای سایت عمومی برمی‌دارد و همهٔ رکوردها در دسترس می‌مانند.',
  'Save labels': 'ذخیرهٔ برچسب‌ها',
  'Saved. The public rail is already showing it.':
    'ذخیره شد. فیلترهای سایت عمومی هم‌اکنون آن را نشان می‌دهند.',
  'No term. Still shown on the site and still filterable, labelled from the message catalog or as itself. Add it below to give it labels and a position.':
    'گزینه‌ای برایش تعریف نشده. همچنان در سایت نمایش داده می‌شود و قابل فیلتر است، با برچسبی از فهرست متن‌ها یا با خود مقدار. برای دادن برچسب و جایگاه، آن را در پایین اضافه کنید.',
  'Add a {axis} term': 'افزودن گزینهٔ {axis}',
  'Add term': 'افزودن گزینه',
  'Added. It is selectable on the record form straight away.':
    'اضافه شد. هم‌اکنون در فرم رکورد قابل انتخاب است.',
  'What the records store, and what appears in a filter URL. Capitalized English, spaces allowed — “Interior Design”. It cannot be changed afterwards; the labels can.':
    'مقداری که رکوردها ذخیره می‌کنند و در نشانی فیلتر می‌آید. انگلیسی با حرف اول بزرگ، فاصله مجاز است — «Interior Design». بعداً قابل تغییر نیست؛ برچسب‌ها هستند.',

  /* Prompt 24 — the filters (axes) themselves, and the Filters section of the record forms. */
  Filters: 'فیلترها',
  filter: 'فیلتر',
  'the filters this subject’s records carry, and the public filter rail offers':
    'فیلترهایی که رکوردهای این بخش دارند و فیلترهای سایت عمومی نشان می‌دهند',
  'No filters yet. The public filter rail shows none until one is added.':
    'هنوز فیلتری نیست. تا یکی اضافه نشود، سایت عمومی فیلتری نشان نمی‌دهد.',
  required: 'الزامی',
  '(hidden)': '(پنهان)',
  'One term per record': 'یک گزینه برای هر رکورد',
  'Several terms per record': 'چند گزینه برای هر رکورد',
  'A year': 'یک سال',
  '{count} record has a value on “{label}”, so it cannot be deleted without orphaning it. Clear the “show on site” checkbox instead — that takes the filter off the public site and leaves every record as it is.':
    '{count} رکورد در «{label}» مقدار دارد و حذف آن، مقدار این رکورد را بی‌صاحب می‌گذارد. به‌جای حذف، تیک «نمایش در سایت» را بردارید — این کار فیلتر را از سایت عمومی برمی‌دارد و همهٔ رکوردها همان‌طور که هستند می‌مانند.',
  '{count} records have a value on “{label}”, so it cannot be deleted without orphaning them. Clear the “show on site” checkbox instead — that takes the filter off the public site and leaves every record as it is.':
    '{count} رکورد در «{label}» مقدار دارند و حذف آن، مقدار این رکوردها را بی‌صاحب می‌گذارد. به‌جای حذف، تیک «نمایش در سایت» را بردارید — این کار فیلتر را از سایت عمومی برمی‌دارد و همهٔ رکوردها همان‌طور که هستند می‌مانند.',
  'Save filter': 'ذخیرهٔ فیلتر',
  'Required on every record': 'برای هر رکورد الزامی است',
  'A record cannot be saved without a value on a required filter. A hidden filter is never required.':
    'رکوردی که در فیلتر الزامی مقدار نداشته باشد ذخیره نمی‌شود. فیلتر پنهان هیچ‌وقت الزامی نیست.',
  'A year is not a term: the public rail offers the years the records carry, newest first.':
    'سال گزینه نیست: فیلترهای سایت عمومی سال‌هایی را که رکوردها دارند نشان می‌دهند، جدیدترین در ابتدا.',
  'Add a filter': 'افزودن فیلتر',
  'Add filter': 'افزودن فیلتر',
  'Added. It is on the record form straight away.': 'اضافه شد. هم‌اکنون در فرم رکورد هست.',
  'URL key': 'کلید نشانی',
  'The URL parameter — ?region=… — and the name the records store values under. Lowercase letters, digits and hyphens. It cannot be changed afterwards; the labels can.':
    'پارامتر نشانی — ?region=… — و نامی که رکوردها مقدارها را زیر آن ذخیره می‌کنند. حروف کوچک انگلیسی، رقم و خط تیره. بعداً قابل تغییر نیست؛ برچسب‌ها هستند.',
  Kind: 'گونه',
  'How many values a record takes on it. It cannot be changed afterwards.':
    'اینکه هر رکورد چند مقدار در آن می‌گیرد. بعداً قابل تغییر نیست.',
  'Leave it off unless every record already has a value: a required filter refuses to save a record without one.':
    'تیک نزنید مگر اینکه همهٔ رکوردها از قبل مقدار داشته باشند: فیلتر الزامی رکورد بدون مقدار را ذخیره نمی‌کند.',
  'No filters yet. Add one in the filter editor above the list.':
    'هنوز فیلتری نیست. آن را در ویرایشگر فیلترها بالای فهرست اضافه کنید.',
  'A record can carry more than one.': 'هر رکورد می‌تواند بیش از یکی داشته باشد.',
  'Clear {label}': 'پاک‌کردن {label}',
  'One per filter of the public rail, in its order. They also head the facts table on the public page. The filters and their options are edited in the filter editor above the list.':
    'برای هر فیلتر سایت عمومی یکی، به همان ترتیب. این‌ها در صفحهٔ عمومی بالای جدول مشخصات هم می‌آیند. خود فیلترها و گزینه‌هایشان در ویرایشگر فیلترها بالای فهرست ویرایش می‌شوند.',
  'Rows for the facts table on the public page, after the filters and in this order — “Location: Tehran”, “Lead Architect: Mansoureh Moslehi”. Pick a label and give the value in English, in Persian or in both; a row with one language shows on that language’s page only. The labels themselves are managed under Fact labels.':
    'ردیف‌های جدول مشخصات در صفحهٔ عمومی، پس از فیلترها و به همین ترتیب — «موقعیت: تهران»، «معمار ارشد: منصوره مصلحی». یک برچسب انتخاب کنید و مقدار را به انگلیسی، فارسی یا هر دو بنویسید؛ ردیفی که فقط یک زبان دارد فقط در صفحهٔ همان زبان دیده می‌شود. خود برچسب‌ها در «برچسب‌های مشخصات» مدیریت می‌شوند.',
  'Shown in English only': 'فقط در صفحهٔ انگلیسی نمایش داده می‌شود',
  'Shown in Persian only': 'فقط در صفحهٔ فارسی نمایش داده می‌شود',
  'No facts yet. The table shows only the filters until one is added.':
    'هنوز مشخصاتی نیست. تا یکی اضافه نشود، جدول فقط فیلترها را نشان می‌دهد.',
  'Give the value in at least one language.': 'مقدار را دست‌کم به یک زبان بنویسید.',
  'A key is required.': 'کلید الزامی است.',
  'Keep a key under 32 characters.': 'کلید را کوتاه‌تر از ۳۲ نویسه نگه دارید.',
  'Lowercase letters, digits and hyphens, starting with a letter — “region”.':
    'حروف کوچک انگلیسی، رقم و خط تیره، با یک حرف در ابتدا — «region».',
  'That key is taken by the list itself — q, sort, dir, title, slug, order, actions and project are reserved.':
    'این کلید را خود فهرست به کار می‌برد — q، sort، dir، title، slug، order، actions و project رزرو شده‌اند.',

  /* ── Images, galleries, repeatable rows ─────────────────────────────────────────── */
  'That file is {size}. The limit is {limit}.': 'حجم این فایل {size} است. حد مجاز {limit} است.',
  '{size} MB': '{size} مگابایت',
  'View {item} larger': 'نمایش بزرگ‌تر {item}',
  'No {item}': 'بدون {item}',
  'Replace {item}': 'جایگزینی {item}',
  'Choose {item}': 'انتخاب {item}',
  'Drop a file here, or use the button. JPEG, PNG, WebP, AVIF or GIF, up to {limit}.':
    'فایل را این‌جا رها کنید یا از دکمه استفاده کنید. JPEG، PNG، WebP، AVIF یا GIF، تا {limit}.',
  'Uploading {item}': 'در حال بارگذاری {item}',
  'No images yet. The page shows no pictures until one is added.':
    'هنوز تصویری نیست. تا تصویری اضافه نشود، صفحه تصویری نشان نمی‌دهد.',
  'image {number}': 'تصویر {number}',
  'Image {number}': 'تصویر {number}',
  'Remove image {number}': 'حذف تصویر {number}',
  'Image {number} file': 'فایل تصویر {number}',
  'Add image': 'افزودن تصویر',
  'Remove {item} {number}': 'حذف {item} {number}',

  /* ── Videos (prompt 26) ─────────────────────────────────────────────────────────── */
  Videos: 'ویدیوها',
  "Optional. Shown in a Videos section on the entry's page, in this order. The file is stored on this server and played by the visitor's browser.":
    'اختیاری. در بخش ویدیوهای صفحهٔ این مدخل و به همین ترتیب نمایش داده می‌شود. فایل روی همین سرور نگه‌داری می‌شود و مرورگر بیننده آن را پخش می‌کند.',
  'Drag a row by its handle to reorder — or focus the handle and use the arrow keys. The order is saved with the record.':
    'برای جابه‌جایی، ردیف را از دستگیره‌اش بکشید — یا روی دستگیره فوکوس کنید و از کلیدهای جهت استفاده کنید. ترتیب همراه رکورد ذخیره می‌شود.',
  'No videos yet. The page shows no Videos section until one is added.':
    'هنوز ویدیویی نیست. تا ویدیویی اضافه نشود، صفحه بخش ویدیوها را نشان نمی‌دهد.',
  video: 'ویدیو',
  'video {number}': 'ویدیو {number}',
  'Video {number}': 'ویدیو {number}',
  'Remove video {number}': 'حذف ویدیو {number}',
  'Video {number} file': 'فایل ویدیو {number}',
  'Add video': 'افزودن ویدیو',
  Poster: 'پوستر',
  poster: 'پوستر',
  'Optional. The picture shown before the video plays. Without one, most browsers show the first frame and Safari on an iPhone shows a dark frame.':
    'اختیاری. تصویری که پیش از پخش ویدیو نمایش داده می‌شود. بدون آن، بیشتر مرورگرها نخستین قاب ویدیو را نشان می‌دهند و سافاری در آیفون قابی تیره.',
  Caption: 'شرح',
  'Optional in both languages. Shown under the video, on that language’s page only.':
    'در هر دو زبان اختیاری است. زیر ویدیو و فقط در صفحهٔ همان زبان نمایش داده می‌شود.',
  'Uploaded {item}': '{item} بارگذاری‌شده',
  'Cancel upload': 'لغو بارگذاری',
  'Drop a video here, or use the button. MP4 or WebM, up to {limit}. MP4 with H.264 video and AAC audio plays in every browser.':
    'ویدیو را این‌جا رها کنید یا از دکمه استفاده کنید. MP4 یا WebM، تا {limit}. فایل MP4 با ویدیوی H.264 و صدای AAC در همهٔ مرورگرها پخش می‌شود.',
  'Add {item}': 'افزودن {item}',

  /* ── A PDF on a design work (prompt 27) ─────────────────────────────────────────── */
  PDF: 'PDF',

  /* ── The page's layout (prompt 28, `DetailLayoutField`) ─────────────────────────── */
  'Page layout': 'چیدمان صفحه',
  'How the public page is laid out. The title and what sits under it always come first.':
    'صفحهٔ عمومی چگونه چیده شود. عنوان و آنچه زیر آن است همیشه اول می‌آید.',
  Layout: 'چیدمان',
  Vertical: 'عمودی',
  'Two columns': 'دو ستونه',
  'Vertical: one column, the sections in the order below. Two columns: the photographs, the facts and the text on one side, the PDF or the videos on the other — without a PDF or videos the page stays vertical.':
    'عمودی: یک ستون، بخش‌ها به ترتیب فهرست زیر. دو ستونه: تصاویر، مشخصات و متن در یک سو و PDF یا ویدیوها در سوی دیگر — بدون PDF یا ویدیو صفحه عمودی می‌ماند.',
  'Section order': 'ترتیب بخش‌ها',
  'The sections of the public page, top to bottom, under the title. Move a section up or down with its buttons; the order is saved with the record.':
    'بخش‌های صفحهٔ عمومی، از بالا به پایین، زیر عنوان. هر بخش را با دکمه‌هایش بالا یا پایین ببرید؛ ترتیب همراه رکورد ذخیره می‌شود.',
  Photos: 'تصاویر',
  Note: 'یادداشت',
  Up: 'بالا',
  Down: 'پایین',
  'Move {section} up': 'بردن «{section}» به بالا',
  'Move {section} down': 'بردن «{section}» به پایین',
  '{section}: position {position} of {total}': '«{section}»: جایگاه {position} از {total}',
  'Choose a layout.': 'یک چیدمان انتخاب کنید.',
  'Every section must appear exactly once.': 'هر بخش باید دقیقاً یک بار بیاید.',

  /* ── The cover switch (prompt 31, `ShowCoverField`) ─────────────────────────────── */
  'Show the cover image on this page': 'نمایش تصویر کاور در این صفحه',
  'Turn this off when the PDF or the videos should be the first thing a visitor sees. The card on the list page keeps its cover either way.':
    'وقتی می‌خواهید PDF یا ویدیوها نخستین چیزی باشند که بازدیدکننده می‌بیند، این گزینه را خاموش کنید. کارت در صفحهٔ فهرست در هر حال تصویر کاورش را نگه می‌دارد.',
  'PDF file': 'فایل PDF',
  'Optional. One PDF for the work — a presentation, a set of drawings — shown on its page after the description, the same file in both languages. It is stored on this server.':
    'اختیاری. یک PDF برای این اثر — یک ارائه، یک مجموعه نقشه — که در صفحهٔ اثر پس از توضیحات نمایش داده می‌شود و در هر دو زبان همان فایل است. فایل روی همین سرور نگه‌داری می‌شود.',
  'Open PDF': 'باز کردن PDF',
  "Drop a PDF here, or use the button. Up to {limit}. Shown on the work's page in a viewer, with a download link.":
    'PDF را این‌جا رها کنید یا از دکمه استفاده کنید. تا {limit}. در صفحهٔ اثر در یک نمایشگر، همراه با پیوند دانلود، نمایش داده می‌شود.',

  /* ── Reordering (the drag handle and its screen-reader announcements) ───────────── */
  'Reorder {name}': 'جابه‌جایی {name}',
  'this {noun}': 'این {noun}',
  'To reorder a {noun}, press space or enter on its reorder button. While moving, use the arrow keys to change its position, space or enter to drop it there, and escape to cancel.':
    'برای جابه‌جایی {noun}، روی دکمهٔ جابه‌جایی آن Space یا Enter را بزنید. هنگام جابه‌جایی با کلیدهای جهت جایگاهش را تغییر دهید، با Space یا Enter رهایش کنید و با Escape لغو کنید.',
  'Picked up {name}. It is at position {position} of {total}. Use the arrow keys to move it, space to drop it, escape to cancel.':
    '{name} برداشته شد. در جایگاه {position} از {total} است. با کلیدهای جهت جابه‌جایش کنید، با Space رهایش کنید و با Escape لغو کنید.',
  '{name} would move to position {position} of {total}.':
    '{name} به جایگاه {position} از {total} می‌رود.',
  '{name} dropped at position {position} of {total}. Saving the new order.':
    '{name} در جایگاه {position} از {total} رها شد. ترتیب جدید در حال ذخیره است.',
  '{name} was returned to position {position}.': '{name} به جایگاه {position} برگشت.',
  'Reordering cancelled. {name} is back at position {position}.':
    'جابه‌جایی لغو شد. {name} به جایگاه {position} برگشت.',

  /* ── The lightbox ───────────────────────────────────────────────────────────────── */
  'Image viewer': 'نمایشگر تصویر',
  Previous: 'قبلی',
  Next: 'بعدی',
  'Image carousel': 'نوار تصاویر',
  'Zoom in': 'بزرگ‌نمایی',
  'Zoom out': 'کوچک‌نمایی',
  'Enter full screen': 'تمام‌صفحه',
  'Exit full screen': 'خروج از تمام‌صفحه',
  Thumbnails: 'تصاویر کوچک',

  /* ── Messages written by the schemas and Server Actions ─────────────────────────── */
  'A slug is required.': 'نامک الزامی است.',
  'An English title is required.': 'عنوان انگلیسی الزامی است.',
  'A Persian title is required — it is no longer copied from the English one on save.':
    'عنوان فارسی الزامی است — دیگر هنگام ذخیره از روی انگلیسی پر نمی‌شود.',
  'Lowercase words separated by single hyphens.':
    'کلمه‌های لاتین با حروف کوچک که با یک خط تیره از هم جدا شده‌اند.',
  'Lowercase words separated by single hyphens — qeytarieh-08-residence.':
    'کلمه‌های لاتین با حروف کوچک که با یک خط تیره از هم جدا شده‌اند — qeytarieh-08-residence.',
  'lowercase words separated by single hyphens':
    'کلمه‌های لاتین با حروف کوچک که با یک خط تیره از هم جدا شده‌اند',
  'expected a year': 'یک سال وارد کنید',
  'expected a number': 'یک عدد وارد کنید',
  'expected a decimal': 'یک عدد اعشاری وارد کنید',
  'digits only, optionally leading +': 'فقط رقم، با علامت + در ابتدا در صورت نیاز',
  'invalid date': 'تاریخ نامعتبر',
  'Enter a valid email address.': 'یک نشانی ایمیل معتبر وارد کنید.',
  'Enter the administrator password.': 'رمز عبور مدیر را وارد کنید.',
  'That is not an uploaded image path.': 'این مسیر یک تصویر بارگذاری‌شده نیست.',
  'That is not an uploaded video path.': 'این مسیر یک ویدیوی بارگذاری‌شده نیست.',
  'That is not an uploaded PDF path.': 'این مسیر یک PDF بارگذاری‌شده نیست.',
  'A title, or leave the whole card unedited.':
    'یک عنوان بنویسید، یا کل کارت را دست‌نخورده بگذارید.',
  'Not one of the five sections.': 'این یکی از بخش‌های صفحهٔ اصلی نیست.',
  'A value is required.': 'مقدار الزامی است.',
  'An English label is required.': 'برچسب انگلیسی الزامی است.',
  'A Persian label is required.': 'برچسب فارسی الزامی است.',
  'Keep a value under 64 characters.': 'مقدار باید کمتر از 64 نویسه باشد.',
  'Enter a decimal, e.g. 35.8112.': 'یک عدد اعشاری وارد کنید، مثلاً 35.8112.',
  'No file was sent.': 'فایلی فرستاده نشد.',
  'The file was empty.': 'فایل خالی بود.',
  'That file is not a JPEG, PNG, WebP, AVIF or GIF image.':
    'این فایل تصویر JPEG، PNG، WebP، AVIF یا GIF نیست.',
  /* `/api/uploads/video` (prompt 26). */
  'That file is not an MP4 or WebM video.': 'این فایل ویدیوی MP4 یا WebM نیست.',
  'That is a QuickTime (.mov) file. Export it as MP4 (H.264) and upload that.':
    'این یک فایل QuickTime (.mov) است. آن را با فرمت MP4 (H.264) خروجی بگیرید و همان را بارگذاری کنید.',
  'The upload was interrupted. Try again.': 'بارگذاری قطع شد. دوباره امتحان کنید.',
  /* `/api/uploads/pdf` (prompt 27). */
  'That file is not a PDF.': 'این فایل PDF نیست.',
  /* Words the patterns below put inside a sentence. */
  'cover image': 'تصویر کاور',
  portrait: 'پرتره',
  socials: 'شبکه‌های اجتماعی',
  team: 'تیم',
  facts: 'مشخصات',
  founders: 'بنیان‌گذاران',
  stats: 'آمار',
  alumni: 'همکاران پیشین',
  awards: 'جوایز',
  chapters: 'فصل‌ها',
  type: 'نوع',
  status: 'وضعیت',
  scale: 'مقیاس',
  category: 'دسته',

  /* `@/common/errors` — `mapError`'s defaults, and `ErrorState`'s own words. */
  'Network error. Check your connection.': 'خطای شبکه. اتصال خود را بررسی کنید.',
  'The submitted data is not valid.': 'داده‌های ارسال‌شده معتبر نیستند.',
  'Please sign in to continue.': 'برای ادامه وارد شوید.',
  'You do not have permission to do that.': 'اجازهٔ این کار را ندارید.',
  'Not found.': 'پیدا نشد.',
  'That item already exists.': 'این مورد از قبل وجود دارد.',
  'Too many requests. Try again shortly.': 'درخواست‌ها بیش از حد است. کمی بعد دوباره امتحان کنید.',
  'Server error. Please try again.': 'خطای سرور. لطفاً دوباره امتحان کنید.',
  'The service is temporarily unavailable. Please try again.':
    'سرویس موقتاً در دسترس نیست. لطفاً دوباره امتحان کنید.',
  /* ── Fact labels and fact rows (prompt 21) ────────────────────────────────────── */
  'Fact labels': 'برچسب‌های مشخصات',
  'The labels of the extra rows in a detail page’s facts table — Lead Architect, Photographer, Structure — in both languages.':
    'برچسب ردیف‌های افزودهٔ جدول مشخصات در صفحهٔ هر رکورد — معمار ارشد، عکاس، سازه — به هر دو زبان.',
  'The labels of the extra rows in a detail page’s facts table — Lead Architect, Photographer, Structure. A project, design work or media entry picks a label here and gives it a value in its own form, under Facts. Renaming a label changes every page that uses it.':
    'برچسب ردیف‌های افزودهٔ جدول مشخصات در صفحهٔ هر رکورد — معمار ارشد، عکاس، سازه. هر پروژه، اثر طراحی یا مدخل رسانه در فرم خودش، در بخش مشخصات، یکی از این برچسب‌ها را برمی‌گزیند و مقدارش را می‌نویسد. تغییر نام یک برچسب همهٔ صفحه‌هایی را که از آن استفاده می‌کنند تغییر می‌دهد.',
  '{count} label': '{count} برچسب',
  '{count} labels': '{count} برچسب',
  label: 'برچسب',
  Label: 'برچسب',
  'fact label': 'برچسب مشخصات',
  'Add a fact label': 'افزودن برچسب مشخصات',
  'Add label': 'افزودن برچسب',
  'Added. It is selectable on the record forms straight away.':
    'اضافه شد. هم‌اکنون در فرم‌های رکوردها قابل انتخاب است.',
  'No fact labels yet. Add the first one above.':
    'هنوز برچسبی نیست. نخستین برچسب را در بالا اضافه کنید.',
  'On the site': 'در سایت',
  'Saved. Every page using it already shows the new text.':
    'ذخیره شد. همهٔ صفحه‌هایی که از آن استفاده می‌کنند هم‌اکنون متن تازه را نشان می‌دهند.',
  'Used by {count} record, so it cannot be deleted. Hide it instead: clear “On the site” and its rows leave every page while the record keeps its value.':
    '{count} رکورد از این برچسب استفاده می‌کند، پس حذف نمی‌شود. به‌جای حذف پنهانش کنید: تیک «در سایت» را بردارید تا ردیف‌هایش از همهٔ صفحه‌ها برداشته شوند و مقدار رکورد سر جایش بماند.',
  'Used by {count} records, so it cannot be deleted. Hide it instead: clear “On the site” and its rows leave every page while the records keep their values.':
    '{count} رکورد از این برچسب استفاده می‌کنند، پس حذف نمی‌شود. به‌جای حذف پنهانش کنید: تیک «در سایت» را بردارید تا ردیف‌هایش از همهٔ صفحه‌ها برداشته شوند و مقدار رکوردها سر جایش بماند.',
  'Keep a label under 64 characters.': 'برچسب را کوتاه‌تر از ۶۴ نویسه نگه دارید.',
  'Another fact label already has this English text.': 'برچسب دیگری همین متن انگلیسی را دارد.',
  'Another fact label already has this Persian text.': 'برچسب دیگری همین متن فارسی را دارد.',
  'Fact rows': 'ردیف‌های مشخصات',
  fact: 'مشخصه',
  'fact {number}': 'مشخصهٔ {number}',
  'Fact {number}': 'مشخصهٔ {number}',
  'Remove fact {number}': 'حذف مشخصهٔ {number}',
  'Add fact': 'افزودن مشخصه',
  'Choose a fact label': 'یک برچسب برگزینید',
  'Choose a fact label.': 'یک برچسب برگزینید.',
  '{label} (hidden)': '{label} (پنهان)',
  'Missing label #{id}': 'برچسب ناموجود #{id}',
  'Value · English': 'مقدار · انگلیسی',
  'Value · Persian': 'مقدار · فارسی',
  'Other facts': 'مشخصات دیگر',

  /* ── Team (prompt 23) ──────────────────────────────────────────────────────────── */
  'The people under the portrait on /about: name, role and photograph, in both languages.':
    'افرادی که زیر پرترهٔ صفحهٔ /about می‌آیند: نام، سمت و عکس، به هر دو زبان.',
  'The people in the Team section under the portrait on /about, in this order. Each has a name, an optional role and a photograph; a member with no photograph shows the placeholder picture. Clear “On the site” to take someone off the page without deleting them.':
    'افراد بخش «تیم» زیر پرترهٔ صفحهٔ /about، به همین ترتیب. هر کدام نام، سمتی اختیاری و عکسی دارند؛ عضوی که عکس ندارد تصویر پیش‌فرض را نشان می‌دهد. برای برداشتن کسی از صفحه بدون حذف او، تیک «در سایت» را بردارید.',
  '{count} member': '{count} عضو',
  '{count} members': '{count} عضو',
  member: 'عضو',
  'team member': 'عضو تیم',
  'No team members yet. Add the first one above.':
    'هنوز عضوی نیست. نخستین عضو را در بالا اضافه کنید.',
  'Show {name} on the site': 'نمایش {name} در سایت',
  'Add a team member': 'افزودن عضو تیم',
  'Add member': 'افزودن عضو',
  'Save member': 'ذخیرهٔ عضو',
  'Added, last in the list. /about already shows them.':
    'اضافه شد، در انتهای فهرست. صفحهٔ /about هم‌اکنون او را نشان می‌دهد.',
  'Saved. /about already shows it, in both languages.':
    'ذخیره شد. صفحهٔ /about هم‌اکنون آن را به هر دو زبان نشان می‌دهد.',
  Name: 'نام',
  Role: 'سمت',
  'Optional. Shown under the name, in a lighter grey.':
    'اختیاری. زیر نام، با خاکستری روشن‌تر نمایش داده می‌شود.',
  Photograph: 'عکس',
  photograph: 'عکس',
  'Shown square, cropped from the centre. A click on it opens the photograph whole.':
    'به‌صورت مربع و بریده از میانه نمایش داده می‌شود. با کلیک روی آن عکس کامل باز می‌شود.',
  'Photograph description': 'توضیح عکس',
  'What the photograph shows — read aloud in place of it. Required once there is a photograph.':
    'آنچه عکس نشان می‌دهد — به‌جای عکس خوانده می‌شود. وقتی عکس دارد الزامی است.',
  'An English name is required.': 'نام انگلیسی الزامی است.',
  'A Persian name is required.': 'نام فارسی الزامی است.',
  'Keep a name under 120 characters.': 'نام را کوتاه‌تر از ۱۲۰ نویسه نگه دارید.',
  'Keep a role under 120 characters.': 'سمت را کوتاه‌تر از ۱۲۰ نویسه نگه دارید.',
  'Describe the photograph in English — a picture with no alt text is invisible to anyone who cannot see it.':
    'عکس را به انگلیسی توضیح دهید — تصویری که توضیح ندارد برای کسی که آن را نمی‌بیند وجود ندارد.',
  'Describe the photograph in Persian. It is not filled in from the English — a Persian screen reader would read out an English sentence.':
    'عکس را به فارسی توضیح دهید. از روی انگلیسی پر نمی‌شود — صفحه‌خوان فارسی جملهٔ انگلیسی را می‌خواند.',

  /* ── About (prompt 35) ──────────────────────────────────────────────────────────── */
  About: 'درباره',
  'The about page: the introduction, the profile and its portrait, and the co-founders, in both languages. One record.':
    'صفحهٔ درباره: معرفی، نمایه و پرترهٔ آن، و هم‌بنیان‌گذاران، به هر دو زبان. یک رکورد.',
  'The fields start with what /about shows now, each language from its own: nothing is copied from the English into the Persian. A field left empty shows the built-in wording again. The team is edited under Team.':
    'فیلدها با آنچه صفحهٔ /about هم‌اکنون نشان می‌دهد پر شده‌اند، هر زبان از متن خودش: چیزی از انگلیسی به فارسی کپی نمی‌شود. فیلدی که خالی بماند دوباره متن پیش‌فرض را نشان می‌دهد. تیم در بخش «تیم» ویرایش می‌شود.',
  Introduction: 'معرفی',
  Lead: 'پاراگراف آغازین',
  'The large paragraph at the top of the page.': 'پاراگراف بزرگ بالای صفحه.',
  Disciplines: 'زمینه‌های کار',
  'Based in': 'محل دفتر',
  Profile: 'نمایه',
  'Profile heading': 'عنوان نمایه',
  'Founder — shown first under Co-founders': 'بنیان‌گذار — نخستین ردیف زیر «هم‌بنیان‌گذاران»',
  'Not shown on the page since the founder moved into Co-founders.':
    'از وقتی بنیان‌گذار به «هم‌بنیان‌گذاران» رفت، در صفحه نمایش داده نمی‌شود.',
  Biography: 'زندگی‌نامه',
  'Separate paragraphs with an empty line.': 'پاراگراف‌ها را با یک خط خالی از هم جدا کنید.',
  Portrait: 'پرتره',
  'Built-in portrait — shown until you upload one':
    'پرترهٔ پیش‌فرض — تا وقتی پرتره‌ای بارگذاری نکنید نمایش داده می‌شود',
  'Shown beside the profile, cropped to its frame from the centre. A click on it opens the photograph whole.':
    'کنار نمایه، بریده از میانه در قاب خود نمایش داده می‌شود. با کلیک روی آن عکس کامل باز می‌شود.',
  'Portrait description': 'توضیح پرتره',
  'What the portrait shows — read aloud in place of it. Change it when you upload a new one. Required once there is an uploaded portrait.':
    'آنچه پرتره نشان می‌دهد — به‌جای آن خوانده می‌شود. وقتی پرترهٔ تازه‌ای بارگذاری می‌کنید آن را هم عوض کنید. وقتی پرتره‌ای بارگذاری شده باشد الزامی است.',
  'Co-founders': 'هم‌بنیان‌گذاران',
  'Shown on /about in a closed “Co-founders” section above the team, in this order. A co-founder’s photograph is uploaded once, on the English list.':
    'در صفحهٔ /about، در بخش بستهٔ «هم‌بنیان‌گذاران» بالای تیم، به همین ترتیب نمایش داده می‌شوند. عکس هر هم‌بنیان‌گذار یک بار، در فهرست انگلیسی، بارگذاری می‌شود.',
  'Co-founders · English': 'هم‌بنیان‌گذاران · انگلیسی',
  'Co-founders · Persian': 'هم‌بنیان‌گذاران · فارسی',
  'Co-founder': 'هم‌بنیان‌گذار',
  'co-founders': 'هم‌بنیان‌گذاران',
  'Give every co-founder a name.': 'برای هر هم‌بنیان‌گذار نامی بنویسید.',
  'Describe the portrait in English — a picture with no alt text is invisible to anyone who cannot see it.':
    'پرتره را به انگلیسی توضیح دهید — تصویری که توضیح ندارد برای کسی که آن را نمی‌بیند وجود ندارد.',
  'Describe the portrait in Persian. It is not filled in from the English — a Persian screen reader would read out an English sentence.':
    'پرتره را به فارسی توضیح دهید. از روی انگلیسی پر نمی‌شود — صفحه‌خوان فارسی جملهٔ انگلیسی را می‌خواند.',

  'Something went wrong. Please try again.': 'مشکلی پیش آمد. لطفاً دوباره امتحان کنید.',
  'Something went wrong': 'مشکلی پیش آمد',
  Error: 'خطا',
  'Network error': 'خطای شبکه',
};

/** A word inside a pattern's sentence, translated when the table has it. */
const word = (english: string): string => FA[english] ?? english;

/**
 * Messages that carry a value. Tried in order after an exact lookup misses; the first
 * match wins. Each replacement receives the regex's capture groups.
 */
export const FA_PATTERNS: ReadonlyArray<readonly [RegExp, (...groups: string[]) => string]> = [
  /* Prompt 24 — the filter check (`filterIssues`, `requireFilters`) and the axis actions. */
  [/^Choose a value for “(.+)”\.$/, label => `برای «${word(label)}» مقداری انتخاب کنید.`],
  [/^Only one value for “(.+)”\.$/, label => `«${word(label)}» فقط یک مقدار می‌پذیرد.`],
  [
    /^(.+) (?:is not a|are not) “(.+)” term\. Add it in the taxonomy editor above the list first\.$/,
    (values, label) =>
      `${values} در «${word(label)}» گزینه نیست. نخست آن را در ویرایشگر فیلترها بالای فهرست اضافه کنید.`,
  ],
  [
    /^“(.+)” is not a filter of this record\. Add it in the filter editor above the list first\.$/,
    key =>
      `«${key}» فیلتری از این رکورد نیست. نخست آن را در ویرایشگر فیلترها بالای فهرست اضافه کنید.`,
  ],
  [
    /^“(.+)” is already a filter of this subject\.$/,
    key => `«${key}» از قبل یک فیلتر این بخش است.`,
  ],
  [
    /^“(.+)” is not a term axis of this subject\.$/,
    key => `«${key}» محوری با گزینه در این بخش نیست.`,
  ],
  [
    /^Add the (.+) in Persian too\. It is no longer copied from the English list on save, so leaving this empty publishes a Persian page without it\.$/,
    subject =>
      `${word(subject)} را به فارسی هم اضافه کنید. دیگر هنگام ذخیره از روی فهرست انگلیسی پر نمی‌شود و اگر خالی بماند صفحهٔ فارسی بدون آن منتشر می‌شود.`,
  ],
  [
    /^Describe the (.+) in English — a picture with no alt text is invisible to anyone who cannot see it\.$/,
    subject =>
      `${word(subject)} را به انگلیسی توضیح دهید — تصویری که توضیح ندارد برای کسی که آن را نمی‌بیند وجود ندارد.`,
  ],
  [
    /^Describe the (.+) in Persian\. It is not filled in from the English — a Persian screen reader would read out an English sentence\.$/,
    subject =>
      `${word(subject)} را به فارسی توضیح دهید. از روی انگلیسی پر نمی‌شود — صفحه‌خوان فارسی جملهٔ انگلیسی را می‌خواند.`,
  ],
  [/^Image (\d+) needs a Persian description\.$/, n => `تصویر ${n} به توضیح فارسی نیاز دارد.`],
  [/^Image (\d+) needs an English description\.$/, n => `تصویر ${n} به توضیح انگلیسی نیاز دارد.`],
  [
    /^A four-digit year between (\d+) and (\d+)\.$/,
    (min, max) => `یک سال چهاررقمی بین ${min} و ${max}.`,
  ],
  [/^That file is larger than (\d+) MB\.$/, n => `حجم این فایل بیش از ${n} مگابایت است.`],
  [
    /^That image is (\d+)×(\d+)\. The limit is (\d+) pixels on either side\.$/,
    (w, h, limit) => `ابعاد این تصویر ${w}×${h} است. حد مجاز ${limit} پیکسل در هر ضلع است.`,
  ],
  [
    /^“(.+)” is already a (\w+) term\.$/,
    (value, axis) => `«${value}» از قبل یک گزینهٔ ${word(axis)} است.`,
  ],
  [
    /^Describe (.+)'s portrait — an undescribed photograph is not rendered at all\.$/,
    name => `پرترهٔ ${name} را توضیح دهید — عکسی که توضیح ندارد اصلاً نمایش داده نمی‌شود.`,
  ],
  [
    /^Fact label #(\d+) does not exist\. Add it under Fact labels first, or remove the row\.$/,
    id =>
      `برچسب مشخصات #${id} وجود ندارد. نخست آن را در «برچسب‌های مشخصات» اضافه کنید، یا ردیف را حذف کنید.`,
  ],
  [
    /^Fact labels (.+) do not exist\. Add them under Fact labels first, or remove the rows\.$/,
    ids =>
      `برچسب‌های مشخصات ${ids} وجود ندارند. نخست آن‌ها را در «برچسب‌های مشخصات» اضافه کنید، یا ردیف‌ها را حذف کنید.`,
  ],
  /* Zod's own English, for a check the schemas left to its defaults. */
  [/^Invalid input/, () => 'مقدار نامعتبر است.'],
  [/^Too small/, () => 'مقدار خیلی کوتاه یا کوچک است.'],
  [/^Too big/, () => 'مقدار خیلی بلند یا بزرگ است.'],
];
