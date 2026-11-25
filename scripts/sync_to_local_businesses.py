import json
import uuid
import os

base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
json_path = os.path.join(base_dir, 'src', 'data', 'seed_businesses.json')
sql_path = os.path.join(base_dir, 'sync_to_local_businesses.sql')

with open(json_path, 'r', encoding='utf-8') as f:
    businesses = json.load(f)

print(f"Total businesses in seed JSON: {len(businesses)}")

cat_map = {
    'cnc_industry': 'cnc_machining',
    'sheet_metal': 'claddings',
    'building_materials': 'work_tools',
    'technical_supplies': 'work_tools',
    'tools': 'work_tools',
    'ceramics': 'ceramics_sanitary'
}

statements = []
for b in businesses:
    uid = str(uuid.uuid4())
    name = (b.get('name') or '').replace("'", "''")
    city = (b.get('city') or '').replace("'", "''")
    region = b.get('territory') or 'center'
    orig_cat = b.get('category') or 'work_tools'
    cat = cat_map.get(orig_cat, orig_cat)
    phone = (b.get('phone') or '').replace("'", "''")
    address = (b.get('address') or '').replace("'", "''")
    email = (b.get('email') or '').replace("'", "''")
    contact = (b.get('contactPerson') or b.get('contact_person') or '').replace("'", "''")
    website = (b.get('website') or '').replace("'", "''")
    source = 'B2B_Merged_Database'

    sql = f"""INSERT INTO local_businesses (id, business_name, city, region, category, phone, mobile, address, email, contact_name, source_type, quality_score, is_verified, website, is_active, created_at)
SELECT '{uid}', '{name}', '{city}', '{region}', '{cat}', '{phone}', '', '{address}', '{email}', '{contact}', '{source}', 1.0, 1, '{website}', 1, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM local_businesses WHERE business_name = '{name}');"""
    statements.append(sql)

# Also enrich existing records with phone, website, contact_name, address where missing
update_statements = [
    """UPDATE local_businesses SET phone = (SELECT b.phone FROM businesses b WHERE b.name = local_businesses.business_name AND b.phone IS NOT NULL AND b.phone != '' LIMIT 1) WHERE (phone IS NULL OR phone = '') AND EXISTS (SELECT 1 FROM businesses b WHERE b.name = local_businesses.business_name AND b.phone IS NOT NULL AND b.phone != '');""",
    """UPDATE local_businesses SET website = (SELECT b.website FROM businesses b WHERE b.name = local_businesses.business_name AND b.website IS NOT NULL AND b.website != '' LIMIT 1) WHERE (website IS NULL OR website = '') AND EXISTS (SELECT 1 FROM businesses b WHERE b.name = local_businesses.business_name AND b.website IS NOT NULL AND b.website != '');""",
    """UPDATE local_businesses SET contact_name = (SELECT COALESCE(b.contactPerson, b.contact_person) FROM businesses b WHERE b.name = local_businesses.business_name AND COALESCE(b.contactPerson, b.contact_person) IS NOT NULL LIMIT 1) WHERE (contact_name IS NULL OR contact_name = '') AND EXISTS (SELECT 1 FROM businesses b WHERE b.name = local_businesses.business_name AND COALESCE(b.contactPerson, b.contact_person) IS NOT NULL);"""
]

all_sql = statements + update_statements

with open(sql_path, 'w', encoding='utf-8') as out:
    out.write('\n'.join(all_sql))

print(f"Generated {len(all_sql)} statements into {sql_path}")
