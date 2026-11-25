#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
import_all_b2b_data.py
סקריפט עיבוד מקיף ומאוחד לכל 3 קבצי מאגרי B2B:
1. 'לקוחות שבועיים (אזורי) סוכן.xlsx' (אספקה טכנית, טמבוריות, חומרי בניין, כלי עבודה)
2. '150801586716202512892138336986.xls.xlsx' (מפעלי עיבוד שבבי ותעשייה BGate)
3. 'רשימה אביעד חדשה.xlsx' (מפעלי CNC, לייזר, מכונות מתוך ERP כולל אתר, עובדים ושנת הקמה)

מבצע קריאה אוטונומית (zipfile+xml), מניעת כפילויות חכמה לפי ח.פ/שם נקי, מיזוג נתונים עשירים,
סיווג ל-6 קטגוריות ראשיות, שיוך גיאוגרפי מלא, והפקת seed_all_b2b_businesses.sql ו-seed_businesses.json.
"""

import os
import sys
import re
import json
import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime

if sys.platform == 'win32':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FILE1_PATH = os.path.join(BASE_DIR, 'לקוחות שבועיים (אזורי) סוכן.xlsx')
FILE2_PATH = os.path.join(BASE_DIR, '150801586716202512892138336986.xls.xlsx')
FILE3_PATH = os.path.join(BASE_DIR, 'רשימה אביעד חדשה.xlsx')

OUTPUT_SQL = os.path.join(BASE_DIR, 'seed_all_b2b_businesses.sql')
OUTPUT_SEED_SQL = os.path.join(BASE_DIR, 'seed_businesses.sql')
OUTPUT_JSON = os.path.join(BASE_DIR, 'src', 'data', 'seed_businesses.json')

# -------------------------------------------------------------
# מיפוי גיאוגרפי
# -------------------------------------------------------------
TERRITORY_MAP = {
    'shfela': [
        'רחובות', 'ראשון לציון', 'ראשל"ץ', 'ראשל״צ', 'נס ציונה', 'יבנה', 'קרית מלאכי',
        'קריית מלאכי', 'רמלה', 'לוד', 'בת ים', 'חולון', 'אזור', 'כנות', 'גן יבנה',
        'גבעת ברנר', 'באר יעקב', 'מזכרת בתיה', 'קרית עקרון', 'קריית עקרון', 'בני עייש'
    ],
    'south': [
        'באר שבע', 'ב"ש', 'ב״ש', 'ב"ש עמק שרה', 'עמק שרה', 'אשדוד', 'אשקלון', 'אילת',
        'דימונה', 'נתיבות', 'שדרות', 'רהט', 'קרית גת', 'קריית גת', 'ערד', 'עומר',
        'משאבי שדה', 'שדה עוזיהו', 'נאות חובב', 'ירוחם', 'מצפה רמון', 'חורה', 'כסייפה',
        'תל שבע', 'ערערה בנגב', 'מיתר', 'להבים', 'שער הנגב'
    ],
    'jerusalem': [
        'ירושלים', 'מודיעין', 'מודיעין מכבים רעות', 'מודיעין מכבי רעות', 'מודיעין עלית',
        'מודעין עלית', 'מודיעין עילית', 'בית שמש', 'מעלה אדומים', 'מישור אדומים',
        'שילת', 'גבעת זאב', 'מבשרת ציון', 'ביתר עילית', 'אבו גוש', 'הר אדר', 'צור הדסה'
    ],
    'center': [
        'תל אביב', 'ת"א', 'ת״א', 'תל אביב-יפו', 'כפר סבא', 'כ"ס', 'כ״ס', 'רעננה',
        'הרצליה', 'נתניה', 'רמת גן', 'פתח תקוה', 'פתח תקווה', 'פ"ת', 'פ״ת', 'ראש העין',
        'אור יהודה', 'יהוד', 'יהוד-מונוסון', 'בני ברק', 'ב"ב', 'ב״ב', 'גבעתיים', 'ברקן',
        'אריאל', 'כפר קאסם', 'כפר-קאסם', 'חדרה', 'פרדס חנה', 'פרדס חנה-כרכור', 'אבן יהודה',
        'קדימה', 'קדימה-צורן', 'צורן', 'תל מונד', 'שפיים', 'געש', 'שוהם', 'טייבה', 'טירה',
        'קלנסווה', 'זמר', "ג'לג'וליה", 'כפר ברא', 'עמק חפר', 'הוד השרון', 'רמת השרון'
    ]
}

# רשימת ערים מורחבת ממוינת לפי אורך יורד למניעת חיתוך שמות
ISRAEL_CITIES = [
    "כעבייה-טאבש-חג'גרה", "כאוכב אבו אל היגא", "כאוכב אבו אל היג'א", "בועינה-נוג'ידאת",
    "בועינה נוג'ידאת", "מנשיית א זבדה", "א.ת קדמת גליל", "קדמת גליל", "א.ת אלון תבור",
    "אלון תבור", "א.ת ציפורית", "ציפורית", "א.ת תפן", "מגדל תפן", "דלית אל כרמל",
    "דליית אל כרמל", "חצור הגלילית", "מעלות תרשיחא", "מג'ד אל כרום", "ביר אל מכסור",
    "באקה אלגרביה", "באקה אל גרביה", "באקה אל-גרביה", "טובא זנגריה", "טירה במשולש",
    "ג'ת המשולש", "ג'ת ינוח", "ג'דיידה מכר", "ג'דיידה-מכר", "אום אל פאחם", "אום אל-פחם",
    "אום אל פחם", "ראשון לציון", "קריית שמונה", "קרית שמונה", "קרית ביאליק", "קריית ביאליק",
    "קרית מוצקין", "קריית מוצקין", "קרית אתא", "קריית אתא", "קרית ים", "קריית ים",
    "קרית חיים", "קריית חיים", "בסמת טבעון", "קרית עקרון", "קריית עקרון",
    "כפר חסידים", "כפר מנדא", "כפר יאסיף", "כפר כורזים", "כפר סבא", "כפר קאסם",
    "כפר קרע", "כפר כנא", "כפר ורדים", "כפר יונה", "כפר תבור", "כפר ברא",
    "טירת הכרמל", "מגדל העמק", "רמת ישי", "פרדס חנה", "פרדס חנה-כרכור", "זכרון יעקב",
    "אור עקיבא", "מעלה אדומים", "מישור אדומים", "מודיעין עילית", "ביתר עילית",
    "גבעת זאב", "גבעת אולגה", "גבעת יואב", "גבעת שמואל", "מבשרת ציון",
    "אבו סנאן", "שייח דנון", "בית שאן", "בית רימון", "בית שמש", "בית ג'אן",
    "בית אלפא", "בית דגן", "כסרא סמיע", "גוש חלב", "יסוד המעלה", "מפרץ חיפה",
    "נוף הגליל", "דיר אל אסד", "דיר אל-אסד", "דיר חנא", "עין מאהל", "באר שבע",
    "פתח תקווה", "רמת גן", "רמת השרון", "הוד השרון", "ראש העין", "בני ברק",
    "בת ים", "תל אביב", "תל אביב-יפו", "נס ציונה", "באר יעקב", "חוף הכרמל",
    "עמק חפר", "עמק יזרעאל", "נאות חובב", "מצפה רמון", "קריית גת", "קרית מלאכי",
    "חיפה", "טמרה", "כאבול", "גילון", "בענה", "נחף", "כרמיאל", "אעבלין", "עילוט",
    "נצרת", "זלפה", "ביאדה", "שפרעם", "ריינה", "מושרייפה", "מוסמוס", "עתלית",
    "טבריה", "פרדיס", "יפיע", "ברטעה", "משהד", "שיבלי", "ערערה", "דבוריה",
    "עילבון", "ערה", "מג'אר", "בנימינה", "זמר", "קלנסווה", "טייבה", "עוספיה",
    "יקנעם", "אליקים", "עכו", "מזרעה", "נהריה", "שלומי", "טבעון", "זרזיר",
    "סכנין", "עראבה", "טורען", "נשר", "קצרין", "בוקעאתא", "מסעדה", "מג'דל שמס",
    "חדרה", "נתניה", "עפולה", "מיטב", "אכסאל", "מולדת", "מרחביה", "ג'וליס",
    "ירכא", "מעלות", "מעיליא", "חורפיש", "פקיעין", "חוסן", "צפת", "מירון",
    "אליפלט", "הרצליה", "ירושלים", "אשקלון", "מודיעין", "יבנה", "רהט", "רמלה",
    "לוד", "רחובות", "גדרה", "אשדוד", "חולון", "אילת", "דימונה", "ערד", "ירוחם",
    "שדרות", "נתיבות", "אופקים", "חריש", "שוהם", "אריאל", "ברקן", "כנות"
]
ISRAEL_CITIES_SORTED = sorted(list(set(ISRAEL_CITIES)), key=lambda x: len(x), reverse=True)

def determine_territory(city_raw: str) -> str:
    city = str(city_raw or '').strip()
    if not city:
        return 'center'
    for territory, cities in TERRITORY_MAP.items():
        if any(c in city for c in cities):
            return territory
    return 'north'

def extract_city(address: str, default_city: str = '') -> str:
    text = f"{address or ''} {default_city or ''}".strip()
    for city in ISRAEL_CITIES_SORTED:
        if city in text:
            return city
    if default_city:
        return default_city.strip()
    parts = re.split(r'[\s,]+', (address or '').strip())
    return parts[0] if parts and parts[0] else 'ישראל'

# -------------------------------------------------------------
# נרמול ומיזוג כפילויות
# -------------------------------------------------------------
def clean_company_name(name: str) -> str:
    if not name:
        return ''
    n = str(name).strip()
    n = re.sub(r'["״\'׳\(\)\,\.\-]', ' ', n)
    n = re.sub(r'\b(בע"מ|בעמ|בע״מ|בע מ|בע|בע`מ|ושות|ושות\'|שות\'|שות|ישראל|תעשיות|מפעל|מפעלי|ltd|limited|inc)\b', '', n, flags=re.IGNORECASE)
    n = re.sub(r'\s+', ' ', n).strip().lower()
    return n

def clean_hp(val: any) -> str:
    if not val:
        return ''
    digits = re.sub(r'[^0-9]', '', str(val))
    if 7 <= len(digits) <= 9:
        return digits.zfill(9)
    return ''

# -------------------------------------------------------------
# סיווג קטגוריות ותחומים מבוקשים
# -------------------------------------------------------------
def classify_business(name: str, notes: str, source_type: str = '') -> tuple[str, str]:
    text = f"{name or ''} {notes or ''}".lower()

    # 1. זיווד אלקטרוני, לייזר ומבלטים (sheet_metal / laser_cutting / molds)
    if any(k in text for k in ['זיווד', 'מארז', 'כיפוף']):
        return ('sheet_metal', 'sheet_metal_enclosures')
    if any(k in text for k in ['לייזר', 'ארוזיה', 'חיתוך בלייזר']):
        return ('sheet_metal', 'laser_cutting')
    if any(k in text for k in ['מבלט', 'חיתוך', 'השחז', 'דימר', 'כרמקס', 'ישקר', 'ורגוס', 'להב']):
        return ('sheet_metal', 'cutting_tools_molds')

    # 2. עיבוד שבבי, כרסום וחריטה CNC (cnc_industry / cnc_machining)
    if any(k in text for k in ['שבב', 'עיבוד שבבי', 'כרסום', 'חריטה', 'חרט', 'cnc', 'ס.נ.ס', 'מכונות', 'מכניקה']):
        return ('cnc_industry', 'cnc_machining')
    if any(k in text for k in ['יציק', 'יציקות', 'מגופים']):
        return ('cnc_industry', 'metal_casting')
    if any(k in text for k in ['פלסט', 'פלסטיק', 'גומי']):
        return ('cnc_industry', 'plastics_injection')
    if source_type in ['cnc_bgate', 'cnc_erp']:
        return ('cnc_industry', 'general_industry')

    # 3. קרמיקה וחיפויים (ceramics)
    if any(k in text for k in ['קרמיקה', 'סניטרי', 'אריחים', 'ריצוף', 'שיש', 'גרניט', 'פורצלן', 'ברזים', 'מקלחונים']):
        return ('ceramics', 'ceramics')

    # 4. כלי עבודה ופרזול (tools / hardware)
    if any(k in text for k in ['כלי עבודה', 'מקיטה', 'בוש', 'דיסק', 'מברגות', 'מקדחות', 'השכרת כלים', 'כלי גינון']):
        return ('tools', 'tools')
    if any(k in text for k in ['פרזול', 'מנעולים', 'דלתות', 'מסגריה', 'אלומיניום']):
        return ('tools', 'hardware')

    # 5. אספקה טכנית, טמבוריות וצבע (technical_supplies / paint)
    if any(k in text for k in ['צבע', 'טמבור', 'טמבוריה', 'נירלט', 'שפכטל', 'גוונים', 'מצבעה', 'יעקבי']):
        return ('technical_supplies', 'paint')
    if any(k in text for k in ['אספקה טכנית', 'אספקה', 'טכני', 'ברגים', 'מיסבים', 'הידראוליקה', 'פנאומטיקה', 'ריתוך']):
        return ('technical_supplies', 'technical_supplies')

    # 6. חומרי בניין, בלוק, ברזל ואיטום (building_materials / waterproofing)
    if any(k in text for k in ['איטום', 'בידוד', 'יריעות', 'ביטומן', 'פוליגג', 'סיקה', 'זפת']):
        return ('building_materials', 'waterproofing')

    return ('building_materials', 'building_materials')

# -------------------------------------------------------------
# קריאת גיליונות אקסל מובנית
# -------------------------------------------------------------
def read_xlsx_all(path: str) -> list[dict]:
    if not os.path.exists(path):
        print(f"Warning: File {path} not found.")
        return []
    with zipfile.ZipFile(path, 'r') as z:
        wb_xml = ET.fromstring(z.read('xl/workbook.xml'))
        sheets = [
            (s.attrib['name'], s.attrib['{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'])
            for s in wb_xml.findall('.//{http://schemas.openxmlformats.org/spreadsheetml/2006/main}sheet')
        ]
        rels_xml = ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
        rel_map = {
            r.attrib['Id']: r.attrib['Target']
            for r in rels_xml.findall('.//{http://schemas.openxmlformats.org/package/2006/relationships}Relationship')
        }
        sst_xml = ET.fromstring(z.read('xl/sharedStrings.xml'))
        shared_strings = [''.join(t.text or '' for t in si.findall('.//m:t', NS)) for si in sst_xml.findall('m:si', NS)]

        all_rows = []
        for s_name, rId in sheets:
            target = rel_map[rId]
            if not target.startswith('xl/'):
                target = 'xl/' + target
            tree = ET.fromstring(z.read(target))
            rows = tree.findall('.//m:row', NS)
            if not rows:
                continue

            header_idx = None
            col_map = {}
            for r in rows:
                r_idx = int(r.attrib.get('r', 0))
                row_dict = {}
                for c in r.findall('m:c', NS):
                    col = re.sub(r'[0-9]', '', c.attrib.get('r', ''))
                    t = c.attrib.get('t')
                    v = c.find('m:v', NS)
                    val = shared_strings[int(v.text)] if (t == 's' and v is not None and v.text) else ((v.text or '') if v is not None else '')
                    row_dict[col] = val.strip()

                if header_idx is None:
                    non_empty = [v for v in row_dict.values() if v]
                    # זיהוי שורת כותרת לפי מילות מפתח
                    if any(k in non_empty for k in ['כרטיס', 'שם', 'שם לקוח', 'קוד חשבון', 'מס. לקוח']):
                        header_idx = r_idx
                        col_map = {col: val for col, val in row_dict.items() if val}
                        continue
                elif r_idx > header_idx:
                    data_row = {col_map[col]: val for col, val in row_dict.items() if col in col_map}
                    data_row['_sheet'] = s_name
                    all_rows.append(data_row)
        return all_rows

def clean_sql_str(val: any) -> str:
    if val is None or val == '' or str(val).strip() == 'nan':
        return 'NULL'
    s = str(val).strip().replace("'", "''")
    return f"'{s}'"

# -------------------------------------------------------------
# מנוע האיחוד והעיבוד הראשי
# -------------------------------------------------------------
def process_all_b2b_data():
    print("=" * 60)
    print("🚀 מתחיל עיבוד ואיחוד מקיף של 3 מאגרי B2B...")
    print("=" * 60)

    # מבנה נתונים לעסקים מאוחדים
    unified_businesses: list[dict] = []
    by_hp: dict[str, dict] = {}
    by_clean_name: dict[str, dict] = {}

    def merge_or_insert(candidate: dict) -> None:
        hp = candidate.get('hp') or ''
        cnm = candidate.get('clean_name') or ''

        existing = None
        if hp and hp in by_hp:
            existing = by_hp[hp]
        elif cnm and cnm in by_clean_name:
            existing = by_clean_name[cnm]

        if existing:
            # מיזוג נתונים עשירים
            if not existing.get('website') and candidate.get('website'):
                existing['website'] = candidate['website']
            if not existing.get('employees') and candidate.get('employees'):
                existing['employees'] = candidate['employees']
            if not existing.get('yearEstablished') and candidate.get('yearEstablished'):
                existing['yearEstablished'] = candidate['yearEstablished']
            if not existing.get('phone') and candidate.get('phone'):
                existing['phone'] = candidate['phone']
            if not existing.get('email') and candidate.get('email'):
                existing['email'] = candidate['email']
            if not existing.get('contact_person') and candidate.get('contact_person'):
                existing['contact_person'] = candidate['contact_person']
            if not existing.get('address') and candidate.get('address'):
                existing['address'] = candidate['address']
            if not existing.get('city') and candidate.get('city'):
                existing['city'] = candidate['city']
            if candidate.get('hp') and not existing.get('hp'):
                existing['hp'] = candidate['hp']
                by_hp[candidate['hp']] = existing

            # עדכון סיווג אם המועמד החדש ספציפי יותר מ-general_industry
            if existing.get('subcategory') == 'general_industry' and candidate.get('subcategory') != 'general_industry':
                existing['category'] = candidate['category']
                existing['subcategory'] = candidate['subcategory']

            # מיזוג מקורות נתונים
            for ds in candidate.get('dataSources', []):
                if ds not in existing['dataSources']:
                    existing['dataSources'].append(ds)

            # מיזוג הערות
            if candidate.get('notes') and candidate['notes'] not in existing.get('notes', ''):
                existing['notes'] = (existing.get('notes', '') + ' | ' + candidate['notes']).strip(' |')

            # מיזוג מסלול סוכן ומקור
            if candidate.get('day_route') and not existing.get('day_route'):
                existing['day_route'] = candidate['day_route']
            if candidate.get('source') and not existing.get('source'):
                existing['source'] = candidate['source']
        else:
            unified_businesses.append(candidate)
            if hp:
                by_hp[hp] = candidate
            if cnm:
                by_clean_name[cnm] = candidate

    # ---------------------------------------------------------
    # קובץ 1: לקוחות שבועיים סוכן שטח
    # ---------------------------------------------------------
    print(f"\n📂 קורא קובץ 1: {os.path.basename(FILE1_PATH)}...")
    f1_rows = read_xlsx_all(FILE1_PATH)
    f1_count = 0
    for r in f1_rows:
        if r.get('_sheet') == 'ריכוז שבועי':
            continue
        name = r.get('כרטיס', '').strip()
        if not name or name in ['כרטיס', 'משרד', 'וחוזר חלילה']:
            continue
        notes = r.get('הערות', '').strip()
        agent_notes = r.get('הערות סוכן', '').strip()
        combined_notes = f"{notes} {agent_notes}".strip()
        if 'לא רלוונטי' in combined_notes or 'כרגע לא רלוונטי' in combined_notes:
            continue

        raw_addr = r.get('כתובת', '').strip()
        contact = r.get('איש קשר', '').strip()
        city = extract_city(raw_addr)
        territory = determine_territory(city)
        cat, subcat = classify_business(name, combined_notes, 'field_agent')
        cnm = clean_company_name(name)

        f1_count += 1
        day_route = r.get('_sheet', '').strip()
        merge_or_insert({
            'id': f"b2b_agent_{f1_count:04d}",
            'name': name,
            'clean_name': cnm,
            'hp': '',
            'category': cat,
            'subcategory': subcat,
            'territory': territory,
            'city': city,
            'address': raw_addr or city,
            'phone': '',
            'email': '',
            'website': '',
            'contact_person': contact,
            'employees': None,
            'yearEstablished': None,
            'notes': combined_notes,
            'source': 'agent_route',
            'day_route': day_route,
            'dataSources': ['סוכן שטח B2B'],
            'verified': 1,
            'is_active': 1
        })
    print(f"✓ עובדו מקובץ 1: {f1_count} רשומות (מצטבר ייחודי: {len(unified_businesses)})")

    # ---------------------------------------------------------
    # קובץ 2: מפעלי עיבוד שבבי ותעשייה BGate
    # ---------------------------------------------------------
    print(f"\n📂 קורא קובץ 2: {os.path.basename(FILE2_PATH)}...")
    f2_rows = read_xlsx_all(FILE2_PATH)
    f2_count = 0
    for r in f2_rows:
        name = r.get('שם', '').strip()
        if not name or name == 'nan' or 'לקוחות שונים' in name or 'TEST' in name:
            continue
        hp = clean_hp(r.get('ח.פ', '') or r.get('ח.פ2', ''))
        city = r.get('עיר', '').replace('nan', '').strip()
        addr = r.get('כתובת', '').replace('nan', '').strip()
        phone = r.get('טלפון', '').replace('nan', '').strip()
        email = r.get('דוא"ל', '').replace('nan', '').strip()
        account_code = r.get('קוד חשבון', '').strip()

        city_clean = extract_city(f"{addr} {city}", city)
        territory = determine_territory(city_clean)
        cat, subcat = classify_business(name, '', 'cnc_bgate')
        cnm = clean_company_name(name)

        f2_count += 1
        notes = f"ח.פ: {hp}" if hp else ""
        merge_or_insert({
            'id': f"b2b_cnc_{account_code or f2_count}",
            'name': name,
            'clean_name': cnm,
            'hp': hp,
            'category': cat,
            'subcategory': subcat,
            'territory': territory,
            'city': city_clean,
            'address': addr or city_clean,
            'phone': phone,
            'email': email,
            'website': '',
            'contact_person': '',
            'employees': None,
            'yearEstablished': None,
            'notes': notes,
            'source': 'bgate_industry',
            'day_route': None,
            'dataSources': ['תעשייה BGate'],
            'verified': 1,
            'is_active': 1
        })
    print(f"✓ עובדו מקובץ 2: {f2_count} רשומות (מצטבר ייחודי: {len(unified_businesses)})")

    # ---------------------------------------------------------
    # קובץ 3: מפעלי CNC מתוך ERP אביעד (כולל עובדים, שנת הקמה ואתר)
    # ---------------------------------------------------------
    print(f"\n📂 קורא קובץ 3: {os.path.basename(FILE3_PATH)}...")
    f3_rows = read_xlsx_all(FILE3_PATH)
    f3_count = 0
    f3_merged = 0
    for r in f3_rows:
        name = r.get('שם לקוח', '').strip()
        if not name or name == 'nan' or 'לקוחות שונים' in name or 'TEST' in name:
            continue
        # בדיקת סטטוס לא פעיל
        if r.get('לא פעיל') == 'Y' or r.get('סטטוס') == 'לא פעיל':
            continue

        hp = clean_hp(r.get("מס' חברה", '') or r.get('תיק מע"מ', ''))
        city = r.get('עיר', '').replace('nan', '').strip()
        addr1 = r.get('כתובת', '').replace('nan', '').strip()
        addr2 = r.get('כתובת - שורה 2', '').replace('nan', '').strip()
        full_addr = [addr1, addr2]
        full_addr = ' '.join([a for a in full_addr if a]).strip()

        phone = r.get('טלפון', '').replace('nan', '').strip()
        email = r.get('e-mail', '').replace('nan', '').strip()
        website = r.get('Web Site', '').replace('nan', '').strip()
        emp_raw = r.get('מספר עובדים', '')
        year_raw = r.get('שנת הקמה', '')
        notes = r.get('הערות לקוח', '').replace('nan', '').strip()

        # ניקוי עובדים ושנת הקמה
        employees = None
        if emp_raw and emp_raw != 'nan':
            try:
                e_val = int(float(emp_raw))
                if e_val > 0:
                    employees = e_val
            except Exception:
                pass

        year_est = None
        if year_raw and year_raw != 'nan':
            try:
                y_val = int(float(year_raw))
                if 1900 <= y_val <= datetime.now().year:
                    year_est = y_val
            except Exception:
                pass

        city_clean = extract_city(f"{full_addr} {city}", city)
        territory = determine_territory(city_clean)
        cat, subcat = classify_business(name, r.get('תחום עיסוק', '') + ' ' + notes, 'cnc_erp')
        cnm = clean_company_name(name)

        if hp and hp in by_hp or cnm and cnm in by_clean_name:
            f3_merged += 1

        f3_count += 1
        notes_full = f"ח.פ: {hp}" if hp else ""
        if notes:
            notes_full = f"{notes_full} | {notes}".strip(' |')

        merge_or_insert({
            'id': f"b2b_erp_{r.get('מס. לקוח', f3_count)}",
            'name': name,
            'clean_name': cnm,
            'hp': hp,
            'category': cat,
            'subcategory': subcat,
            'territory': territory,
            'city': city_clean,
            'address': full_addr or city_clean,
            'phone': phone,
            'email': email,
            'website': website,
            'contact_person': '',
            'employees': employees,
            'yearEstablished': year_est,
            'notes': notes_full,
            'source': 'erp_aviad',
            'day_route': None,
            'dataSources': ['מפעלי ERP אביעד'],
            'verified': 1,
            'is_active': 1
        })
    print(f"✓ עובדו מקובץ 3: {f3_count} רשומות (מתוכם {f3_merged} מוזגו לרשומות קיימות)")
    print(f"⭐ סה\"כ עסקים ייחודיים במאגר המאוחד: {len(unified_businesses)}")

    # סטטיסטיקות
    cat_counts = {}
    terr_counts = {}
    with_site = 0
    with_emp = 0
    with_phone = 0
    with_email = 0

    for b in unified_businesses:
        cat_counts[b['category']] = cat_counts.get(b['category'], 0) + 1
        terr_counts[b['territory']] = terr_counts.get(b['territory'], 0) + 1
        if b.get('website'): with_site += 1
        if b.get('employees'): with_emp += 1
        if b.get('phone'): with_phone += 1
        if b.get('email'): with_email += 1

    print("\n📊 פילוח קטגוריות ראשיות:")
    for k, v in cat_counts.items():
        print(f"  • {k}: {v}")

    print("\n🗺️ פילוח טריטוריות:")
    for k, v in terr_counts.items():
        print(f"  • {k}: {v}")

    print(f"\n💎 נתונים מועשרים: אתר אינטרנט: {with_site}, מספר עובדים: {with_emp}, טלפונים: {with_phone}, דוא\"ל: {with_email}")

    # ---------------------------------------------------------
    # הפקת seed_businesses.sql ו-seed_all_b2b_businesses.sql
    # ---------------------------------------------------------
    print(f"\n📝 כותב קובצי SQL: {OUTPUT_SEED_SQL} ו-{OUTPUT_SQL}...")
    sql_lines = []
    sql_lines.append("-- seed_businesses.sql: מאגר עסקים B2B מאוחד ומקיף (3 מקורות)\n")
    sql_lines.append(f"-- הופק בתאריך: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
    sql_lines.append(f"-- סה\"כ רשומות מאוחדות: {len(unified_businesses)}\n\n")

    for idx, b in enumerate(unified_businesses, start=1):
        biz_id = f"b2b_{idx:05d}"
        name_val = clean_sql_str(b['name'])
        cat_val = clean_sql_str(b['category'])
        subcat_val = clean_sql_str(b['subcategory'])
        terr_val = clean_sql_str(b['territory'])
        city_val = clean_sql_str(b.get('city'))
        addr_val = clean_sql_str(b.get('address') or b.get('city') or 'ישראל')
        phone_val = clean_sql_str(b.get('phone'))
        email_val = clean_sql_str(b.get('email'))
        web_val = clean_sql_str(b.get('website'))
        contact_val = clean_sql_str(b.get('contact_person'))
        emp_val = b['employees'] if b.get('employees') is not None else 'NULL'
        year_val = b['yearEstablished'] if b.get('yearEstablished') is not None else 'NULL'
        notes_val = clean_sql_str(b.get('notes'))
        source_val = clean_sql_str(b.get('source') or 'import')
        day_route_val = clean_sql_str(b.get('day_route'))
        data_src = json.dumps(b.get('dataSources', ['מאגר B2B']), ensure_ascii=False)
        data_src_val = clean_sql_str(data_src)
        now_iso = clean_sql_str(datetime.now().strftime('%Y-%m-%d %H:%M:%S'))

        sql = (
            f"INSERT OR REPLACE INTO businesses ("
            f"id, name, category, subcategory, territory, city, address, phone, email, website, "
            f"contact_person, employees, yearEstablished, notes, source, day_route, data_source, verified, is_active, created_at, lastUpdated"
            f") VALUES ("
            f"'{biz_id}', {name_val}, {cat_val}, {subcat_val}, {terr_val}, {city_val}, {addr_val}, "
            f"{phone_val}, {email_val}, {web_val}, {contact_val}, {emp_val}, {year_val}, "
            f"{notes_val}, {source_val}, {day_route_val}, {data_src_val}, 1, 1, {now_iso}, {now_iso}"
            f");\n"
        )
        sql_lines.append(sql)

    full_sql_content = "".join(sql_lines)
    with open(OUTPUT_SEED_SQL, 'w', encoding='utf-8') as sf:
        sf.write(full_sql_content)
    with open(OUTPUT_SQL, 'w', encoding='utf-8') as af:
        af.write(full_sql_content)
    print(f"✓ נוצרו בהצלחה קובצי SQL עם {len(unified_businesses)} רשומות!")

    # ---------------------------------------------------------
    # עדכון seed_businesses.json עבור דף המאגר באתר
    # ---------------------------------------------------------
    print(f"\n📦 מעדכן קובץ JSON סטטי לאתר: {OUTPUT_JSON}...")
    os.makedirs(os.path.dirname(OUTPUT_JSON), exist_ok=True)
    json_export = []
    for idx, b in enumerate(unified_businesses, start=1):
        biz_id = f"b2b_{idx:05d}"
        json_export.append({
            'id': biz_id,
            'name': b['name'],
            'category': b['category'],
            'subcategory': b['subcategory'],
            'territory': b['territory'],
            'city': b.get('city') or '',
            'address': b.get('address') or b.get('city') or 'ישראל',
            'phone': b.get('phone') or None,
            'email': b.get('email') or None,
            'website': b.get('website') or None,
            'contactPerson': b.get('contact_person') or None,
            'contact_person': b.get('contact_person') or None,
            'employees': b.get('employees'),
            'yearEstablished': b.get('yearEstablished'),
            'notes': b.get('notes') or None,
            'source': b.get('source') or 'import',
            'day_route': b.get('day_route') or None,
            'verified': True,
            'is_active': True,
            'dataSources': b.get('dataSources', ['מאגר B2B ארצי']),
            'lastUpdated': datetime.now().isoformat()
        })

    with open(OUTPUT_JSON, 'w', encoding='utf-8') as jf:
        json.dump(json_export, jf, ensure_ascii=False, indent=2)
    print(f"✓ יוצאו בהצלחה {len(json_export)} עסקים ל-JSON!")
    print("\n🎉 סיום תהליך בהצלחה!")

if __name__ == '__main__':
    process_all_b2b_data()
