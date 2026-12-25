import type { AyanamshaId, GrahaId, Kalam, NodeType, SunriseModel } from "@kaalora/engine/types";

export type Language = "en" | "mr";

export type TabId = "today" | "hora" | "anytime" | "settings";

export type PlaceId = "mumbai" | "sangamner";
export type StateId = "MH";

export interface Bilingual {
  en: string;
  mr: string;
}

/**
 * Static UI strings table.
 * IMPORTANT: All Marathi (`mr`) UI strings below are marked **for review**
 * by a native Marathi Vedic astrology practitioner.
 * All astrological names (tithi, nakshatra, yoga, karana, vara, signs) come
 * strictly from the fixture `label.en` / `label.mr` fields, never from here.
 */
export const UI_STRINGS = {
  app: {
    loading: { en: "Loading the calculation engine…", mr: "गणना इंजिन सुरू होत आहे…" }, // mr: for review
    loadError: { en: "The calculation engine could not be loaded.", mr: "गणना इंजिन सुरू होऊ शकले नाही." }, // mr: for review
  },
  appName: { en: "KAALORA", mr: "कालोरा" }, // mr: for review
  appTagline: { en: "Daily Panchang", mr: "दैनंदिन पंचांग" }, // mr: for review

  // Navigation tabs
  tabs: {
    today: { en: "Today", mr: "आज" }, // mr: for review
    hora: { en: "Hora & Lagna", mr: "होरा व लग्न" }, // mr: for review
    anytime: { en: "Any Time", mr: "कोणतीही वेळ" }, // mr: for review
    settings: { en: "Settings", mr: "सेटिंग्ज" }, // mr: for review
  },

  // Place names
  places: {
    mumbai: { en: "Mumbai", mr: "मुंबई" }, // mr: for review
    sangamner: { en: "Sangamner", mr: "संगमनेर" }, // mr: for review
  } satisfies Record<PlaceId, Bilingual>,
  states: {
    MH: { en: "Maharashtra", mr: "महाराष्ट्र" },
  } satisfies Record<StateId, Bilingual>,

  // Provenance badges (full labels per user preference)
  badges: {
    CALCULATED: { en: "Calculated", mr: "गणिती" }, // mr: for review
    TRADITIONAL_RULE: { en: "Traditional rule", mr: "पारंपारिक नियम" }, // mr: for review
  },

  // Common labels
  common: {
    nextDay: { en: "(next day)", mr: "(पुढील दिवस)" }, // mr: for review
    prevDay: { en: "(prev day)", mr: "(मागील दिवस)" }, // mr: for review
    until: { en: "Until", mr: "पर्यंत" }, // mr: for review
    from: { en: "From", mr: "पासून" }, // mr: for review
    to: { en: "to", mr: "ते" }, // mr: for review
    next: { en: "Next", mr: "पुढील" }, // mr: for review
    current: { en: "Active", mr: "सध्याचे" }, // mr: for review
    lord: { en: "Lord", mr: "स्वामी" }, // mr: for review
    place: { en: "Place", mr: "ठिकाण" }, // mr: for review
    state: { en: "State", mr: "राज्य" }, // mr: for review
    city: { en: "City", mr: "शहर" }, // mr: for review
    date: { en: "Date", mr: "दिनांक" }, // mr: for review
    time: { en: "Time", mr: "वेळ" }, // mr: for review
    close: { en: "Close", mr: "बंद करा" }, // mr: for review
    infoAria: { en: "Open calculation record", mr: "गणना नोंद पहा" }, // mr: for review
    reset: { en: "Reset", mr: "मूळ वेळ" }, // mr: for review
    noRise: { en: "No rise", mr: "उदय नाही" }, // mr: for review
    noSet: { en: "No set", mr: "अस्त नाही" }, // mr: for review
    retrograde: { en: "Retrograde", mr: "वक्री" }, // mr: for review
    retrogradeShort: { en: "R", mr: "व" }, // mr: for review
    direct: { en: "Direct", mr: "मार्गी" }, // mr: for review
    stationary: { en: "Stationary", mr: "स्तंभी" }, // mr: for review
    now: { en: "Now", mr: "आता" }, // mr: for review
    prevDayNav: { en: "Previous day", mr: "मागील दिवस" }, // mr: for review
    nextDayNav: { en: "Next day", mr: "पुढील दिवस" }, // mr: for review
    timeZoneNote: { en: "Times in", mr: "वेळा" }, // mr: for review
    minutesShort: { en: "min", mr: "मि." }, // mr: for review
  },

  // Today / Panchang screen
  today: {
    sunrise: { en: "Sunrise", mr: "सूर्योदय" }, // mr: for review
    sunset: { en: "Sunset", mr: "सूर्यास्त" }, // mr: for review
    nextSunrise: { en: "Next sunrise", mr: "पुढील सूर्योदय" }, // mr: for review
    hinduDay: { en: "Hindu day boundary", mr: "सूर्योदय ते सूर्योदय" }, // mr: for review
    vara: { en: "Vara (Weekday)", mr: "वार" }, // mr: for review
    tithi: { en: "Tithi", mr: "तिथी" }, // mr: for review
    nakshatra: { en: "Nakshatra", mr: "नक्षत्र" }, // mr: for review
    yoga: { en: "Yoga", mr: "योग" }, // mr: for review
    karana: { en: "Karana", mr: "करण" }, // mr: for review
    moonSign: { en: "Moon Sign (Rashi)", mr: "चंद्र राशी" }, // mr: for review
    sunSign: { en: "Sun Sign", mr: "सूर्य राशी" }, // mr: for review
    kalamHeading: { en: "Daily Time Bands", mr: "दैनिक कालविभाग" }, // mr: for review
    cleanHeading: { en: "Clean windows", mr: "दोषरहित वेळ" }, // mr: for review
    cleanHelp: {
      en: "Daytime outside Rahu Kalam, Yamaganda and Gulika",
      mr: "राहुकाळ, यमगंड आणि गुलिक वगळून दिवसाचा वेळ",
    }, // mr: for review
    showingAt: { en: "Showing the day at", mr: "दिवसाची ही वेळ दाखवत आहे" }, // mr: for review
    panchangHeading: { en: "Panchang Elements", mr: "पंचांग अंगे" }, // mr: for review
    signsHeading: { en: "Solar & Lunar Signs", mr: "राशी स्थिती" }, // mr: for review
    refTimeLabel: { en: "Highlight time", mr: "संदर्भ वेळ" }, // mr: for review
    refTimeHint: {
      en: "Highlights the active Panchang, Hora, and Lagna spans for this instant.",
      mr: "या वेळेनुसार सध्याची तिथी, होरा आणि लग्न दर्शवले जाते.",
    }, // mr: for review
    refTimeOutOfRange: {
      en: "Selected time is outside this Hindu day (sunrise to next sunrise).",
      mr: "निवडलेली वेळ या सूर्योदय-ते-सूर्योदय दिवसाच्या बाहेर आहे.",
    }, // mr: for review
    afterMidnightToggle: { en: "Next day (after 00:00)", mr: "पुढील दिवस (00:00 नंतर)" }, // mr: for review
    segmentLabel: { en: "Segment", mr: "भाग" }, // mr: for review
    paksha: {
      SHUKLA: { en: "Shukla", mr: "शुक्ल" }, // mr: for review
      KRISHNA: { en: "Krishna", mr: "कृष्ण" }, // mr: for review
    },
    inBandNow: { en: "Active now", mr: "सध्या चालू" }, // mr: for review
    allDay: { en: "All day", mr: "संपूर्ण दिवस" }, // mr: for review
  },

  // Kalams
  kalams: {
    RAHU_KALAM: { en: "Rahu Kalam", mr: "राहु काळ" }, // mr: for review
    YAMAGANDA: { en: "Yamaganda", mr: "यमगंड" }, // mr: for review
    GULIKA_KALAM: { en: "Gulika Kalam", mr: "गुलिक काळ" }, // mr: for review
  } satisfies Record<Kalam["kind"], Bilingual>,

  // Grahas
  grahas: {
    SUN: { en: "Sun", mr: "सूर्य" }, // mr: for review
    MOON: { en: "Moon", mr: "चंद्र" }, // mr: for review
    MARS: { en: "Mars", mr: "मंगळ" }, // mr: for review
    MERCURY: { en: "Mercury", mr: "बुध" }, // mr: for review
    JUPITER: { en: "Jupiter", mr: "गुरु" }, // mr: for review
    VENUS: { en: "Venus", mr: "शुक्र" }, // mr: for review
    SATURN: { en: "Saturn", mr: "शनी" }, // mr: for review
    RAHU: { en: "Rahu", mr: "राहु" }, // mr: for review
    KETU: { en: "Ketu", mr: "केतु" }, // mr: for review
  } satisfies Record<GrahaId, Bilingual>,

  // Hora & Lagna screen
  horaScreen: {
    heading: { en: "Hora & Lagna", mr: "होरा आणि लग्न" }, // mr: for review
    subheading: {
      en: "24 unequal Horas and exact Lagna transitions for the Hindu day.",
      mr: "सूर्योदय ते पुढील सूर्योदय या काळातील 24 होरा आणि अचूक लग्न वेळा.",
    }, // mr: for review
    horasHeading: { en: "24 Horas", mr: "24 होरा" }, // mr: for review
    dayHoras: { en: "Day Horas (Sunrise to Sunset)", mr: "दिवसाचे होरा (सूर्योदय ते सूर्यास्त)" }, // mr: for review
    nightHoras: { en: "Night Horas (Sunset to Next Sunrise)", mr: "रात्रीचे होरा (सूर्यास्त ते पुढील सूर्योदय)" }, // mr: for review
    lagnaHeading: { en: "Lagna Spans", mr: "लग्न वेळा" }, // mr: for review
    lagnaLordLabel: { en: "Lagna lord", mr: "लग्नेश" }, // mr: for review
    lagnaHoursHeading: { en: "Hourly Lagna and analysis", mr: "तासागणिक लग्न व विश्लेषण" }, // mr: for review
    lagnaHoursHelp: {
      en: "At each clock hour: the Lagna, the Lagnesh house, the Moon, Jupiter, Saturn and Mars, and Graha Drishti.",
      mr: "प्रत्येक तासाला: लग्न, लग्नेशाचे स्थान, चंद्र, गुरु, शनी व मंगळ, आणि ग्रह दृष्टी.",
    }, // mr: for review
    colTime: { en: "Time", mr: "वेळ" }, // mr: for review
    colLagna: { en: "Lagna", mr: "लग्न" }, // mr: for review
    colGrahasInLagna: { en: "Grahas in Lagna", mr: "लग्नातील ग्रह" }, // mr: for review
    inLagna: { en: "in Lagna", mr: "लग्नात" }, // mr: for review
    colLagnesh: { en: "Lagnesh", mr: "लग्नेश" }, // mr: for review
    colLagnaDrishti: { en: "Drishti on Lagna", mr: "लग्नावर दृष्टी" }, // mr: for review
    analysisHeading: { en: "Hour analysis", mr: "तासाचे विश्लेषण" }, // mr: for review
    analysisHelp: {
      en: "For the selected hour. Tap a row in the table below to change the hour.",
      mr: "निवडलेल्या तासासाठी. तास बदलण्यासाठी खालील तक्त्यातील ओळ निवडा.",
    }, // mr: for review
    positionsHeading: { en: "Positions", mr: "स्थिती" }, // mr: for review
    lagneshIn: { en: "Lagnesh in", mr: "लग्नेश" }, // mr: for review
    lagnaDrishtiHeading: { en: "Lagna Drishti", mr: "लग्न दृष्टी" }, // mr: for review
    lagnaDrishtiHelp: {
      en: "Grahas whose aspect falls on the Lagna sign.",
      mr: "ज्या ग्रहांची दृष्टी लग्न राशीवर पडते.",
    }, // mr: for review
    grahaDrishtiHeading: { en: "Graha-to-Graha Drishti", mr: "ग्रह-ग्रह दृष्टी" }, // mr: for review
    grahaDrishtiHelp: {
      en: "Aspects that fall on another graha's sign.",
      mr: "दुसऱ्या ग्रहाच्या राशीवर पडणाऱ्या दृष्टी.",
    }, // mr: for review
    drishtiCastHeading: { en: "Signs and houses aspected", mr: "दृष्टी पडणाऱ्या राशी व स्थाने" }, // mr: for review
    aspectWord: { en: "aspect", mr: "दृष्टी" }, // mr: for review
    noDrishti: { en: "None this hour", mr: "या तासाला नाही" }, // mr: for review
    drishtiRulesNote: {
      en: "Parashari aspects, whole sign, counted from the graha's own sign. Rahu and Ketu aspects are off in this version.",
      mr: "पाराशरी दृष्टी, संपूर्ण राशी पद्धत, ग्रहाच्या स्वतःच्या राशीपासून मोजून. या आवृत्तीत राहू व केतू दृष्टी बंद आहेत.",
    }, // mr: for review
    horaNumber: { en: "Hora", mr: "होरा" }, // mr: for review
    showingFor: { en: "Highlighting time", mr: "संदर्भ वेळ" }, // mr: for review
    jumpToToday: { en: "Change time on Today", mr: "आजच्या पानावर वेळ बदला" }, // mr: for review
  },

  // Any Time screen
  anyTime: {
    heading: { en: "Any Time Snapshot", mr: "कोणत्याही वेळेची स्थिती" }, // mr: for review
    subheading: {
      en: "Exact graha positions and Panchang snapshot for a chosen instant.",
      mr: "निवडलेल्या वेळेसाठी अचूक ग्रहस्थिती व पंचांग नोंद.",
    }, // mr: for review
    timeLabel: { en: "Time", mr: "वेळ" }, // mr: for review
    hourLabel: { en: "Hour", mr: "तास" }, // mr: for review
    minuteLabel: { en: "Minute", mr: "मिनिट" }, // mr: for review
    invalidTimeTitle: { en: "This local time cannot be used", mr: "ही स्थानिक वेळ वापरता येत नाही" }, // mr: for review
    invalidTimeBody: {
      en: "It falls in a daylight-saving change (it does not exist, or occurs twice). Choose another minute.",
      mr: "ही वेळ उन्हाळी वेळबदलात येते (अस्तित्वात नाही किंवा दोनदा येते). दुसरे मिनिट निवडा.",
    }, // mr: for review
    returnToNow: { en: "Use the current time", mr: "सध्याची वेळ घ्या" }, // mr: for review
    noSunriseTitle: { en: "No sunrise here on this date", mr: "या दिवशी येथे सूर्योदय नाही" }, // mr: for review
    noSunriseBody: {
      en: "The Hora needs the Hindu day, which starts at sunrise; at this latitude the Sun does not rise or set on this date (polar day or night).",
      mr: "होरा हिंदू दिवसावर, म्हणजे सूर्योदयावर अवलंबून आहे; या अक्षांशावर या दिवशी सूर्य उगवत किंवा मावळत नाही (ध्रुवीय दिवस किंवा रात्र).",
    }, // mr: for review
    placeModeList: { en: "City list", mr: "शहर यादी" }, // mr: for review
    placeModeCustom: { en: "Coordinates", mr: "अक्षांश-रेखांश" }, // mr: for review
    placeName: { en: "Place name", mr: "ठिकाणाचे नाव" }, // mr: for review
    latitude: { en: "Latitude", mr: "अक्षांश" }, // mr: for review
    longitude: { en: "Longitude", mr: "रेखांश" }, // mr: for review
    timeZone: { en: "Time zone", mr: "वेळ क्षेत्र" }, // mr: for review
    latitudeHint: {
      en: "Degrees, north positive: 19.567 or 19.567 N",
      mr: "अंश, उत्तर धन: 19.567 किंवा 19.567 N",
    }, // mr: for review
    longitudeHint: {
      en: "Degrees, east positive: 74.211 or 74.211 E",
      mr: "अंश, पूर्व धन: 74.211 किंवा 74.211 E",
    }, // mr: for review
    fieldInvalid: { en: "Check this value", mr: "ही किंमत तपासा" }, // mr: for review
    customNote: {
      en: "Used exactly as typed, at sea level (elevation 0 m).",
      mr: "जशी लिहिली तशीच वापरली जाते, समुद्रसपाटीवर (उंची 0 मी).",
    }, // mr: for review
    summaryHeading: { en: "Moment Summary", mr: "वेळेचा सारांश" }, // mr: for review
    horaLabel: { en: "Hora", mr: "होरा" }, // mr: for review
    lagnaLabel: { en: "Lagna", mr: "लग्न" }, // mr: for review
    grahaTableHeading: { en: "9 Graha Positions", mr: "नवग्रह स्थिती" }, // mr: for review
    colGraha: { en: "Graha", mr: "ग्रह" }, // mr: for review
    colSign: { en: "Sign", mr: "राशी" }, // mr: for review
    colDegree: { en: "Deg in Sign", mr: "अंश" }, // mr: for review
    colNakshatra: { en: "Nakshatra", mr: "नक्षत्र" }, // mr: for review
    colPada: { en: "Pada", mr: "चरण" }, // mr: for review
    colMotion: { en: "Motion", mr: "गती" }, // mr: for review
    snapshotAt: { en: "Snapshot at", mr: "नोंदीची वेळ" }, // mr: for review
    rulerHeading: { en: "Sidereal Longitude Scale (0°–360°)", mr: "निरयन रेखांश मोजपट्टी (0°–360°)" }, // mr: for review
    rulerHint: {
      en: "Tap a marker or row to inspect exact longitude and speed.",
      mr: "अचूक अंश व गती पाहण्यासाठी ग्रह चिन्हावर किंवा ओळीवर टॅप करा.",
    }, // mr: for review
    longitudeLabel: { en: "Longitude", mr: "रेखांश" }, // mr: for review
    speedLabel: { en: "Daily motion", mr: "दैनंदिन गती" }, // mr: for review
    lagnaShort: { en: "As", mr: "ल" }, // mr: for review
    viewSummary: { en: "Summary", mr: "सारांश" }, // mr: for review
    viewGrahas: { en: "9 Grahas", mr: "नवग्रह" }, // mr: for review
  },

  // Time picker (typed time plus hour and minute wheels)
  timePicker: {
    change: { en: "Change time", mr: "वेळ बदला" }, // mr: for review
    typeLabel: { en: "Type a time", mr: "वेळ लिहा" }, // mr: for review
    typeHint: { en: "e.g. 4:30 pm, 16:30 or 1630", mr: "उदा. 4:30 pm, 16:30 किंवा १६३०" }, // mr: for review
    invalid: { en: "Not a time. Try 4:30 pm or 16:30.", mr: "वेळ समजली नाही. 4:30 pm किंवा 16:30 असे लिहा." }, // mr: for review
    set: { en: "Set", mr: "ठरवा" }, // mr: for review
    hours: { en: "Hours", mr: "तास" }, // mr: for review
    minutes: { en: "Minutes", mr: "मिनिटे" }, // mr: for review
    done: { en: "Done", mr: "झाले" }, // mr: for review
    quick: { en: "Jump to", mr: "थेट जा" }, // mr: for review
  },

  // Interactive dial & compact view switchers
  interactive: {
    scrubHint: { en: "Drag across the Hindu day", mr: "दिवसभर वेळ सरकवा" }, // mr: for review
    dayArc: { en: "Daylight", mr: "दिनमान" }, // mr: for review
    nightArc: { en: "Night", mr: "रात्रमान" }, // mr: for review
    tabDayHoras: { en: "Day 12", mr: "दिवस 12" }, // mr: for review
    tabNightHoras: { en: "Night 12", mr: "रात्र 12" }, // mr: for review
    tabLagna: { en: "Lagna", mr: "लग्न" }, // mr: for review
    tapToJump: { en: "Tap a band to jump time", mr: "वेळ बदलण्यासाठी पट्टीवर टॅप करा" }, // mr: for review
    elapsed: { en: "elapsed", mr: "झाले" }, // mr: for review
    remaining: { en: "left", mr: "उरले" }, // mr: for review
    activeHora: { en: "Hora lord", mr: "होरा स्वामी" }, // mr: for review
    activeLagna: { en: "Rising Lagna", mr: "सध्याचे लग्न" }, // mr: for review
    enterTime: { en: "Enter time", mr: "वेळ टाका" }, // mr: for review
    dayLength: { en: "Daylight span", mr: "दिनमान" }, // mr: for review
  },

  // Extra features: Morning Card
  extras: {
    brandKicker: { en: "SIDEREAL ALMANAC", mr: "निरयन पंचांग" }, // mr: for review
    morningCardAria: { en: "Share or print the day", mr: "दिवसाचा सारांश शेअर किंवा प्रिंट करा" }, // mr: for review
    morningCardTitle: { en: "Daily Almanac Card", mr: "दैनंदिन पंचांग कार्ड" }, // mr: for review
    copyText: { en: "Copy summary", mr: "मजकूर कॉपी करा" }, // mr: for review
    copied: { en: "Copied!", mr: "कॉपी झाले!" }, // mr: for review
    printCard: { en: "Print / PDF", mr: "प्रिंट / PDF" }, // mr: for review
  },

  // Settings screen
  settings: {
    heading: { en: "Settings", mr: "सेटिंग्ज" }, // mr: for review
    languageHeading: { en: "Language", mr: "भाषा" }, // mr: for review
    languageHelp: {
      en: "Astrological names come directly from the data tables. Digits remain Western (0–9) in both languages.",
      mr: "ज्योतिषीय नावे थेट मूळ तक्त्यातून घेतली जातात. दोन्ही भाषांमध्ये अंक आंतरराष्ट्रीय (0–9) ठेवले आहेत.",
    }, // mr: for review
    reviewNoteTitle: { en: "Marathi translation status", mr: "मराठी भाषांतराची नोंद" }, // mr: for review
    reviewNoteBody: {
      en: "Marathi interface labels are marked for review with a native practitioner before final release.",
      mr: "मराठी इंटरफेसवरील शब्दप्रयोग अंतिम प्रकाशनापूर्वी तज्ज्ञांकडून तपासणीसाठी (for review) चिन्हांकित केले आहेत.",
    }, // mr: for review
    conventionsHeading: { en: "Calculation Conventions", mr: "गणना पद्धती" }, // mr: for review
    conventionsSubheading: {
      en: "Read-only conventions carried by the loaded report.",
      mr: "सध्याच्या नोंदीसाठी वापरलेली स्थिर गणना पद्धत (केवळ वाचण्यासाठी).",
    }, // mr: for review
    ayanamsha: { en: "Ayanamsha", mr: "अयनांश" }, // mr: for review
    node: { en: "Lunar node", mr: "राहु/केतु प्रकार" }, // mr: for review
    sunriseModel: { en: "Sunrise model", mr: "सूर्योदय व्याख्या" }, // mr: for review
    ruleSetVersion: { en: "Rule-set version", mr: "नियम संच आवृत्ती" }, // mr: for review
    legendHeading: { en: "Value Classification Key", mr: "मूल्य वर्गीकरण अर्थ" }, // mr: for review
    legendCalc: {
      en: "Derived directly from planetary longitudes or horizon geometry using Swiss Ephemeris.",
      mr: "थेट ग्रह-रेखांश किंवा क्षितिज गणितावरून स्विस इफेमेरीस वापरून काढलेली मूल्ये.",
    }, // mr: for review
    legendTrad: {
      en: "Divided from sunrise/sunset intervals according to classical Panchang rules.",
      mr: "पारंपारिक पंचांग नियमांनुसार सूर्योदय/सूर्यास्त विभागांवरून ठरवलेले कालविभाग.",
    }, // mr: for review
    conventionValues: {
      ayanamsha: {
        LAHIRI: { en: "Lahiri (Chitra Paksha)", mr: "लाहिरी (चित्रा पक्ष)" }, // mr: for review
        LAHIRI_ICRC: { en: "Lahiri (ICRC)", mr: "लाहिरी (ICRC)" }, // mr: for review
        LAHIRI_1940: { en: "Lahiri (1940)", mr: "लाहिरी (1940)" }, // mr: for review
        LAHIRI_VP285: { en: "Lahiri (VP285)", mr: "लाहिरी (VP285)" }, // mr: for review
        TRUE_CITRA: { en: "True Citra", mr: "सच्चित्रा" }, // mr: for review
      } satisfies Record<AyanamshaId, Bilingual>,
      node: {
        MEAN: { en: "Mean Node", mr: "मध्य राहु-केतु (Mean)" }, // mr: for review
        TRUE: { en: "True Node", mr: "स्पष्ट राहु-केतु (True)" }, // mr: for review
      } satisfies Record<NodeType, Bilingual>,
      sunrise: {
        "SUN-LIMB-NOREFR": {
          en: "Upper limb, no refraction (Kalnirnay Mumbai)",
          mr: "वरची कडा, अपवर्तन रहित (कालनिर्णय मुंबई)",
        }, // mr: for review
        "SUN-HINDU": { en: "Hindu (center, no refraction)", mr: "हिंदू पद्धत (केंद्र, अपवर्तन रहित)" }, // mr: for review
        "SUN-ASTRO": { en: "Astronomical (upper limb with refraction)", mr: "खगोलीय (वरची कडा, अपवर्तनासह)" }, // mr: for review
      } satisfies Record<SunriseModel, Bilingual>,
    },
  },

  // Calculation record sheet
  record: {
    title: { en: "Calculation record", mr: "गणना नोंद" }, // mr: for review
    dayRecord: { en: "Day record", mr: "दिवस नोंद" }, // mr: for review
    momentRecord: { en: "Moment record", mr: "क्षण नोंद" }, // mr: for review
    engineVersion: { en: "Engine version", mr: "इंजिन आवृत्ती" }, // mr: for review
    swissEphVersion: { en: "Swiss Ephemeris", mr: "स्विस इफेमेरीस" }, // mr: for review
    ephemeris: { en: "Ephemeris source", mr: "पंचांग आधार" }, // mr: for review
    tzdbVersion: { en: "TZDB version", mr: "कालविभाग डेटा (TZDB)" }, // mr: for review
    utcInstant: { en: "UTC instant", mr: "UTC वेळ" }, // mr: for review
    deltaT: { en: "ΔT (seconds)", mr: "ΔT (सेकंद)" }, // mr: for review
    computedAt: { en: "Computed at", mr: "गणनेची वेळ" }, // mr: for review
    place: { en: "Place", mr: "ठिकाण" }, // mr: for review
    coordinates: { en: "Coordinates", mr: "अक्षांश / रेखांश" }, // mr: for review
    elevation: { en: "Elevation", mr: "उंची" }, // mr: for review
    timeZone: { en: "Time zone", mr: "वेळ विभाग" }, // mr: for review
    placeSource: { en: "Place source", mr: "ठिकाण स्रोत" }, // mr: for review
    conventions: { en: "Conventions", mr: "गणना पद्धती" }, // mr: for review
    ephemerisFiles: { en: "Ephemeris files", mr: "इफेमेरीस फाइल्स" }, // mr: for review
    rawValues: { en: "Unrounded values", mr: "अपूर्णांकित मूल्ये" }, // mr: for review
    rawValuesHelp: {
      en: "Exactly as the engine returned them: longitudes and speeds in degrees, instants with milliseconds.",
      mr: "इंजिनने दिल्याप्रमाणे: रेखांश व गती अंशांत, वेळा मिलिसेकंदांसह.",
    }, // mr: for review
    noMoment: {
      en: "No moment report (the Any Time input is not a valid local time).",
      mr: "क्षण नोंद नाही (कोणतीही वेळ मधील वेळ वैध नाही).",
    }, // mr: for review
  },
} as const;
