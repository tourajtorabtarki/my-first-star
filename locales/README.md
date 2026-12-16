# بستهٔ زبان خودت را بساز 🌍 — Build your own language pack

هلو بپر تو گلو: **دانلود ← ترجمه ← وارد کردن** (حداکثر سه قدم).

Peach, jump in the throat: **download → translate → import** (three steps at most).

## قدم‌ها / Steps

1. قالب خالی `template.json` را از داخل برنامه دانلود کن. / Download the blank `template.json` from inside the app.
2. متن‌ها را به زبان خودت ترجمه کن؛ `meta.code` و `meta.name` و `meta.dir` (`rtl` یا `ltr`) را درست بنویس. قالب‌های سازنده (`tpl*`) را هم ترجمه کن تا معرفی‌نامه به زبان تو ساخته شود. / Translate the texts; set `meta.code`, `meta.name` and `meta.dir`. Translate the generator templates (`tpl*`) too, so the introduction is built in your language.
3. فایل را داخل برنامه وارد کن؛ کل برنامه با جهت درست عوض می‌شود. / Import the file in the app; the whole app switches with the right direction.

## قانون‌ها / Rules

- کلید گمشده یا خالی انگلیسی می‌ماند. / Missing or empty keys stay English.
- جمله‌های ایمنی (`safety`) فقط پس از بازبینی **نفر دوم** ترجمه می‌شوند؛ تا آن زمان `meta.safetyReviewed` باید `false` بماند و برنامه جمله‌های ایمنی را انگلیسی نگه می‌دارد. / Safety sentences are translated only after **second-person** review; until then keep `meta.safetyReviewed: false` and the app keeps safety strings in English.
- زبان تازه با تقاضای واقعی مردم ساخته می‌شود، نه حدس. / A new language is built on real demand, not guesses.
- بستهٔ ویرایش‌شده را می‌توانی خروجی بگیری و برای دیگران بفرستی. / Export your edited pack and share it.

استاندارد کامل: [docs/LANGUAGE-PACK-STANDARD.md](../docs/LANGUAGE-PACK-STANDARD.md)
