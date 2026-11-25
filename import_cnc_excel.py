#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
import_cnc_excel.py
עיבוד נתוני קובץ מפעלי עיבוד שבבי ותעשייה והפקת seed_cnc_businesses.sql עבור Cloudflare D1.
תומך בקריאה באמצעות pandas או ישירות באמצעות zipfile+xml (תקני) ללא תלויות חיצוניות.
"""

import os
import sys
import re
import zipfile
import xml.etree.ElementTree as ET

if sys.platform == 'win32':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

# קובץ המקור בתיקייה
EXCEL_PATH = os.path.join(os.path.dirname(__file__), '150801586716202512892138336986.xls.xlsx')
OUTPUT_SQL = os.path.join(os.path.dirname(__file__), 'seed_cnc_businesses.sql')

TERRITORY_MAP = {
    'shfela': ['רחובות', 'ראשון לציון', 'ראשל"ץ', 'נס ציונה', 'יבנה', 'קרית מלאכי', 'רמלה', 'לוד', 'בת ים', 'חולון', 'אזור', 'כנות', 'גן יבנה', 'גבעת ברנר'],
    'south': ['באר שבע', 'ב"ש', 'ב"ש עמק שרה', 'אשדוד', 'אשקלון', 'אילת', 'דימונה', 'נתיבות', 'שדרות', 'רהט', 'קרית גת', 'קריית גת', 'ערד', 'עומר', 'משאבי שדה', 'שדה עוזיהו'],
    'jerusalem': ['ירושלים', 'מודיעין', 'מודיעין מכבי רעות', 'מודעין עלית', 'מודיעין עלית', 'בית שמש', 'מעלה אדומים', 'מישור אדומים', 'שילת'],
    'center': ['תל אביב', 'ת"א', 'כפר סבא', 'כ"ס', 'רעננה', 'הרצליה', 'נתניה', 'רמת גן', 'פתח תקוה', 'פתח תקווה', 'פ"ת', 'ראש העין', 'אור יהודה', 'יהוד', 'בני ברק', 'ב"ב', 'גבעתיים', 'ברקן', 'אריאל', 'כפר קאסם', 'כפר-קאסם', 'חדרה', 'פרדס חנה', 'אבן יהודה', 'קדימה', 'קיבוץ שפיים', 'קיבוץ געש']
}

def determine_territory(city_raw):
    city = str(city_raw).strip()
    for territory, cities in TERRITORY_MAP.items():
        if any(c in city for c in cities):
            return territory
    return 'north'  # כל יתר היישובים (חיפה, כרמיאל, גליל, עכו, תפן, מעלות וכו') משויכים לצפון

def detect_subcategory(name):
    n = str(name).lower()
    if any(k in n for k in ['זיווד', 'מארז', 'כיפוף']):
        return 'sheet_metal_enclosures'
    if any(k in n for k in ['לייזר', 'ארוזיה']):
        return 'laser_cutting'
    if any(k in n for k in ['מבלט', 'חיתוך', 'השחז', 'דימר', 'כרמקס', 'ישקר', 'ורגוס', 'להב']):
        return 'cutting_tools_molds'
    if any(k in n for k in ['יציק', 'יציקות', 'מגופים']):
        return 'metal_casting'
    if any(k in n for k in ['פלסט', 'פלסטיק', 'גומי']):
        return 'plastics_injection'
    if any(k in n for k in ['שבב', 'עיבוד שבבי', 'כרסום', 'חריטה', 'חרט', 'cnc', 'ס.נ.ס']):
        return 'cnc_machining'
    return 'general_industry'

def read_excel_rows(path):
    """קריאת שורות האקסל בצורה אוטונומית ללא צורך בספריות חיצוניות"""
    try:
        import pandas as pd
        df = pd.read_excel(path)
        rows = []
        for idx, row in df.iterrows():
            rows.append({k: ('' if pd.isna(v) else str(v)) for k, v in row.items()})
        return rows
    except Exception:
        # קריאה באמצעות zipfile + ElementTree המובנים בפייתון
        ns = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
        with zipfile.ZipFile(path, 'r') as z:
            sst_xml = ET.fromstring(z.read('xl/sharedStrings.xml'))
            shared_strings = [''.join(t.text or '' for t in si.findall('.//m:t', ns)) for si in sst_xml.findall('m:si', ns)]
            tree = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
            sheet_rows = tree.findall('.//m:row', ns)
            
            header_map = {}
            for c in sheet_rows[0].findall('m:c', ns):
                col_letter = re.sub(r'[0-9]', '', c.attrib.get('r', ''))
                v = c.find('m:v', ns)
                t = c.attrib.get('t')
                val = shared_strings[int(v.text)] if (t == 's' and v is not None and v.text) else ((v.text or '') if v is not None else '')
                header_map[col_letter] = val.strip()

            result_rows = []
            for r in sheet_rows[1:]:
                row_dict = {}
                for c in r.findall('m:c', ns):
                    col_letter = re.sub(r'[0-9]', '', c.attrib.get('r', ''))
                    v = c.find('m:v', ns)
                    t = c.attrib.get('t')
                    val = shared_strings[int(v.text)] if (t == 's' and v is not None and v.text) else ((v.text or '') if v is not None else '')
                    col_name = header_map.get(col_letter)
                    if col_name:
                        row_dict[col_name] = val.strip()
                result_rows.append(row_dict)
            return result_rows

def process():
    if not os.path.exists(EXCEL_PATH):
        print(f"Error: {EXCEL_PATH} not found.")
        sys.exit(1)

    raw_rows = read_excel_rows(EXCEL_PATH)
    valid_rows = []
    seen = set()

    for idx, row in enumerate(raw_rows, start=1):
        name = str(row.get('שם', '')).strip()
        if not name or name == 'nan' or 'לקוחות שונים' in name or 'TEST' in name:
            continue

        clean_name = re.sub(r'["\']', '', name)
        if clean_name in seen:
            continue
        seen.add(clean_name)

        city = str(row.get('עיר', '')).replace('nan', '').strip()
        address = str(row.get('כתובת', '')).replace('nan', '').strip()
        phone = str(row.get('טלפון', '')).replace('nan', '').strip()
        email = str(row.get('דוא"ל', '')).replace('nan', '').strip()
        hp = str(row.get('ח.פ', '')).replace('nan', '').strip()
        account_code = str(row.get('קוד חשבון', idx)).strip() or str(idx)

        territory = determine_territory(city)
        subcategory = detect_subcategory(name)
        biz_id = f"biz_cnc_{account_code}"

        notes = f"ח.פ: {hp}" if hp else ""

        valid_rows.append({
            'id': biz_id,
            'name': name.replace("'", "''"),
            'category': 'cnc_industry',
            'subcategory': subcategory,
            'territory': territory,
            'city': city.replace("'", "''"),
            'address': address.replace("'", "''"),
            'phone': phone,
            'email': email,
            'notes': notes
        })

    with open(OUTPUT_SQL, 'w', encoding='utf-8') as f:
        f.write("-- קובץ יבוא מפעלי עיבוד שבבי ותעשייה עבור Cloudflare D1\n")
        for b in valid_rows:
            sql = f"""INSERT OR REPLACE INTO businesses (id, name, category, subcategory, territory, city, address, phone, email, notes, data_source, verified, is_active) VALUES ('{b['id']}', '{b['name']}', '{b['category']}', '{b['subcategory']}', '{b['territory']}', '{b['city']}', '{b['address']}', '{b['phone']}', '{b['email']}', '{b['notes']}', 'cnc_industry_excel', 1, 1);\n"""
            f.write(sql)

    print(f"✅ עובדו בהצלחה {len(valid_rows)} מפעלי עיבוד שבבי ותעשייה!")
    print(f"📁 נוצר קובץ SQL בנתיב: {OUTPUT_SQL}")

if __name__ == '__main__':
    process()
