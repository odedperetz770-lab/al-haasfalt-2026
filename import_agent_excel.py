#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
import_agent_excel.py
עיבוד נתוני קובץ אקסל סוכן שטח והפקת seed_businesses.sql עבור טבלת businesses ב-D1.
תומך בקריאה ישירה של קובץ XLSX ללא ספריות חיצוניות (באמצעות zipfile ו-xml).
"""

import os
import sys
import re
import json
import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime

NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}

# רשימת ערים בישראל מסודרת לפי אורך יורד (כדי ששמות מרובי מילים כמו "דיר אל אסד" יותאמו לפני "דיר")
ISRAEL_CITIES = [
    # שמות ארוכים מרובי מילים
    "כעבייה-טאבש-חג'גרה", "כאוכב אבו אל היגא", "כאוכב אבו אל היג'א", "בועינה-נוג'ידאת",
    "בועינה נוג'ידאת", "מנשיית א זבדה", "א.ת קדמת גליל", "קדמת גליל", "דלית אל כרמל",
    "דליית אל כרמל", "חצור הגלילית", "מעלות תרשיחא", "מג'ד אל כרום", "ביר אל מכסור",
    "באקה אלגרביה", "באקה אל גרביה", "טובא זנגריה", "טירה במשולש", "ג'ת המשולש",
    "ג'ת ינוח", "ג'דיידה מכר", "ג'דיידה-מכר", "אום אל פאחם", "אום אל-פחם",
    "ראשון לציון", "קריית שמונה", "קרית שמונה", "קרית ביאליק", "קריית ביאליק",
    "קרית מוצקין", "קריית מוצקין", "קרית אתא", "קריית אתא", "קרית ים", "קריית ים",
    "קרית חיים", "קריית חיים", "בסמת טבעון", "קרית עקרון", "קריית עקרון",
    "כפר חסידים", "כפר מנדא", "כפר יאסיף", "כפר כורזים", "כפר סבא", "כפר קאסם",
    "כפר קרע", "כפר כנא", "כפר ורדים", "כפר יונה", "כפר תבור", "כפר ברא",
    "טירת הכרמל", "מגדל העמק", "רמת ישי", "פרדס חנה", "פרדס חנה-כרכור", "פרדס חנה כרכור",
    "זכרון יעקב", "אור עקיבא", "מעלה אדומים", "מודיעין עילית", "ביתר עילית",
    "גבעת זאב", "גבעת אולגה", "גבעת יואב", "גבעת שמואל", "מבשרת ציון",
    "אבו סנאן", "שייח דנון", "בית שאן", "בית רימון", "בית שמש", "בית ג'אן",
    "בית אלפא", "בית דגן", "כסרא סמיע", "כסרא-סמיע", "גוש חלב", "יסוד המעלה",
    "מפרץ חיפה", "נוף הגליל", "דיר אל אסד", "דיר אל-אסד", "דיר חנא", "עין מאהל",
    "באר שבע", "פתח תקווה", "רמת גן", "רמת השרון", "הוד השרון", "ראש העין",
    "בני ברק", "בת ים", "תל אביב", "תל אביב-יפו", "נס ציונה", "באר יעקב",
    "חוף הכרמל", "עמק חפר", "עמק יזרעאל", "נאות חובב", "מצפה רמון", "קריית גת",
    "קרית מלאכי", "נצרת עילית",

    # שמות ערים ויישובים במילה אחת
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
    "שדרות", "נתיבות", "אופקים", "חריש", "שוהם", "חברון", "אריאל"
]

# מיון לפי אורך יורד כדי לתפוס שמות מורכבים קודם
ISRAEL_CITIES_SORTED = sorted(list(set(ISRAEL_CITIES)), key=lambda x: len(x), reverse=True)

# מיפוי ערים למחוזות/טריטוריות
def infer_territory(city: str) -> str:
    if not city:
        return 'center'
    
    city = city.strip()
    
    jerusalem_cities = [
        'ירושלים', 'בית שמש', 'מעלה אדומים', 'מבשרת ציון', 'גבעת זאב', 'ביתר עילית',
        'אבו גוש', 'הר אדר', 'קריית יערים', 'צור הדסה'
    ]
    if any(c in city for c in jerusalem_cities):
        return 'jerusalem'
    
    south_cities = [
        'באר שבע', 'אשקלון', 'אשדוד', 'קריית גת', 'קרית גת', 'שדרות', 'נתיבות', 'אופקים',
        'דימונה', 'ערד', 'ירוחם', 'מצפה רמון', 'אילת', 'רהט', 'נאות חובב', 'עומר',
        'מיתר', 'להבים', 'חורה', 'כסייפה', 'תל שבע', 'ערערה בנגב', 'קרית מלאכי', 'קריית מלאכי'
    ]
    if any(c in city for c in south_cities):
        return 'south'
    
    shfela_cities = [
        'ראשון לציון', 'רחובות', 'נס ציונה', 'רמלה', 'לוד', 'יבנה', 'גדרה', 'באר יעקב',
        'מודיעין', 'מודיעין עילית', 'שוהם', 'חולון', 'בת ים', 'קרית עקרון', 'קריית עקרון',
        'מזכרת בתיה', 'בני עייש'
    ]
    if any(c in city for c in shfela_cities):
        return 'shfela'
    
    center_cities = [
        'תל אביב', 'רמת גן', 'גבעתיים', 'פתח תקווה', 'בני ברק', 'הרצליה', 'רעננה',
        'כפר סבא', 'הוד השרון', 'רמת השרון', 'ראש העין', 'כפר קאסם', 'טייבה', 'טירה',
        'קלנסווה', 'זמר', "ג'לג'וליה", 'כפר ברא', 'נתניה', 'עמק חפר', 'אבן יהודה',
        'תל מונד', 'קדימה', 'צורן'
    ]
    if any(c in city for c in center_cities):
        return 'center'
    
    # ברירת מחדל של רוב ערי הצפון והקובץ של הסוכן (גליל, קריות, חיפה, ואדי עארה, שרון צפוני)
    return 'north'

def get_cell_val(c, shared_strings):
    t = c.attrib.get('t')
    if t == 's':
        v = c.find('m:v', NS)
        if v is not None and v.text:
            idx = int(v.text)
            if idx < len(shared_strings):
                return shared_strings[idx]
        return ''
    elif t == 'inlineStr':
        is_elem = c.find('m:is', NS)
        if is_elem is not None:
            return ''.join(t_el.text or '' for t_el in is_elem.findall('.//m:t', NS))
        return ''
    else:
        v = c.find('m:v', NS)
        return (v.text or '') if v is not None else ''

def extract_city(address: str, default_sheet_cities=None) -> str:
    if not address:
        return (default_sheet_cities[0] if default_sheet_cities else 'ישראל')
    
    # חילוץ על פי התאמה מהרשימה המסודרת
    for city in ISRAEL_CITIES_SORTED:
        if city in address:
            return city
            
    # אם לא נמצא ישירות, בודקים אם יש רשימת ערי גיליון
    if default_sheet_cities:
        for city in default_sheet_cities:
            if city in address:
                return city
        return default_sheet_cities[0]
        
    # חילוץ מילה ראשונה
    parts = re.split(r'[\s,]+', address.strip())
    return parts[0] if parts else 'ישראל'

def classify_business(name: str, notes: str) -> tuple[str, str]:
    """
    סיווג לקטגוריה ותת-קטגוריה על בסיס שם העסק ועמודת הערות.
    """
    text = f"{name} {notes}".lower()
    
    # 1. קרמיקה וסניטריה
    if any(k in text for k in ['קרמיקה', 'סניטרי', 'אריחים', 'ריצוף', 'שיש', 'גרניט', 'פורצלן', 'ברזים', 'מקלחונים', 'סניטריה']):
        return ('קרמיקה וסניטריה', 'אריחים וכלים סניטריים')
        
    # 2. כלי עבודה
    if any(k in text for k in ['כלי עבודה', 'מקיטה', 'בוש', 'דיסק', 'מברגות', 'מקדחות', 'השכרת כלים', 'כלי גינון', 'דיוולט']):
        return ('כלי עבודה', 'כלי עבודה ידניים וחשמליים')
        
    # 3. צבע וטמבור
    if any(k in text for k in ['צבע', 'צבעים', 'טמבור', 'טמבוריה', 'נירלט', 'שפכטל', 'גוונים', 'מצבעה', 'יעקבי']):
        return ('צבע', 'טמבוריה וחומרי גמר')
        
    # 4. איטום ובידוד
    if any(k in text for k in ['איטום', 'בידוד', 'יריעות', 'ביטומן', 'פוליגג', 'סיקה', 'זפת', 'פזקר']):
        return ('איטום', 'חומרי איטום ובידוד')
        
    # 5. אספקה טכנית
    if any(k in text for k in ['אספקה טכנית', 'אספקה', 'טכני', 'ברגים', 'מיסבים', 'הידראוליקה', 'פנאומטיקה', 'ריתוך', 'בורג', 'אומים']):
        return ('אספקה טכנית', 'אספקה טכנית לתעשייה ולבניין')
        
    # 6. אינסטלציה וצנרת
    if any(k in text for k in ['אינסטלציה', 'צנרת', 'שרברבות', 'ביוב', 'משאבות', 'פלסאון']):
        return ('אינסטלציה', 'צנרת ואביזרי אינסטלציה')
        
    # 7. חשמל ותאורה
    if any(k in text for k in ['חשמל', 'תאורה', 'כבלים', 'מפסקים', 'לוחות חשמל', 'נורות']):
        return ('חשמל', 'ציוד חשמל ותאורה')
        
    # 8. אלומיניום, פרזול ומסגרות
    if any(k in text for k in ['אלומיניום', 'מסגריה', 'ברזל', 'פרזול', 'דלתות', 'מנעולים', 'מנעולנות', 'סורגים']):
        return ('מתכת ופרזול', 'פרזול ומסגרות')
        
    # 9. חומרי בניין (ברירת מחדל מובילה)
    return ('חומרי בניין', 'חומרי בניין ותשתיות')

def clean_sql_str(val: str) -> str:
    if val is None:
        return 'NULL'
    clean = str(val).strip().replace("'", "''")
    return f"'{clean}'"

def parse_excel_and_generate_sql(excel_path: str, sql_output_path: str):
    if not os.path.exists(excel_path):
        print(f"Error: Excel file not found at {excel_path}")
        sys.exit(1)
        
    print(f"Opening Excel file: {excel_path}...")
    with zipfile.ZipFile(excel_path, 'r') as z:
        wb_xml = ET.fromstring(z.read('xl/workbook.xml'))
        sheets_info = [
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

        businesses = []
        seen_keys = set()
        filtered_irrelevant = 0
        filtered_empty = 0
        
        for sheet_name, rId in sheets_info:
            if sheet_name == 'ריכוז שבועי':
                continue
                
            target = rel_map[rId]
            if not target.startswith('xl/'):
                target = 'xl/' + target
                
            tree = ET.fromstring(z.read(target))
            rows = tree.findall('.//m:row', NS)
            
            # בדיקת ערי הגיליון משורה 1
            sheet_cities = []
            if rows:
                r1_text = ""
                for c in rows[0].findall('m:c', NS):
                    r1_text += " " + get_cell_val(c, shared_strings)
                for city in ISRAEL_CITIES_SORTED:
                    if city in r1_text:
                        sheet_cities.append(city)
            
            header_row_idx = None
            col_map = {}
            for r in rows:
                r_idx = int(r.attrib.get('r', 0))
                row_data = {}
                for c in r.findall('m:c', NS):
                    col_letter = re.sub(r'[0-9]', '', c.attrib.get('r', ''))
                    row_data[col_letter] = get_cell_val(c, shared_strings).strip()
                    
                if any('כרטיס' in v for v in row_data.values()):
                    header_row_idx = r_idx
                    for col_letter, val in row_data.items():
                        if 'כרטיס' in val: col_map['name'] = col_letter
                        elif 'כתובת' in val: col_map['address'] = col_letter
                        elif 'איש קשר' in val: col_map['contact'] = col_letter
                        elif 'הערות סוכן' in val: col_map['agent_notes'] = col_letter
                        elif 'הערות' in val: col_map['notes'] = col_letter
                    continue
                
                if header_row_idx and r_idx > header_row_idx:
                    card_name = row_data.get(col_map.get('name', 'A'), '').strip()
                    address = row_data.get(col_map.get('address', 'B'), '').strip()
                    contact_person = row_data.get(col_map.get('contact', 'C'), '').strip()
                    notes = row_data.get(col_map.get('notes', 'D'), '').strip()
                    agent_notes = row_data.get(col_map.get('agent_notes', 'E'), '').strip()
                    
                    if not card_name or card_name == 'כרטיס':
                        filtered_empty += 1
                        continue
                        
                    # סינון לקוחות שסומנו כלא רלוונטיים
                    combined_notes = f"{notes} {agent_notes}".strip()
                    if 'לא רלוונטי' in combined_notes or 'כרגע לא רלוונטי' in combined_notes:
                        filtered_irrelevant += 1
                        continue
                        
                    # מניעת כפילויות
                    dedup_key = f"{card_name.lower()}|{address.lower()}"
                    if dedup_key in seen_keys:
                        continue
                    seen_keys.add(dedup_key)
                    
                    city = extract_city(address, sheet_cities)
                    territory = infer_territory(city)
                    category, subcategory = classify_business(card_name, combined_notes)
                    
                    # הרכבת כתובת נקייה: אם הכתובת לא כוללת את שם העיר, נצרף אותה
                    formatted_address = address
                    if city and city not in address and address != city:
                        formatted_address = f"{address}, {city}".strip(', ')
                    elif not formatted_address:
                        formatted_address = city
                        
                    biz_id = f"b2b_agent_{len(businesses) + 1:04d}"
                    
                    businesses.append({
                        'id': biz_id,
                        'name': card_name,
                        'category': category,
                        'subcategory': subcategory,
                        'territory': territory,
                        'address': formatted_address,
                        'city': city,
                        'contactPerson': contact_person or None,
                        'phone': None,
                        'email': None,
                        'website': None,
                        'employees': None,
                        'yearEstablished': None,
                        'verified': 1,
                        'verificationDate': datetime.now().isoformat(),
                        'dataSources': json.dumps(['רשימת לקוחות שטח B2B']),
                        'lastUpdated': datetime.now().isoformat()
                    })

    print(f"Total processed businesses: {len(businesses)}")
    print(f"Filtered irrelevant: {filtered_irrelevant}")
    print(f"Filtered empty: {filtered_empty}")
    
    # סיכום לפי קטגוריות
    cat_counts = {}
    terr_counts = {}
    for b in businesses:
        cat_counts[b['category']] = cat_counts.get(b['category'], 0) + 1
        terr_counts[b['territory']] = terr_counts.get(b['territory'], 0) + 1
    print("Breakdown by category:", cat_counts)
    print("Breakdown by territory:", terr_counts)
    
    # הפקת seed_businesses.sql
    print(f"Writing SQL file to {sql_output_path}...")
    with open(sql_output_path, 'w', encoding='utf-8') as f:
        f.write("-- seed_businesses.sql: ייבוא מאגר עסקים B2B מקובץ סוכן שטח\n")
        f.write("-- נוצר אוטומטית על ידי import_agent_excel.py\n\n")
        
        for b in businesses:
            id_val = clean_sql_str(b['id'])
            name_val = clean_sql_str(b['name'])
            cat_val = clean_sql_str(b['category'])
            subcat_val = clean_sql_str(b['subcategory'])
            terr_val = clean_sql_str(b['territory'])
            addr_val = clean_sql_str(b['address'])
            contact_val = clean_sql_str(b['contactPerson'])
            verified_val = b['verified']
            ver_date_val = clean_sql_str(b['verificationDate'])
            data_src_val = clean_sql_str(b['dataSources'])
            updated_val = clean_sql_str(b['lastUpdated'])
            
            stmt = (
                f"INSERT OR REPLACE INTO businesses ("
                f"id, name, category, subcategory, territory, address, phone, email, website, "
                f"contactPerson, employees, yearEstablished, verified, verificationDate, dataSources, lastUpdated"
                f") VALUES ("
                f"{id_val}, {name_val}, {cat_val}, {subcat_val}, {terr_val}, {addr_val}, NULL, NULL, NULL, "
                f"{contact_val}, NULL, NULL, {verified_val}, {ver_date_val}, {data_src_val}, {updated_val}"
                f");\n"
            )
            f.write(stmt)
            
    print(f"Successfully generated {sql_output_path} with {len(businesses)} records.")

    # הפקת קובץ JSON סטטי עבור Astro
    json_path = os.path.join(os.path.dirname(__file__), 'src', 'data', 'seed_businesses.json')
    os.makedirs(os.path.dirname(json_path), exist_ok=True)
    with open(json_path, 'w', encoding='utf-8') as jf:
        json_data = []
        for b in businesses:
            json_data.append({
                'id': b['id'],
                'name': b['name'],
                'category': b['category'],
                'subcategory': b['subcategory'],
                'territory': b['territory'],
                'address': b['address'],
                'city': b.get('city') or '',
                'contactPerson': b['contactPerson'],
                'phone': b['phone'],
                'email': b['email'],
                'website': b['website'],
                'verified': True,
                'verificationDate': b['verificationDate'],
                'dataSources': ['רשימת לקוחות שטח B2B'],
                'lastUpdated': b['lastUpdated']
            })
        json.dump(json_data, jf, ensure_ascii=False, indent=2)
    print(f"Successfully exported {len(json_data)} businesses to {json_path}")
    return len(businesses)

if __name__ == '__main__':
    default_excel = r'C:\Users\USER\al-haasfalt\לקוחות שבועיים (אזורי) סוכן.xlsx'
    default_sql = r'C:\Users\USER\al-haasfalt\seed_businesses.sql'
    
    excel_path = sys.argv[1] if len(sys.argv) > 1 else default_excel
    sql_path = sys.argv[2] if len(sys.argv) > 2 else default_sql
    
    parse_excel_and_generate_sql(excel_path, sql_path)
