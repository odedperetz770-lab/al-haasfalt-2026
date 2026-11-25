from collections import Counter, defaultdict
from sniper_data_loader import load_chance_history

records, _ = load_chance_history()
days = defaultdict(list)
for r in records:
    days[r['date']].append(r)

counts = Counter(len(v) for v in days.values())
print("Distribution of draws per day:")
for k, v in sorted(counts.items()):
    print(f"  {k} draws/day: {v} days")

sample_dates = list(days.keys())[:5]
for d in sample_dates:
    print(f"Date {d}: {len(days[d])} draws, draw_ids: {[x['draw_id'] for x in days[d]]}")

sample_dates_latest = list(days.keys())[-5:]
for d in sample_dates_latest:
    print(f"Latest Date {d}: {len(days[d])} draws, draw_ids: {[x['draw_id'] for x in days[d]]}")

