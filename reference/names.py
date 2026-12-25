"""Fixed name tables (English key, English label, Marathi label). Marathi labels to be reviewed by the primary user."""

RASHI = [("MESHA","Aries (Mesha)","मेष"),("VRISHABHA","Taurus (Vrishabha)","वृषभ"),("MITHUNA","Gemini (Mithuna)","मिथुन"),
         ("KARKA","Cancer (Karka)","कर्क"),("SIMHA","Leo (Simha)","सिंह"),("KANYA","Virgo (Kanya)","कन्या"),
         ("TULA","Libra (Tula)","तूळ"),("VRISHCHIKA","Scorpio (Vrishchika)","वृश्चिक"),("DHANU","Sagittarius (Dhanu)","धनु"),
         ("MAKARA","Capricorn (Makara)","मकर"),("KUMBHA","Aquarius (Kumbha)","कुंभ"),("MEENA","Pisces (Meena)","मीन")]
RASHI_LORD = ["MARS","VENUS","MERCURY","MOON","SUN","MERCURY","VENUS","MARS","JUPITER","SATURN","SATURN","JUPITER"]

NAKSHATRA = [("ASHWINI","Ashwini","अश्विनी"),("BHARANI","Bharani","भरणी"),("KRITTIKA","Krittika","कृत्तिका"),("ROHINI","Rohini","रोहिणी"),
  ("MRIGASHIRA","Mrigashira","मृगशीर्ष"),("ARDRA","Ardra","आर्द्रा"),("PUNARVASU","Punarvasu","पुनर्वसू"),("PUSHYA","Pushya","पुष्य"),
  ("ASHLESHA","Ashlesha","आश्लेषा"),("MAGHA","Magha","मघा"),("PURVA_PHALGUNI","Purva Phalguni","पूर्वा फाल्गुनी"),
  ("UTTARA_PHALGUNI","Uttara Phalguni","उत्तरा फाल्गुनी"),("HASTA","Hasta","हस्त"),("CHITRA","Chitra","चित्रा"),("SWATI","Swati","स्वाती"),
  ("VISHAKHA","Vishakha","विशाखा"),("ANURADHA","Anuradha","अनुराधा"),("JYESHTHA","Jyeshtha","ज्येष्ठा"),("MULA","Mula","मूळ"),
  ("PURVA_ASHADHA","Purva Ashadha","पूर्वाषाढा"),("UTTARA_ASHADHA","Uttara Ashadha","उत्तराषाढा"),("SHRAVANA","Shravana","श्रवण"),
  ("DHANISHTHA","Dhanishtha","धनिष्ठा"),("SHATABHISHA","Shatabhisha","शततारका"),("PURVA_BHADRAPADA","Purva Bhadrapada","पूर्वा भाद्रपदा"),
  ("UTTARA_BHADRAPADA","Uttara Bhadrapada","उत्तरा भाद्रपदा"),("REVATI","Revati","रेवती")]

_T = [("PRATIPADA","Pratipada","प्रतिपदा"),("DWITIYA","Dwitiya","द्वितीया"),("TRITIYA","Tritiya","तृतीया"),("CHATURTHI","Chaturthi","चतुर्थी"),
      ("PANCHAMI","Panchami","पंचमी"),("SHASHTHI","Shashthi","षष्ठी"),("SAPTAMI","Saptami","सप्तमी"),("ASHTAMI","Ashtami","अष्टमी"),
      ("NAVAMI","Navami","नवमी"),("DASHAMI","Dashami","दशमी"),("EKADASHI","Ekadashi","एकादशी"),("DWADASHI","Dwadashi","द्वादशी"),
      ("TRAYODASHI","Trayodashi","त्रयोदशी"),("CHATURDASHI","Chaturdashi","चतुर्दशी")]
TITHI = ([(f"SHUKLA_{k}",f"Shukla {e}",f"शु. {m}") for k,e,m in _T] + [("PURNIMA","Purnima","पौर्णिमा")] +
         [(f"KRISHNA_{k}",f"Krishna {e}",f"कृ. {m}") for k,e,m in _T] + [("AMAVASYA","Amavasya","अमावास्या")])

YOGA = [("VISHKAMBHA","Vishkambha","विष्कंभ"),("PRITI","Priti","प्रीति"),("AYUSHMAN","Ayushman","आयुष्मान"),("SAUBHAGYA","Saubhagya","सौभाग्य"),
  ("SHOBHANA","Shobhana","शोभन"),("ATIGANDA","Atiganda","अतिगंड"),("SUKARMA","Sukarma","सुकर्मा"),("DHRITI","Dhriti","धृती"),
  ("SHULA","Shula","शूल"),("GANDA","Ganda","गंड"),("VRIDDHI","Vriddhi","वृद्धी"),("DHRUVA","Dhruva","ध्रुव"),("VYAGHATA","Vyaghata","व्याघात"),
  ("HARSHANA","Harshana","हर्षण"),("VAJRA","Vajra","वज्र"),("SIDDHI","Siddhi","सिद्धी"),("VYATIPATA","Vyatipata","व्यतिपात"),
  ("VARIYAN","Variyan","वरियान"),("PARIGHA","Parigha","परिघ"),("SHIVA","Shiva","शिव"),("SIDDHA","Siddha","सिद्ध"),("SADHYA","Sadhya","साध्य"),
  ("SHUBHA","Shubha","शुभ"),("SHUKLA","Shukla","शुक्ल"),("BRAHMA","Brahma","ब्रह्मा"),("AINDRA","Aindra","ऐंद्र"),("VAIDHRITI","Vaidhriti","वैधृती")]

_KM = [("BAVA","Bava","बव"),("BALAVA","Balava","बालव"),("KAULAVA","Kaulava","कौलव"),("TAITILA","Taitila","तैतिल"),
       ("GARAJA","Garaja","गरज"),("VANIJA","Vanija","वणिज"),("VISHTI","Vishti","विष्टी")]
_KF = {0:("KIMSTUGHNA","Kimstughna","किंस्तुघ्न"),57:("SHAKUNI","Shakuni","शकुनी"),58:("CHATUSHPADA","Chatushpada","चतुष्पाद"),59:("NAGA","Naga","नाग")}
def karana(k):  # k = half-tithi 0..59
    return _KF.get(k) or _KM[(k-1)%7]

VARA = [("RAVIVAR","Sunday","रविवार"),("SOMVAR","Monday","सोमवार"),("MANGALVAR","Tuesday","मंगळवार"),("BUDHVAR","Wednesday","बुधवार"),
        ("GURUVAR","Thursday","गुरुवार"),("SHUKRAVAR","Friday","शुक्रवार"),("SHANIVAR","Saturday","शनिवार")]
VARA_LORD = ["SUN","MOON","MARS","MERCURY","JUPITER","VENUS","SATURN"]
HORA_SEQ = ["SUN","VENUS","MERCURY","MOON","SATURN","JUPITER","MARS"]  # Chaldean order, descending
# Day divided into 8 segments; segment number (1-based) by weekday Sun..Sat (rule-set rules-2026.12.0)
RAHU_KALAM = [8,2,7,5,6,4,3]
YAMAGANDA = [5,4,3,2,1,7,6]
GULIKA = [7,6,5,4,3,2,1]
# Graha Drishti (R2.5, agreed with the primary user): the signs a graha aspects, counted from its own
# sign (own sign = 1st), whole sign. Parashari: all 7th; Mars also 4th/8th, Jupiter 5th/9th, Saturn
# 3rd/10th. Rahu and Ketu special aspects are off in this first version.
DRISHTI_ID = "PARASHARI-WHOLE-SIGN-1"
DRISHTI = {"SUN":[7],"MOON":[7],"MARS":[4,7,8],"MERCURY":[7],"JUPITER":[5,7,9],"VENUS":[7],
           "SATURN":[3,7,10],"RAHU":[],"KETU":[]}

def named(table, i):  # i = 0-based
    k,e,m = table[i]; return {"index": i+1, "id": k, "label": {"en": e, "mr": m}}
