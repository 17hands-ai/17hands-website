/*
 * English and Russian for every screen of /blodgetts2026. Loaded first.
 *   - Static text: elements with data-i18n="key" (textContent), data-i18n-attr="attr:key;attr:key".
 *     A value with **double stars** gets those parts in <strong>, built with DOM nodes (no HTML).
 *   - Script text: BlodgettsI18n.t(key, vars). Scripts re-render via BlodgettsI18n.onChange(fn).
 * The choice is remembered; the first visit follows the browser's language.
 */
(() => {
  "use strict";

  const STRINGS = {
    en: {
      "doc.title": "The Blodgetts · 2026",
      "lang.switch": "RU",
      "lang.switchLabel": "Переключить на русский",
      "snow.label": "Snow",
      "snow.level0": "No snow",
      "snow.level1": "Light",
      "snow.level2": "Snowy",
      "snow.level3": "Heavy",
      "snow.level4": "Blizzard!",
      "music.label": "Music",
      "music.play": "Play music: {title}",

      "hack.srTitle": "A pretend hacking screen. It's a joke, nothing is happening.",
      "hack.skip": "Skip",
      "hack.line1": "> Connecting to your phone|OK",
      "hack.line2": "> Bypassing firewall (it was a candy cane)|OK",
      "hack.line3": "> Accessing cookies 🍪|3 gingerbread, 1 half-eaten sugar cookie",
      "hack.line4": "> Accessing Christmas stockings 🧦|2 candy canes, 1 lump of coal (?!)",
      "hack.line5": "> Downloading wish list|“world peace”, “AirPods”",
      "hack.line6": "> Locating bank account|FOUND",
      "hack.line7": "> Transferring $217,017.17 to North Pole Holdings LLC",
      "hack.line8": "> 3… 2… 1…",
      "hack.line9": "> TRANSFER COMPLETE ✔",
      "hack.punch": "You're starting the new year $217,000 lighter. Think of it as a New Year's resolution. 💸",
      "hack.save": "😱 Oh no! Save me!",

      "lesson.gotcha": "🎅 GOTCHA!",
      "lesson.title": "Relax, nothing happened. But it could have. 😅",
      "lesson.text": "You scanned a QR code on a card and opened the link without checking where it goes. That's exactly how real scams start. It even has a name: **quishing**.",
      "lesson.tip1": "**Check before you tap.** Your camera shows the address a QR code opens. Ours goes to 17hands.ai.",
      "lesson.tip2": "**Never type passwords or bank details** on a page you reached from a link or a code.",
      "lesson.tip3": "**Not sure? Ask the sender**, another way: call or text them.",
      "lesson.more": "🎄 I share more friendly tips like these on [Instagram, @17hands.ai](ig). And if you're curious what else I've been building for small businesses and our community, [take a peek at 17hands.ai](site).",
      "lesson.next": "Now, the actual reason you're here →",

      "card.alt": "Our Christmas card: Merry Christmas and Happy New 2027 Year! From our family to yours, the Blodgett Family.",
      "card.altFixed": "Our Christmas card, fixed: Merry Christmas and Happy New Year 2027! From our family to yours, the Blodgett Family.",
      "card.wordNum": "The word “2027” on the card",
      "card.wordYear": "The word “Year” on the card",
      "card.title": "Wait… did you notice something funny on our card? 👀",
      "card.tap": "Tap around the card to point it out.",
      "card.miss1": "Not quite! Look at the greeting. 👀",
      "card.miss2": "Warmer… read “Happy New … Year” slowly. 🤓",
      "card.miss3": "So close! Something in that line is in the wrong order. 🔄",
      "card.giveUp": "I give up 🙈",
      "card.caughtBig": "Congrats, you found it! 🎉",
      "card.caughtText": "“Happy New 2027 Year”? Totally on purpose. We had to find out who actually reads our cards, and you passed with flying colors.",
      "card.missedBig": "Look again… 👀",
      "card.missedText": "“Happy New 2027 Year.” Yep. Totally on purpose. It was a test to see who reads our cards. (Don't worry, we won't tell Santa.)",
      "card.fixedBig": "There. Fixed it. Virtually. ✨",
      "card.fixedText": "Santa checks his list twice. We checked our card… once.",
      "card.toCode": "Now, enter the code from your card 🔐",
      "card.toRecap": "Now, let's open our year 🎄",
      "card.announce": "The card now reads: Happy New Year 2027.",
      "intro.skip": "Skip the intro",

      "lock.title": "The Blodgetts",
      "lock.lede": "Happy Holidays! Our year is inside. Enter the code from your card to open it.",
      "lock.label": "Family code",
      "lock.placeholder": "Code from your card",
      "lock.open": "Open",
      "lock.empty": "Enter the code from your card.",
      "lock.opening": "Opening…",
      "lock.wrong": "That's not quite it. Check the code on your card.",
      "lock.rate": "Too many tries. Please wait 15 minutes and try again.",
      "lock.again": "Please enter the code again.",
      "err.generic": "Something went wrong. Please try again.",
      "err.offline": "Couldn't reach the page. Check your connection and try again.",
      "err.server": "The page is having a moment. Please try again soon.",

      "recap.defaultTitle": "The Blodgetts' year in review",
      "recap.empty": "We're still putting our stories together. Check back soon!",
      "recap.ourYear": "Our year",
      "recap.highlights": "Highlights",
      "recap.footer": "Made with love · ",
      "tree.title": "Our tree",
      "tree.replay": "Paint it again",
      "tree.hint": "Tap a photo ornament to open each of our years.",
      "tree.jokeHint": "Psst… the shiny painted ornaments tell Christmas jokes. Tap one! 🎄😄",
      "tree.hintEmpty": "Our photos and stories are on their way. Tap an ornament to peek.",
      "tree.allOfUs": "All of us",
      "tree.comingSoon": "Coming soon",
      "tree.openTogether": "Open our year together",
      "tree.openPerson": "Open {name}'s year",
      "tree.openSoon": "A family member's year, coming soon",
      "story.close": "Close",
      "story.together": "Our year together",
      "story.soonFamily": "Our family photo and story are on their way. Check back soon!",
      "story.soonPerson": "This ornament's story is on its way. Check back soon!",
      "story.favorites": "{name}'s favorites",
      "story.toHighlights": "See our highlights",

      "note.eyebrow": "Say hello",
      "note.title": "Leave us a note",
      "note.lede": "We'd love to hear from you. Only our family reads these.",
      "note.name": "Your name",
      "note.message": "Your note",
      "note.send": "Send note",
      "note.fine": "We keep your name and note so we can read them, plus your email if you ask for a card. Nothing else about you is stored.",
      "note.needName": "Add your name.",
      "note.needMessage": "Write a note.",
      "note.sending": "Sending…",
      "note.thanks": "Thank you! Your note is on its way to us.",
      "note.offline": "Couldn't send. Check your connection and try again.",
      "note.rate": "Thank you! That's a lot of notes for one hour. Please try again later.",
      "story.photos": "Photos, swipe to see more",
      "story.photo": "Photo",
      "story.enlarge": "Open photo: {what}",
      "joke.label": "A painted ornament: tap for a Christmas joke",
      "joke.reveal": "Tell me! 🤔",
      "joke.next": "Another one 🎲",
      "joke.1.q": "What do you call Santa's helpers?",
      "joke.1.a": "Subordinate Clauses! 🎅",
      "joke.2.q": "Why did the Christmas tree go to the barber?",
      "joke.2.a": "It needed a little trim. ✂️",
      "joke.3.q": "What do snowmen eat for breakfast?",
      "joke.3.a": "Frosted Flakes! ⛄",
      "joke.4.q": "What kind of music do elves like best?",
      "joke.4.a": "Wrap music! 🎁",
      "joke.5.q": "Why is it so cold at Christmas?",
      "joke.5.a": "Because it's in Decemberrrrr! 🥶",
      "joke.6.q": "What do you get when you cross a snowman with a vampire?",
      "joke.6.a": "Frostbite! 🧛",
      "joke.7.q": "How do sheep say Merry Christmas?",
      "joke.7.a": "Fleece Navidad! 🐑",
      "joke.8.q": "What did the gingerbread man put on his bed?",
      "joke.8.a": "A cookie sheet! 🍪",
      "joke.9.q": "Why is a Christmas tree bad at knitting?",
      "joke.9.a": "It keeps dropping its needles! 🧶",
      "joke.10.q": "What do you call a cat on the beach at Christmas?",
      "joke.10.a": "Sandy Claws! 🐱",
      "joke.11.q": "What did the ornament say to the Christmas tree?",
      "joke.11.a": "Thanks for letting me hang out! 🎄",
      "gift.tag": "Want a card like this?",
      "gift.label": "A present under the tree: want an interactive card like this one?",
      "gift.title": "Santa's taking orders for 2027",
      "gift.text": "Liked this card? Next holiday season, yours could be interactive too: a secret code, a little game, your family's photos on the tree. We'd love to build one for you.",
      "gift.sign": "— Anastasia, 17hands.ai",
      "gift.request": "🎁 Send Santa a request",
      "gift.call": "📅 Book a quick call",
      "note.wantCard": "🎁 I'd like an interactive card for next year",
      "note.email": "Your email, so we can reply",
      "note.emailFine": "Only used to reply to your request. Never shared.",
      "note.badEmail": "Add an email so we can reply.",
      "note.messageOptional": "Your note (optional)",
      "note.requestThanksTitle": "Santa got your request! 🎅",
      "note.requestThanksText": "Thank you! We'll email you soon about your interactive card. Happy holidays and a Happy New Year 2027!",
      "note.ps": "P.S. Want a card like this next Christmas?",
      "note.psButton": "Tell Santa 🎁",
      "note.button": "Leave a note",
      "note.nudge": "💌 Psst… you can leave us a note too ↓",
      "note.thanksTitle": "Thank you so much! 💌",
      "note.thanksText": "We can't wait to read it. Wishing you happy holidays and a Happy New Year 2027 (yes, in the right order this time 😉).",
      "noscript": "This page needs JavaScript to open.",
    },

    ru: {
      "doc.title": "Блоджетты · 2026",
      "lang.switch": "EN",
      "lang.switchLabel": "Switch to English",
      "snow.label": "Снег",
      "snow.level0": "Без снега",
      "snow.level1": "Чуть-чуть",
      "snow.level2": "Снежно",
      "snow.level3": "Снегопад",
      "snow.level4": "Метель!",
      "music.label": "Музыка",
      "music.play": "Включить музыку: {title}",

      "hack.srTitle": "Шуточный экран «взлома». Это розыгрыш, ничего не происходит.",
      "hack.skip": "Пропустить",
      "hack.line1": "> Подключаюсь к вашему телефону|ОК",
      "hack.line2": "> Обхожу файрвол (это был леденец)|ОК",
      "hack.line3": "> Доступ к вашим куки 🍪|3 имбирных печенья, 1 надкусанное",
      "hack.line4": "> Доступ к рождественским носкам 🧦|2 леденца, 1 уголёк (?!)",
      "hack.line5": "> Скачиваю список желаний|«мир во всём мире», «AirPods»",
      "hack.line6": "> Ищу банковский счёт|НАЙДЕН",
      "hack.line7": "> Перевожу $217 017,17 на счёт ООО «Северный полюс»",
      "hack.line8": "> 3… 2… 1…",
      "hack.line9": "> ПЕРЕВОД ВЫПОЛНЕН ✔",
      "hack.punch": "Вы начинаете Новый год на $217 000 легче. Считайте это новогодним обещанием. 💸",
      "hack.save": "😱 О нет! Спасите!",

      "lesson.gotcha": "🎅 ПОПАЛИСЬ!",
      "lesson.title": "Спокойно, ничего не случилось. Но могло бы. 😅",
      "lesson.text": "Вы отсканировали QR-код с открытки и открыли ссылку, не проверив, куда она ведёт. Именно так и начинаются настоящие мошенничества. У этого даже есть название: **квишинг**.",
      "lesson.tip1": "**Проверяйте, прежде чем нажать.** Камера показывает адрес, который открывает QR-код. Наш ведёт на 17hands.ai.",
      "lesson.tip2": "**Никогда не вводите пароли и банковские данные** на странице, куда попали по ссылке или QR-коду.",
      "lesson.tip3": "**Сомневаетесь? Спросите отправителя** другим способом: позвоните или напишите ему.",
      "lesson.more": "🎄 Больше таких дружеских советов я публикую в [Instagram, @17hands.ai](ig). А если интересно, что ещё я создаю для малого бизнеса и нашего сообщества, [загляните на 17hands.ai](site).",
      "lesson.next": "А теперь — зачем вы здесь на самом деле →",

      "card.alt": "Наша рождественская открытка: Merry Christmas and Happy New 2027 Year! От нашей семьи — вашей, семья Блоджетт.",
      "card.altFixed": "Наша открытка, исправленная: Merry Christmas and Happy New Year 2027! От нашей семьи — вашей, семья Блоджетт.",
      "card.wordNum": "Слово «2027» на открытке",
      "card.wordYear": "Слово «Year» на открытке",
      "card.title": "Стоп… вы заметили что-то странное на нашей открытке? 👀",
      "card.tap": "Нажмите на открытке туда, где ошибка.",
      "card.miss1": "Не совсем! Посмотрите на поздравление. 👀",
      "card.miss2": "Теплее… прочитайте «Happy New … Year» медленно. 🤓",
      "card.miss3": "Почти! В этой строчке что-то стоит не на своём месте. 🔄",
      "card.giveUp": "Сдаюсь 🙈",
      "card.caughtBig": "Поздравляем, вы нашли! 🎉",
      "card.caughtText": "«Happy New 2027 Year»? Это специально. Мы хотели узнать, кто на самом деле читает наши открытки, и вы прошли проверку на отлично.",
      "card.missedBig": "Посмотрите ещё раз… 👀",
      "card.missedText": "«Happy New 2027 Year». Да-да, это специально. Мы проверяли, кто читает наши открытки. (Не волнуйтесь, Деду Морозу не скажем.)",
      "card.fixedBig": "Вот. Исправили. Виртуально. ✨",
      "card.fixedText": "Санта проверяет свой список дважды. А мы нашу открытку… один раз.",
      "card.toCode": "А теперь введите код с открытки 🔐",
      "card.toRecap": "А теперь откроем наш год 🎄",
      "card.announce": "Теперь на открытке написано: Happy New Year 2027.",
      "intro.skip": "Пропустить вступление",

      "lock.title": "Блоджетты",
      "lock.lede": "С праздниками! Наш год — внутри. Введите код с открытки, чтобы его открыть.",
      "lock.label": "Семейный код",
      "lock.placeholder": "Код с открытки",
      "lock.open": "Открыть",
      "lock.empty": "Введите код с открытки.",
      "lock.opening": "Открываем…",
      "lock.wrong": "Не совсем так. Проверьте код на открытке.",
      "lock.rate": "Слишком много попыток. Подождите 15 минут и попробуйте снова.",
      "lock.again": "Пожалуйста, введите код ещё раз.",
      "err.generic": "Что-то пошло не так. Попробуйте ещё раз.",
      "err.offline": "Не удалось связаться со страницей. Проверьте интернет и попробуйте снова.",
      "err.server": "Страница немного капризничает. Попробуйте чуть позже.",

      "recap.defaultTitle": "Год семьи Блоджетт",
      "recap.empty": "Мы ещё собираем наши истории. Загляните чуть позже!",
      "recap.ourYear": "Наш год",
      "recap.highlights": "Главное за год",
      "recap.footer": "Сделано с любовью · ",
      "tree.title": "Наша ёлка",
      "tree.replay": "Нарисовать заново",
      "tree.hint": "Нажмите на игрушку с фото, чтобы открыть год каждого из нас.",
      "tree.jokeHint": "Тсс… блестящие расписные игрушки рассказывают новогодние шутки. Нажмите на любую! 🎄😄",
      "tree.hintEmpty": "Наши фото и истории уже в пути. Нажмите на игрушку, чтобы заглянуть.",
      "tree.allOfUs": "Все мы",
      "tree.comingSoon": "Скоро",
      "tree.openTogether": "Открыть наш общий год",
      "tree.openPerson": "Открыть год: {name}",
      "tree.openSoon": "Год одного из нас — скоро",
      "story.close": "Закрыть",
      "story.together": "Наш общий год",
      "story.soonFamily": "Наше семейное фото и история уже в пути. Загляните позже!",
      "story.soonPerson": "История этой игрушки уже в пути. Загляните позже!",
      "story.favorites": "{name}: любимое",
      "story.toHighlights": "Смотреть главное за год",

      "note.eyebrow": "Скажите привет",
      "note.title": "Оставьте нам записку",
      "note.lede": "Нам будет очень приятно получить от вас весточку. Записки читает только наша семья.",
      "note.name": "Ваше имя",
      "note.message": "Ваша записка",
      "note.send": "Отправить",
      "note.fine": "Мы сохраняем ваше имя и записку, чтобы их прочитать, а если вы заказываете открытку — ещё и email. Больше ничего о вас не хранится.",
      "note.needName": "Укажите ваше имя.",
      "note.needMessage": "Напишите записку.",
      "note.sending": "Отправляем…",
      "note.thanks": "Спасибо! Ваша записка уже летит к нам.",
      "note.offline": "Не удалось отправить. Проверьте интернет и попробуйте снова.",
      "note.rate": "Спасибо! Это много записок за один час. Попробуйте чуть позже.",
      "story.photos": "Фотографии, листайте вбок",
      "story.photo": "Фото",
      "story.enlarge": "Открыть фото: {what}",
      "joke.label": "Ёлочная игрушка: нажмите, чтобы прочитать шутку",
      "joke.reveal": "Ну скажи! 🤔",
      "joke.next": "Ещё шутку 🎲",
      "joke.1.q": "Почему ёлка плохо вяжет?",
      "joke.1.a": "Она всё время теряет иголки! 🧶",
      "joke.2.q": "Зачем ёлка пошла в парикмахерскую?",
      "joke.2.a": "Подровнять веточки к празднику! ✂️",
      "joke.3.q": "Что снеговики едят на завтрак?",
      "joke.3.a": "Снежинки с молоком! ⛄",
      "joke.4.q": "Почему Дед Мороз не ездит летом в отпуск?",
      "joke.4.a": "Боится растаять! ☀️",
      "joke.5.q": "Как овечка поздравляет с Новым годом?",
      "joke.5.a": "С Новым Бе-е-е-годом! 🐑",
      "joke.6.q": "Почему снеговик всегда спокоен?",
      "joke.6.a": "Он умеет сохранять хладнокровие! 😎",
      "joke.7.q": "Что сказала игрушка ёлке?",
      "joke.7.a": "Спасибо, что разрешила тут повисеть! 🎄",
      "joke.8.q": "Почему Дед Мороз всегда приходит вовремя?",
      "joke.8.a": "У него оленья упряжка без пробок! 🦌",
      "joke.9.q": "Что пряничный человечек стелет на кровать?",
      "joke.9.a": "Противень! 🍪",
      "joke.10.q": "Что говорит ёлка 1 января?",
      "joke.10.a": "Ну всё, можно снова колоться! 🌲",
      "joke.11.q": "Почему эльфы так хорошо пакуют подарки?",
      "joke.11.a": "У них золотые ручки — и много скотча! 🎁",
      "gift.tag": "Хотите такую открытку?",
      "gift.label": "Подарок под ёлкой: хотите такую же интерактивную открытку?",
      "gift.title": "Дед Мороз принимает заказы на 2027",
      "gift.text": "Понравилась открытка? В следующие праздники ваша тоже может быть интерактивной: секретный код, небольшая игра, фото вашей семьи на ёлке. Мы с радостью сделаем её для вас.",
      "gift.sign": "— Анастасия, 17hands.ai",
      "gift.request": "🎁 Написать Деду Морозу",
      "gift.call": "📅 Записаться на звонок",
      "note.wantCard": "🎁 Хочу интерактивную открытку на следующий год",
      "note.email": "Ваш email, чтобы мы могли ответить",
      "note.emailFine": "Используем только для ответа на вашу заявку. Никому не передаём.",
      "note.badEmail": "Укажите email, чтобы мы могли ответить.",
      "note.messageOptional": "Ваша записка (необязательно)",
      "note.requestThanksTitle": "Дед Мороз получил вашу заявку! 🎅",
      "note.requestThanksText": "Спасибо! Скоро напишем вам про вашу интерактивную открытку. Счастливых праздников и с Новым 2027 годом!",
      "note.ps": "P.S. Хотите такую открытку на следующее Рождество?",
      "note.psButton": "Написать Деду Морозу 🎁",
      "note.button": "Записка",
      "note.nudge": "💌 Кстати, вы можете оставить нам записку ↓",
      "note.thanksTitle": "Огромное спасибо! 💌",
      "note.thanksText": "Нам не терпится её прочитать. Счастливых праздников и с Новым 2027 годом!",
      "noscript": "Для этой страницы нужен JavaScript.",
    },
  };

  const KEY = "blodgetts2026-lang";
  const listeners = [];
  let lang = "en";
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "en" || saved === "ru") lang = saved;
    else if ((navigator.languages || [navigator.language]).some((l) => /^ru\b/i.test(l || ""))) lang = "ru";
  } catch {
    /* storage blocked */
  }

  const t = (key, vars) => {
    let s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
    return s;
  };

  /** Set text, turning **this** into <strong> nodes. Never parses HTML. */
  // Links a translation may use, written as [text](name). Fixed here, so strings can't point anywhere else.
  const LINKS = {
    ig: "https://www.instagram.com/17hands.ai/",
    site: "https://17hands.ai/",
  };
  const setRich = (node, value) => {
    if (!value.includes("**") && !value.includes("](")) return void (node.textContent = value);
    node.replaceChildren(
      ...value.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([a-z]+\))/).map((part) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          const strong = document.createElement("strong");
          strong.textContent = part.slice(2, -2);
          return strong;
        }
        const link = /^\[([^\]]+)\]\(([a-z]+)\)$/.exec(part);
        if (link && LINKS[link[2]]) {
          const a = document.createElement("a");
          a.href = LINKS[link[2]];
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = link[1];
          return a;
        }
        return document.createTextNode(part);
      }),
    );
  };

  const apply = (root = document) => {
    document.documentElement.lang = lang;
    document.title = t("doc.title");
    for (const node of root.querySelectorAll("[data-i18n]")) setRich(node, t(node.dataset.i18n));
    for (const node of root.querySelectorAll("[data-i18n-attr]")) {
      for (const pair of node.dataset.i18nAttr.split(";")) {
        const [attr, key] = pair.split(":");
        if (attr && key) node.setAttribute(attr.trim(), t(key.trim()));
      }
    }
  };

  const set = (next) => {
    if (next === lang || !STRINGS[next]) return;
    lang = next;
    try {
      localStorage.setItem(KEY, lang);
    } catch {
      /* storage blocked */
    }
    apply();
    for (const fn of listeners) fn(lang);
  };

  window.BlodgettsI18n = {
    t,
    setRich,
    apply,
    get lang() {
      return lang;
    },
    set,
    onChange: (fn) => listeners.push(fn),
  };

  apply();
  const toggle = document.querySelector("[data-lang]");
  if (toggle) toggle.addEventListener("click", () => set(lang === "en" ? "ru" : "en"));
})();
