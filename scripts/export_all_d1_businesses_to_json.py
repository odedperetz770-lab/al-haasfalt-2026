import subprocess
import json
import os
import sys

base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
json_out = os.path.join(base_dir, 'src', 'data', 'seed_businesses.json')
counts_out = os.path.join(base_dir, 'src', 'data', 'database_counts.json')
territory_counts_out = os.path.join(base_dir, 'src', 'data', 'territory_counts.json')

print("Fetching businesses from Cloudflare D1...")

# 1. Fetch from local_businesses
cmd_local = [
    'npx.cmd' if sys.platform == 'win32' else 'npx',
    'wrangler', 'd1', 'execute', 'al-haasfalt-services',
    '--command=SELECT id, business_name as name, category, region as territory, city, address, phone, mobile, email, website, contact_name as contactPerson, is_verified as verified, is_active, created_at FROM local_businesses WHERE is_active = 1 ORDER BY id;',
    '--remote', '--json'
]

res_local = subprocess.run(cmd_local, cwd=base_dir, capture_output=True, text=True, encoding='utf-8')
if res_local.returncode != 0:
    print(f"Error querying local_businesses: {res_local.stderr}")
    sys.exit(1)

data_local = json.loads(res_local.stdout)
rows_local = data_local[0]['results']
print(f"Fetched {len(rows_local)} records from local_businesses.")

# 2. Fetch extra details from businesses table
cmd_biz = [
    'npx.cmd' if sys.platform == 'win32' else 'npx',
    'wrangler', 'd1', 'execute', 'al-haasfalt-services',
    '--command=SELECT name, subcategory, employees, yearEstablished, notes, dataSources FROM businesses;',
    '--remote', '--json'
]

res_biz = subprocess.run(cmd_biz, cwd=base_dir, capture_output=True, text=True, encoding='utf-8')
biz_extras = {}
if res_biz.returncode == 0:
    try:
        data_biz = json.loads(res_biz.stdout)
        for r in data_biz[0]['results']:
            biz_extras[r['name']] = r
        print(f"Fetched extra metadata for {len(biz_extras)} businesses.")
    except Exception as e:
        print(f"Warning: could not parse businesses extras: {e}")

# 3. Merge and normalize
final_list = []
category_counts = {}
territory_counts = {}

for row in rows_local:
    name = row.get('name') or ''
    extra = biz_extras.get(name, {})
    
    # Category normalization / mapping
    cat = row.get('category') or 'work_tools'
    subcat = extra.get('subcategory') or cat
    terr = row.get('territory') or 'center'
    if terr not in ['north', 'center', 'shfela', 'jerusalem', 'south']:
        terr = 'center'
        
    emp = extra.get('employees')
    year = extra.get('yearEstablished')
    notes = extra.get('notes')
    
    biz_item = {
        "id": row.get('id'),
        "name": name,
        "category": cat,
        "subcategory": subcat,
        "territory": terr,
        "city": row.get('city') or '',
        "address": row.get('address') or '',
        "phone": row.get('phone') or row.get('mobile') or '',
        "email": row.get('email') or '',
        "website": row.get('website') or '',
        "contactPerson": row.get('contactPerson') or '',
        "contact_person": row.get('contactPerson') or '',
        "employees": emp if emp else None,
        "yearEstablished": year if year else None,
        "notes": notes if notes else None,
        "verified": bool(row.get('verified', 1)),
        "is_active": bool(row.get('is_active', 1)),
        "dataSources": ["מאגר B2B מאוחד", "סוכני שטח", "אינדקס תעשייתי"],
        "created_at": row.get('created_at')
    }
    final_list.append(biz_item)
    
    # Counts
    category_counts[cat] = category_counts.get(cat, 0) + 1
    t_key = f"{cat}|{terr}"
    territory_counts[t_key] = territory_counts.get(t_key, 0) + 1

# 4. Save JSONs
with open(json_out, 'w', encoding='utf-8') as f:
    json.dump(final_list, f, ensure_ascii=False, indent=2)
print(f"Successfully saved {len(final_list)} items to {json_out}!")

from datetime import datetime, timezone
now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")

db_counts_data = {
    "total": len(final_list),
    "categories": category_counts,
    "last_updated": now_iso
}
with open(counts_out, 'w', encoding='utf-8') as f:
    json.dump(db_counts_data, f, ensure_ascii=False, indent=2)

terr_counts_data = {
    "generated_at": now_iso,
    "counts": territory_counts
}
with open(territory_counts_out, 'w', encoding='utf-8') as f:
    json.dump(terr_counts_data, f, ensure_ascii=False, indent=2)

print("Updated database_counts.json and territory_counts.json!")
print("Category breakdown:")
for c, cnt in sorted(category_counts.items(), key=lambda x: -x[1]):
    print(f"  • {c}: {cnt}")
