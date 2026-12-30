import type {
  ArchaeologicalPlaqueDefinition,
  EraId,
  EraWorldProps,
  SecretChestDefinition,
  SecretLeverDefinition,
} from '../types/game';

export const ERA_WORLD_PROPS: Record<EraId, EraWorldProps> = {
  egypt: {
    plaques: [
      {
        id: 'plaque_egypt_nile',
        eraId: 'egypt',
        title: 'מצבת מד-הנילוס (הנילומטר)',
        period: 'כ-2000 לפנה"ס · הממלכה התיכונה',
        inscription:
          'כאשר עולה הנילוס שש-עשרה אמות, משגשגים שדות מצרים והאסמים מתמלאים דגן.',
        historicalNote:
          'המצרים בנו מדרגות אבן חצובות בגדות הנילוס ("נילומטרים") כדי לחזות את גובה ההצפה השנתית, לקבוע את המיסים מראש ולהיערך לשנות בצורת.',
        position: { x: -19.5, y: 0, z: 16.0 },
        rotationY: 0.72,
        style: 'stele',
      },
      {
        id: 'plaque_egypt_karnak',
        eraId: 'egypt',
        title: 'כתובת שדרת הספינקסים',
        period: 'כ-1350 לפנה"ס · תבאי העתיקה',
        inscription:
          'שדרת האבן מחברת בין מקדש כרנך למקדש לוקסור — נתיב החג של נהר השמש.',
        historicalNote:
          'מקדש כרנך נבנה והורחב במשך יותר מ-2,000 שנה על ידי עשרות פרעונים, וכולל אולם עמודים אדיר ובו 134 עמודי אבן חול מגולפים.',
        position: { x: 20.0, y: 0, z: 15.5 },
        rotationY: -0.78,
        style: 'stele',
      },
    ],
    lever: {
      id: 'lever_egypt_sanctuary',
      eraId: 'egypt',
      title: 'מנוף האבן של הכוהנים',
      prompt: 'לחץ כדי למשוך במנוף האבן העתיק',
      activatedMessage:
        'גלגלי האבן נעו! נפתח המנעול של תיבת האוצר הסודית באגף המזרחי של המקדש.',
      position: { x: -25.0, y: 0, z: -22.0 },
      rotationY: 0.65,
      linkedChestId: 'chest_egypt_pharaoh',
    },
    chest: {
      id: 'chest_egypt_pharaoh',
      eraId: 'egypt',
      title: 'תיבת הגנזך המלכותי',
      treasureName: 'אמת מידה מצרית מאבן בזלת וזהב',
      historicalFact:
        'האמה המלכותית המצרית (כ-52.4 ס"מ) נשמרה באחידות מדהימה במקדשים, ואפשרה למהנדסים לבנות את הפירמידות בדיוק גיאומטרי של פחות מ-0.05%.',
      lockedHint:
        'התיבה חתומה במנעול אבן מצרי! חפשו את מנוף האבן של הכוהנים באגף הצפון-מערבי.',
      position: { x: 26.5, y: 0, z: -21.5 },
      rotationY: -0.75,
      style: 'sandstone_gold',
      leverId: 'lever_egypt_sanctuary',
    },
  },

  greece: {
    plaques: [
      {
        id: 'plaque_greece_parthenon',
        eraId: 'greece',
        title: 'לוח האדריכלים של הפרתנון',
        period: '447 – 432 לפנה"ס · האקרופוליס',
        inscription:
          'אין קו ישר באמת בהר: העמודים קמורים קלות כדי שיראו זקופים בעיני המתבונן.',
        historicalNote:
          'האדריכלים איקטינוס וקליקרטס שילבו בפרתנון תיקונים אופטיים עדינים (אנטזיס) כדי למנוע אשליה של שקיעה בעמודים הגבוהים.',
        position: { x: -20.5, y: 0, z: 14.5 },
        rotationY: 0.85,
        style: 'marble',
      },
      {
        id: 'plaque_greece_agora',
        eraId: 'greece',
        title: 'אבן הגבול של האגורה',
        period: 'המאה ה-5 לפנה"ס · אתונה',
        inscription:
          'אני אבן הגבול של האגורה — כאן נאספים אזרחים לדיון, למסחר ולבחירת נציגים.',
        historicalNote:
          'אבני גבול ("הורוי") משיש סימנו את כניסת הכיכר הציבורית באתונה והבדילו בין המרחב האזרחי לבין בתי המגורים והמקדשים.',
        position: { x: 20.5, y: 0, z: 14.0 },
        rotationY: -0.82,
        style: 'marble',
      },
    ],
    lever: {
      id: 'lever_greece_bronze',
      eraId: 'greece',
      title: 'מנוף הארד של האקרופוליס',
      prompt: 'לחץ כדי להסיט את מנוף הארד היווני',
      activatedMessage:
        'ציר הארד הסתובב! תיבת הסודות של הגיאומטריה באגף הצפון-מזרחי נפתחה לגישה.',
      position: { x: -24.5, y: 0, z: -21.5 },
      rotationY: 0.58,
      linkedChestId: 'chest_greece_geometry',
    },
    chest: {
      id: 'chest_greece_geometry',
      eraId: 'greece',
      title: 'תיבת כלי המדידה של האגורה',
      treasureName: 'מחוגת ארד ומאזני אוסטרקיזם',
      historicalFact:
        'באסיפת העם באתונה השתמשו בשברי חרס ("אוסטרקונים") ובכדורי ארד כדי לקיים הצבעות פומביות ולהגריל שופטים למושבעים באופן הוגן.',
      lockedHint:
        'התיבה נעולה בבריח ארד! אתרו את מנוף הארד החבוי בצד הצפון-מערבי של הרחבה.',
      position: { x: 25.5, y: 0, z: -22.0 },
      rotationY: -0.68,
      style: 'marble_bronze',
      leverId: 'lever_greece_bronze',
    },
  },

  rome: {
    plaques: [
      {
        id: 'plaque_rome_aqueduct',
        eraId: 'rome',
        title: 'שלט אמות המים של רומא',
        period: 'המאה ה-1 לספירה · האימפריה הרומית',
        inscription:
          'אחת-עשרה אמות מים מוליכות מי מעיין צלולים למזרקות ולמרחצאות העיר.',
        historicalNote:
          'מהנדסים רומאים בנו מאות קילומטרים של תעלות משופעות בעדינות וגשרים קשתיים, שסיפקו לרומא יותר ממיליון קוב מים ביום ללא משאבות.',
        position: { x: -21.0, y: 0, z: 15.0 },
        rotationY: 0.78,
        style: 'marble',
      },
      {
        id: 'plaque_rome_roads',
        eraId: 'rome',
        title: 'אבן מיל של ויה אפיה',
        period: '312 לפנה"ס · איטליה הרומית',
        inscription:
          'מכאן נמדדים המילים לכל פרובינציה — "כל הדרכים מובילות לרומא".',
        historicalNote:
          'הדרכים הרומיות נסללו בארבע שכבות של חצץ, בטון ואבני מרצפת מוגבהות במרכזן לניקוז גשמים, וחלקן עומדות בשימוש עד היום.',
        position: { x: 20.5, y: 0, z: 14.5 },
        rotationY: -0.78,
        style: 'marble',
      },
    ],
    lever: {
      id: 'lever_rome_forum',
      eraId: 'rome',
      title: 'מנוף מנגנון ההיפוגיאום',
      prompt: 'לחץ כדי להפעיל את מנוף הקולוסיאום',
      activatedMessage:
        'כבל הברזל השתחרר! תיבת אוצר הסנאט בצדו המזרחי של הפורום נפתחה.',
      position: { x: -25.5, y: 0, z: -21.0 },
      rotationY: 0.62,
      linkedChestId: 'chest_rome_senate',
    },
    chest: {
      id: 'chest_rome_senate',
      eraId: 'rome',
      title: 'תיבת הגנזך הסנאטורי',
      treasureName: 'חותמת שעווה קיסרית ודנריוס כסף',
      historicalFact:
        'מטבע הדנריוס הרומי היה מטבע הסחר האחיד של אגן הים התיכון במשך למעלה מ-400 שנה ונשא את דיוקנאות השליטים והישגי האימפריה.',
      lockedHint:
        'תיבת הסנאט נעולה בבריח ברזל! משכו במנוף ההיפוגיאום שבצפון-מערב הפורום.',
      position: { x: 25.5, y: 0, z: -21.0 },
      rotationY: -0.68,
      style: 'marble_bronze',
      leverId: 'lever_rome_forum',
    },
  },

  islamic_golden_age: {
    plaques: [
      {
        id: 'plaque_baghdad_algebra',
        eraId: 'islamic_golden_age',
        title: 'לוח האלגברה והספרות',
        period: 'כ-820 לספירה · בגדד',
        inscription:
          'ספר "אל-ג\'בר" של אל-ח\'ואריזמי הציג שיטות סדורות לפתרון משוואות.',
        historicalNote:
          'מהשם "אל-ג\'בר" נולדה המילה אלגברה, ומהתעתיק הלטיני של שם המחבר אל-ח\'ואריזמי נולדה המילה "אלגוריתם".',
        position: { x: -19.5, y: 0, z: 14.5 },
        rotationY: 0.8,
        style: 'stele',
      },
      {
        id: 'plaque_baghdad_optics',
        eraId: 'islamic_golden_age',
        title: 'כתובת מדע האופטיקה',
        period: 'המאה ה-11 · בית החוכמה',
        inscription:
          'האור נע בקווים ישרים ונכנס אל העין — הניסוי המדעי מוכיח את האמת.',
        historicalNote:
          'אבן אל-היית\'ם ניסח ב"ספר האופטיקה" את יסודות השיטה המדעית הניסויית ובנה את לשכת הקמרה אובסקורה המוקדמת.',
        position: { x: 19.5, y: 0, z: 14.5 },
        rotationY: -0.8,
        style: 'stele',
      },
    ],
    lever: {
      id: 'lever_baghdad_clock',
      eraId: 'islamic_golden_age',
      title: 'מנוף שעון המים של אל-ג\'זארי',
      prompt: 'לחץ כדי להפעיל את מנוף שעון המים',
      activatedMessage:
        'גלגלי הפליז הסתובבו! תיבת המצפה המלכותי באגף המזרחי השתחררה מנעילתה.',
      position: { x: -24.0, y: 0, z: -21.5 },
      rotationY: 0.65,
      linkedChestId: 'chest_baghdad_observatory',
    },
    chest: {
      id: 'chest_baghdad_observatory',
      eraId: 'islamic_golden_age',
      title: 'תיבת המצפה האסטרונומי',
      treasureName: 'לוח קואורדינטות כוכבים מפליז',
      historicalFact:
        'שמותיהם של עשרות כוכבים בהירים בשמיים עד היום — כמו אלדברן, אלטאיר, ריגל ודנב — מקורם בקטלוגים האסטרונומיים של תור הזהב האסלאמי.',
      lockedHint:
        'התיבה נעולה במנגנון פליז! אתרו את מנוף שעון המים באגף הצפון-מערבי של החצר.',
      position: { x: 24.5, y: 0, z: -21.5 },
      rotationY: -0.7,
      style: 'sandstone_gold',
      leverId: 'lever_baghdad_clock',
    },
  },

  middle_ages: {
    plaques: [
      {
        id: 'plaque_ma_guilds',
        eraId: 'middle_ages',
        title: 'אמנת הגילדות של בעלי המלאכה',
        period: 'המאה ה-13 · אירופה',
        inscription:
          'נפחים, סתתים ואורגים מתאגדים לשמור על איכות המלאכה ולהכשיר שוליות.',
        historicalNote:
          'גילדות בעלי המלאכה בימי הביניים קבעו תקני איכות, שעות עבודה והכשרה מסודרת משוליה לאומן מומחה, והקימו את ערי המסחר הראשונות.',
        position: { x: -18.5, y: 0, z: 13.0 },
        rotationY: 0.85,
        style: 'stele',
      },
      {
        id: 'plaque_ma_universities',
        eraId: 'middle_ages',
        title: 'לוח ייסוד האוניברסיטאות',
        period: 'המאות ה-11–13 · בולוניה, פריז ואוקספורד',
        inscription:
          'מנזרים ובתי ספר קתדרליים מצמיחים קהילות לומדים ומורים חופשיות.',
        historicalNote:
          'האוניברסיטאות הראשונות באירופה נוסדו בימי הביניים, וכללו לימודי דקדוק, רטוריקה, לוגיקה, מתמטיקה, אסטרונומיה ומוזיקה.',
        position: { x: 18.5, y: 0, z: 13.0 },
        rotationY: -0.85,
        style: 'stele',
      },
    ],
    lever: {
      id: 'lever_ma_portcullis',
      eraId: 'middle_ages',
      title: 'מנוף השלשלאות של המבצר',
      prompt: 'לחץ כדי להוריד את מנוף השלשלאות',
      activatedMessage:
        'שרשראות הברזל נמשכו! נפתח המנעול של תיבת האבירים באגף הצפון-מזרחי.',
      position: { x: -22.5, y: 0, z: -19.5 },
      rotationY: 0.65,
      linkedChestId: 'chest_ma_knights',
    },
    chest: {
      id: 'chest_ma_knights',
      eraId: 'middle_ages',
      title: 'תיבת האוצר של שומר הטירה',
      treasureName: 'מפתח ברזל מחושל ומגילת מגנה כרטה',
      historicalFact:
        'טירות האבן של ימי הביניים כללו חדרי ארכיון ("מונימנטים") משוריינים ששמרו על אמנות, מגילות בעלות ומסמכי שלום מפני שרפות.',
      lockedHint:
        'תיבת הברזל נעולה בבריח כבד! מצאו את מנוף השלשלאות בצד הצפון-מערבי של האולם.',
      position: { x: 22.5, y: 0, z: -19.5 },
      rotationY: -0.7,
      style: 'iron_oak',
      leverId: 'lever_ma_portcullis',
    },
  },

  feudal_japan: {
    plaques: [
      {
        id: 'plaque_japan_architecture',
        eraId: 'feudal_japan',
        title: 'שלט נגרות העץ המסורתית (קיגומי)',
        period: 'תקופת אדו · קיוטו',
        inscription:
          'קורות ארז מחוברות במגרעות עץ מדויקות — ללא מסמר ברזל אחד.',
        historicalNote:
          'בניית מקדשים ביפן הפיאודלית התבססה על מחברי עץ גמישים ("קיגומי") המאפשרים למבנה להתנועע בעדינות ברעידות אדמה מבלי להתמוטט.',
        position: { x: -19.5, y: 0, z: 14.5 },
        rotationY: 0.78,
        style: 'wood_shrine',
      },
      {
        id: 'plaque_japan_gardens',
        eraId: 'feudal_japan',
        title: 'שלט גן הסלעים והמים',
        period: 'המאה ה-15 · מקדשי הזן',
        inscription:
          'אבנים לבנות גרופות כגלי ים מזמינות שקט, התבוננות ואיזון פנימי.',
        historicalNote:
          'גני הזן היפניים ("קארסנסוי") מדמים הרים, איים ואוקיינוס באמצעות סלעים וחצץ מגורף כדי לעודד מדיטציה וריכוז.',
        position: { x: 19.5, y: 0, z: 14.5 },
        rotationY: -0.78,
        style: 'wood_shrine',
      },
    ],
    lever: {
      id: 'lever_japan_shrine',
      eraId: 'feudal_japan',
      title: 'מנוף עץ הבמבוק של המקדש',
      prompt: 'לחץ כדי להסיט את מנגנון המקדש',
      activatedMessage:
        'צליל פעמון עץ הדהד בחצר! תיבת הלכה האדומה באגף המזרחי נפתחה.',
      position: { x: -24.5, y: 0, z: -21.0 },
      rotationY: 0.6,
      linkedChestId: 'chest_japan_shogun',
    },
    chest: {
      id: 'chest_japan_shogun',
      eraId: 'feudal_japan',
      title: 'תיבת הלכה הקיסרית',
      treasureName: 'מגילת שירת הייקו וקסת דיו עתיקה',
      historicalFact:
        'בתקופת אדו פרחה אמנות הלכה היפנית ("אורושי") לצד שירת הייקו (17 הברות בתבנית 5-7-5) של משוררים נודדים כגון מצואו באשו.',
      lockedHint:
        'תיבת הלכה סגורה בסוגר עץ סודי! חפשו את מנוף הבמבוק בצד הצפון-מערבי של המקדש.',
      position: { x: 24.5, y: 0, z: -21.0 },
      rotationY: -0.65,
      style: 'lacquer_red',
      leverId: 'lever_japan_shrine',
    },
  },

  imperial_china: {
    plaques: [
      {
        id: 'plaque_china_silkroad',
        eraId: 'imperial_china',
        title: 'אבן דרך המשי הקיסרית',
        period: 'שושלות האן ומינג · בייג\'ינג',
        inscription:
          'שיירות משי, תה וחרסינה מחברות בין מזרח אסיה לים התיכון.',
        historicalNote:
          'דרך המשי הייתה רשת נתיבי סחר ותרבות באורך אלפי קילומטרים שהעבירה לא רק סחורות יוקרה אלא גם רעיונות, נייר, תבלינים ומדע.',
        position: { x: -20.5, y: 0, z: 15.0 },
        rotationY: 0.78,
        style: 'wood_shrine',
      },
      {
        id: 'plaque_china_seismoscope',
        eraId: 'imperial_china',
        title: 'לוח מגלה הרעידות של ג\'אנג הנג',
        period: '132 לספירה · סין הקיסרית',
        inscription:
          'שמונה דרקוני ארד מזהים את כיוון רעידת האדמה מאות לי מרחק.',
        historicalNote:
          'המלומד ג\'אנג הנג בנה את הסיסמוסקופ הראשון בהיסטוריה — כלי ארד רגיש שהפיל כדור אל פי צפרדע בכיוון מוקד הרעש.',
        position: { x: 20.5, y: 0, z: 15.0 },
        rotationY: -0.78,
        style: 'wood_shrine',
      },
    ],
    lever: {
      id: 'lever_china_jade',
      eraId: 'imperial_china',
      title: 'מנוף הדרקון של הארמון',
      prompt: 'לחץ כדי להפעיל את מנוף הדרקון',
      activatedMessage:
        'בריח הארד נפתח בצלצול גונג! תיבת הארמון האסור בצד הצפון-מזרחי פתוחה.',
      position: { x: -25.0, y: 0, z: -21.5 },
      rotationY: 0.62,
      linkedChestId: 'chest_china_imperial',
    },
    chest: {
      id: 'chest_china_imperial',
      eraId: 'imperial_china',
      title: 'תיבת החותמות של הקיסר',
      treasureName: 'חותם אבן ירקן וגלופת דפוס עץ',
      historicalFact:
        'סין פיתחה את טכניקת הדפוס בגלופות עץ כבר במאה ה-7, ולאחר מכן בי שנג המציא אותיות דפוס ניידות מחרס במאה ה-11 — מאות שנים לפני אירופה.',
      lockedHint:
        'התיבה חתומה בסוגר ארד קיסרי! חפשו את מנוף הדרקון בצד הצפון-מערבי של החצר.',
      position: { x: 25.5, y: 0, z: -21.5 },
      rotationY: -0.68,
      style: 'lacquer_red',
      leverId: 'lever_china_jade',
    },
  },

  renaissance: {
    plaques: [
      {
        id: 'plaque_ren_dome',
        eraId: 'renaissance',
        title: 'לוח כיפת הדואומו של ברונלסקי',
        period: '1420 – 1436 · פירנצה',
        inscription:
          'כיפה כפולה בדוגמת אדרת דג עומדת בכוחות עצמה ללא פיגומי עץ מרכזיים.',
        historicalNote:
          'פיליפו ברונלסקי תכנן כיפת לבנים אדירה לקתדרלת פירנצה ושיכלל מנופים עם גלגלי שיניים שהרימו טונות של אבן לגובה של מעל 90 מטרים.',
        position: { x: -18.5, y: 0, z: 13.5 },
        rotationY: 0.82,
        style: 'marble',
      },
      {
        id: 'plaque_ren_printing',
        eraId: 'renaissance',
        title: 'שלט מכבש הדפוס של גוטנברג',
        period: 'כ-1450 · אירופה הרנסאנסית',
        inscription:
          'אותיות מתכת יצוקות מפיצות ספרים וידע לאלפי קוראים בתוך ימים.',
        historicalNote:
          'בתוך חמישים שנה בלבד מהמצאת מכבש הדפוס של גוטנברג הודפסו באירופה למעלה מעשרים מיליון ספרים — מהפכת המידע הראשונה.',
        position: { x: 18.5, y: 0, z: 13.5 },
        rotationY: -0.82,
        style: 'marble',
      },
    ],
    lever: {
      id: 'lever_ren_workshop',
      eraId: 'renaissance',
      title: 'מנוף הגלגלות של הסדנה',
      prompt: 'לחץ כדי למשוך במנוף הגלגלות',
      activatedMessage:
        'גלגלי העץ הסתובבו בחריקה עדינה! תיבת הסקיצות הסודית בצד המזרחי שוחררה.',
      position: { x: -22.5, y: 0, z: -19.5 },
      rotationY: 0.65,
      linkedChestId: 'chest_ren_codex',
    },
    chest: {
      id: 'chest_ren_codex',
      eraId: 'renaissance',
      title: 'תיבת מחברות ההמצאות',
      treasureName: 'מחברת סקיצות אנטומיה ומד זווית פליז',
      historicalFact:
        'אמני הרנסאנס חקרו גיאומטריה, אופטיקה ואנטומיה מתוך אמונה שהאמנות והמדע הם שתי דרכים משלימות להבנת הטבע.',
      lockedHint:
        'תיבת הסדנה נעולה בסגר פליז! משכו במנוף הגלגלות החבוי בצפון-מערב החצר.',
      position: { x: 22.5, y: 0, z: -19.5 },
      rotationY: -0.7,
      style: 'walnut_brass',
      leverId: 'lever_ren_workshop',
    },
  },

  industrial_revolution: {
    plaques: [
      {
        id: 'plaque_ind_railway',
        eraId: 'industrial_revolution',
        title: 'לוח מסילת הברזל הציבורית הראשונה',
        period: '1825 – 1830 · בריטניה',
        inscription:
          'קטר "הרוקט" של סטיבנסון קיצר מסע של ימים לשעות ספורות.',
        historicalNote:
          'פתיחת קו הרכבת בין ליברפול למנצ\'סטר ב-1830 חיברה ערי תעשייה, הביאה לתיאום שעה ארצית אחידה ("זמן רכבת") ושינתה את פני התחבורה העולמית.',
        position: { x: -20.0, y: 0, z: 14.5 },
        rotationY: 0.8,
        style: 'iron_victorian',
      },
      {
        id: 'plaque_ind_exhibition',
        eraId: 'industrial_revolution',
        title: 'שלט התערוכה הגדולה בארמון הבדולח',
        period: '1851 · לונדון הוויקטוריאנית',
        inscription:
          'ברזל יצוק וזכוכית חשפו בפני שישה מיליון מבקרים את פלאי ההנדסה.',
        historicalNote:
          'ארמון הבדולח בלונדון הוקם מחלקי ברזל וזכוכית מתועשים שהורכבו במהירות שיא, וסימל את כוחו של הייצור ההמוני המודרני.',
        position: { x: 20.0, y: 0, z: 14.5 },
        rotationY: -0.8,
        style: 'iron_victorian',
      },
    ],
    lever: {
      id: 'lever_ind_steamvalve',
      eraId: 'industrial_revolution',
      title: 'מנוף שסתום הקיטור הראשי',
      prompt: 'לחץ כדי להסיט את מנוף הקיטור',
      activatedMessage:
        'נשיפת קיטור ושחרור בריח! כספת ההמצאות הוויקטוריאנית באגף המזרחי נפתחה.',
      position: { x: -24.5, y: 0, z: -21.0 },
      rotationY: 0.62,
      linkedChestId: 'chest_ind_vault',
    },
    chest: {
      id: 'chest_ind_vault',
      eraId: 'industrial_revolution',
      title: 'כספת המהנדס הוויקטוריאני',
      treasureName: 'שרטוט קטר קיטור ושעון כיס מכני',
      historicalFact:
        'ייצור שעונים מדויקים ומחוגי קיטור במאה ה-19 יצר סטנדרטים חדשים של מדידת זמן והוליד את מערכת אזורי הזמן הבינלאומית (GMT).',
      lockedHint:
        'הכספת נעולה בשסתום לחץ! אתרו את מנוף הקיטור הראשי בצד הצפון-מערבי של המפעל.',
      position: { x: 24.5, y: 0, z: -21.0 },
      rotationY: -0.68,
      style: 'walnut_brass',
      leverId: 'lever_ind_steamvalve',
    },
  },

  maya_empire: {
    plaques: [
      {
        id: 'plaque_maya_equinox',
        eraId: 'maya_empire',
        title: 'אסטלת צל הנחש המנוצה',
        period: 'כ-800 לספירה · צ\'יצ\'ן איצה',
        inscription:
          'פעמיים בשנה, ביום השוויון, יורד צל המשולשים לאורך המדרגות ונושק לראש האבן.',
        historicalNote:
          'אדריכלי המאיה תכננו את זווית פירמידת קוקולקאן כך שקרני השמש אחר הצהריים יוצרות אשליית נחש מתפתל היורד מן השמיים לאדמה.',
        position: { x: -20.0, y: 0, z: 15.2 },
        rotationY: 0.78,
        style: 'stele',
      },
      {
        id: 'plaque_maya_ballcourt',
        eraId: 'maya_empire',
        title: 'לוח מגרש הכדור העתיק (פוק-טה-פוק)',
        period: 'התקופה הקלאסית · יוקטן',
        inscription:
          'כדור הגומי עף בין הטבעות ללא מגע ידיים — סמל לתנועת השמש והירח בשמיים.',
        historicalNote:
          'בני המאיה הפיקו גומי טבעי משרף עצים ושיחקו משחק כדור טקסי במגרשי אבן ענקיים בעלי אקוסטיקה מדהימה.',
        position: { x: 20.0, y: 0, z: 14.8 },
        rotationY: -0.78,
        style: 'stele',
      },
    ],
    lever: {
      id: 'lever_maya_temple',
      eraId: 'maya_empire',
      title: 'מנוף האבן של קוקולקאן',
      prompt: 'לחץ כדי למשוך במנוף אבן הגיר',
      activatedMessage:
        'אבני הגיר חרקו ונעו! נפתחה תיבת הירקן הסודית של כוהני המאיה באגף המזרחי.',
      position: { x: -24.8, y: 0, z: -21.5 },
      rotationY: 0.65,
      linkedChestId: 'chest_maya_jade',
    },
    chest: {
      id: 'chest_maya_jade',
      eraId: 'maya_empire',
      title: 'תיבת הירקן של האסטרונומים',
      treasureName: 'אבן לוח שנה מגולפת ותכשיט ירקן',
      historicalFact:
        'בני המאיה סחרו בירקן ממרכז גואטמלה ואובסידיאן מהרי הגעש לאורך רשת דרכי אבן לבנות ("סקבה") בלב הג\'ונגל.',
      lockedHint:
        'התיבה נעולה במנגנון אבן מאייאני! חפשו את מנוף אבן הגיר באגף הצפון-מערבי.',
      position: { x: 25.0, y: 0, z: -21.2 },
      rotationY: -0.72,
      style: 'sandstone_gold',
      leverId: 'lever_maya_temple',
    },
  },

  viking_age: {
    plaques: [
      {
        id: 'plaque_viking_longhouse',
        eraId: 'viking_age',
        title: 'שלט ההיכל הארוך (לונגהאוס)',
        period: 'המאה ה-10 · סקנדינביה',
        inscription:
          'סביב האש שבמרכז ההיכל נארגים בדים, מסופרות סאגות ומתקבלים אורחים מן הים.',
        historicalNote:
          'בתי הוויקינגים נבנו מעץ אלון ואורן עם קירות מבודדים בדשא ועפר לשמירת החום בחורפים הארוכים של הצפון.',
        position: { x: -20.2, y: 0, z: 14.8 },
        rotationY: 0.8,
        style: 'wood_shrine',
      },
      {
        id: 'plaque_viking_trade',
        eraId: 'viking_age',
        title: 'אבן נתיבי המסחר הצפוניים',
        period: '793 – 1066 · פיורד נורדי',
        inscription:
          'ענבר, פרוות וברזל הפליגו דרומה — ומשי, כסף ותבלינים שבו צפונה.',
        historicalNote:
          'סוחרים ויקינגים הקימו שווקים משגשגים כמו בירקה והדבי, והגיעו דרך נהרות מזרח אירופה עד קונסטנטינופול ובגדד.',
        position: { x: 20.2, y: 0, z: 14.5 },
        rotationY: -0.8,
        style: 'wood_shrine',
      },
    ],
    lever: {
      id: 'lever_viking_forge',
      eraId: 'viking_age',
      title: 'מנוף הנפחייה הנורדית',
      prompt: 'לחץ כדי להסיט את מנוף הברזל הוויקינגי',
      activatedMessage:
        'בריח הברזל נפתח בנקישה חזקה! תיבת המסע של הדרקאר בצד המזרחי מוכנה לפתיחה.',
      position: { x: -24.6, y: 0, z: -21.2 },
      rotationY: 0.64,
      linkedChestId: 'chest_viking_hoard',
    },
    chest: {
      id: 'chest_viking_hoard',
      eraId: 'viking_age',
      title: 'תיבת המסע של קפטן הדרקאר',
      treasureName: 'מאזני כסף לסוחרים ומפת נתיבי איסלנד',
      historicalFact:
        'סוחרים ויקינגים נשאו מאזני ארד מתקפלים ושקלו כסף חתוך ("האקסילבר") לפי משקל מדויק ולא לפי צורת המטבע.',
      lockedHint:
        'התיבה נעולה בבריח ברזל מחושל! אתרו את מנוף הנפחייה בצד הצפון-מערבי של הפיורד.',
      position: { x: 24.8, y: 0, z: -21.4 },
      rotationY: -0.7,
      style: 'iron_oak',
      leverId: 'lever_viking_forge',
    },
  },

  space_age: {
    plaques: [
      {
        id: 'plaque_space_tranquility',
        eraId: 'space_age',
        title: 'לוח הזיכרון של ים השלווה',
        period: '20 ביולי 1969 · הירח',
        inscription:
          'כאן דרכו לראשונה בני אדם מכוכב הלכת ארץ על פני הירח — באנו בשלום למען האנושות כולה.',
        historicalNote:
          'לוחית הפלדה שהוצמדה לרגל הנחתת "איגל" נשארה על פני הירח עד היום, חתומה בידי שלושת האסטרונאוטים של אפולו 11.',
        position: { x: -20.0, y: 0, z: 15.0 },
        rotationY: 0.78,
        style: 'iron_victorian',
      },
      {
        id: 'plaque_space_earthrise',
        eraId: 'space_age',
        title: 'תצפית זריחת כדור הארץ',
        period: 'דצמבר 1968 – יולי 1969',
        inscription:
          'יצאנו לחקור את הירח — וגלינו מחדש את כדור הארץ כנווה מדבר כחול ושברירי בחלל.',
        historicalNote:
          'תצלום "זריחת הארץ" (Earthrise) שצולם במשימת אפולו 8 הפך לאחת התמונות המשפיעות בהיסטוריה והזניק את המודעות הסביבתית העולמית.',
        position: { x: 20.0, y: 0, z: 14.8 },
        rotationY: -0.78,
        style: 'iron_victorian',
      },
    ],
    lever: {
      id: 'lever_space_airlock',
      eraId: 'space_age',
      title: 'מתג שחרור נעילת הדגימות',
      prompt: 'לחץ כדי להפעיל את מתג הבקרה הירחי',
      activatedMessage:
        'נורית הבקרה ירוקה! כספת הדגימות הגאולוגיות של אפולו 11 נפתחה באגף המזרחי.',
      position: { x: -24.6, y: 0, z: -21.2 },
      rotationY: 0.65,
      linkedChestId: 'chest_space_samples',
    },
    chest: {
      id: 'chest_space_samples',
      eraId: 'space_age',
      title: 'כספת הדגימות של בסיס השלווה',
      treasureName: 'מיכל טיטניום אטום לואקום ומצלמת האסלבלאד ירחית',
      historicalFact:
        'אסטרונאוטים של אפולו השתמשו בקופסאות אלומיניום אטומות ובמצלמות מותאמות לשימוש עם כפפות חלל עבות כדי לתעד את הירח.',
      lockedHint:
        'כספת הטיטניום נעולה אלקטרונית! אתרו את מתג הבקרה באגף הצפון-מערבי של המכתש.',
      position: { x: 24.8, y: 0, z: -21.4 },
      rotationY: -0.7,
      style: 'walnut_brass',
      leverId: 'lever_space_airlock',
    },
  },

  first_temple: {
    plaques: [
      {
        id: 'plaque_ft_siloam',
        eraId: 'first_temple',
        title: 'שלט אבני הגזית ונקבת המים',
        period: 'המאות ה-10 עד ה-8 לפנה"ס · ירושלים',
        inscription:
          'אבני ירושלים סותתו במחצבות מראש, והמעיין הזרים מים חיים בלב העיר העתיקה.',
        historicalNote:
          'תשתיות המים והבנייה של ירושלים בתקופת בית ראשון — ובפרט מפעל המים והאבנים המסותתות — מדגימות הנדסה מרשימה בלב הרי יהודה.',
        position: { x: -20.0, y: 0, z: 14.8 },
        rotationY: 0.78,
        style: 'stele',
      },
      {
        id: 'plaque_ft_cedars',
        eraId: 'first_temple',
        title: 'שלט ברית הארזים והאומנים',
        period: 'ימי שלמה המלך · ירושלים וצור',
        inscription:
          'קורות ארז הלבנון וברושים הושטו בים התיכון והועלו להר המוריה לחיפוי ההיכל.',
        historicalNote:
          'עץ ארז הלבנון נבחר בזכות חוזקו, עמידותו וריחו הטוב, והעניק להיכל בית ראשון מראה ייחודי שצופה בעלי זהב.',
        position: { x: 20.0, y: 0, z: 14.8 },
        rotationY: -0.78,
        style: 'stele',
      },
    ],
    lever: {
      id: 'lever_ft_treasury',
      eraId: 'first_temple',
      title: 'מנוף ארז וברונזה של לשכת האוצר',
      prompt: 'לחץ כדי להסיט את מנוף הברונזה של המקדש',
      activatedMessage:
        'נשמע צליל נחושת מהדהד! תיבת אוצרות בית ראשון באגף המזרחי נפתחה.',
      position: { x: -24.6, y: 0, z: -21.0 },
      rotationY: 0.64,
      linkedChestId: 'chest_ft_solomon',
    },
    chest: {
      id: 'chest_ft_solomon',
      eraId: 'first_temple',
      title: 'תיבת הארז והזהב של אוצר המקדש',
      treasureName: 'משקל אבן ירושלמי ומזלג ברונזה מעוטר ברימונים',
      historicalFact:
        'בחפירות ירושלים הקדומה התגלו משקולות אבן חרוטות בסימני שקל עבריים קדומים ששימשו למסחר הוגן ולתרומות המקדש.',
      lockedHint:
        'תיבת הארז נעולה בבריח נחושת! חפשו את מנוף הברונזה בצד הצפון-מערבי של החצר.',
      position: { x: 24.8, y: 0, z: -21.0 },
      rotationY: -0.68,
      style: 'sandstone_gold',
      leverId: 'lever_ft_treasury',
    },
  },

  second_temple: {
    plaques: [
      {
        id: 'plaque_st_stoa',
        eraId: 'second_temple',
        title: 'שלט הסטיו המלכותי ועולי הרגל',
        period: 'המאה ה-1 לפנה"ס – המאה ה-1 לספירה',
        inscription:
          'מאה שישים ושניים עמודים נישאים בצל הסטיו המלכותי, מקום מפגש לעולי הרגל מכל קצוות תבל.',
        historicalNote:
          'הסטיו המלכותי בדרום הר הבית היה בזיליקה ענקית בת ארבע שורות עמודים שבה נפגשו חכמים, שופטים ועולי רגל שהגיעו לשלוש הרגלים.',
        position: { x: -20.2, y: 0, z: 14.8 },
        rotationY: 0.78,
        style: 'marble',
      },
      {
        id: 'plaque_st_wall',
        eraId: 'second_temple',
        title: 'שלט אבני הכותל המערבי',
        period: 'הרחבת הר הבית בימי הורדוס',
        inscription:
          'אבני גזית מסותתות במשקל עשרות טונות תומכות ברחבת הר הבית ועומדות על תילן אלפי שנים.',
        historicalNote:
          'האבן הגדולה ביותר שנחשפה במנהרות הכותל ("הנדבך המערבי") מגיעה לאורך של כ-13.6 מטרים ולמשקל מוערך של מעל 500 טון.',
        position: { x: 20.2, y: 0, z: 14.8 },
        rotationY: -0.78,
        style: 'marble',
      },
    ],
    lever: {
      id: 'lever_st_gate',
      eraId: 'second_temple',
      title: 'מנוף שער ניקנור',
      prompt: 'לחץ כדי להפעיל את מנגנון שער ניקנור',
      activatedMessage:
        'בריח הנחושת הקורינתית שוחרר! תיבת מגילות ירושלים באגף הצפון-מזרחי נפתחה.',
      position: { x: -24.8, y: 0, z: -21.2 },
      rotationY: 0.65,
      linkedChestId: 'chest_st_scrolls',
    },
    chest: {
      id: 'chest_st_scrolls',
      eraId: 'second_temple',
      title: 'תיבת הגניזה של ירושלים',
      treasureName: 'קנקן חרס ומגילת מזמורי שיר המעלות',
      historicalFact:
        'קנקני חרס אטומים שימשו בימי בית שני לשמירת מגילות קלף יקרות מפני לחות ואבק — בדומה למגילות מדבר יהודה שהשתמרו אלפיים שנה.',
      lockedHint:
        'תיבת הגניזה חתומה בבריח אבן ונחושת! אתרו את מנוף שער ניקנור בצד הצפון-מערבי של העזרה.',
      position: { x: 24.8, y: 0, z: -21.2 },
      rotationY: -0.68,
      style: 'marble_bronze',
      leverId: 'lever_st_gate',
    },
  },
};

export function findPlaqueById(plaqueId: string): ArchaeologicalPlaqueDefinition | null {
  for (const props of Object.values(ERA_WORLD_PROPS)) {
    const found = props.plaques.find((p) => p.id === plaqueId);
    if (found) return found;
  }
  return null;
}

export function findLeverById(leverId: string): SecretLeverDefinition | null {
  for (const props of Object.values(ERA_WORLD_PROPS)) {
    if (props.lever.id === leverId) return props.lever;
  }
  return null;
}

export function findChestById(chestId: string): SecretChestDefinition | null {
  for (const props of Object.values(ERA_WORLD_PROPS)) {
    if (props.chest.id === chestId) return props.chest;
  }
  return null;
}
