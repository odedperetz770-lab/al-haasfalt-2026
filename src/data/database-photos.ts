/** One photo per business-database category (Oded, 27.12.2026). Files: public/images/database/<category id>.webp, 490x364. */
export const DATABASE_PHOTO_ALT: Record<string, string> = {
  ceramics_sanitary: "דגימות אריחים על שולחן באולם תצוגה",
  work_tools: "מדפי כלי עבודה בחנות לאספקה טכנית",
  claddings: "לוחות שיש ואבן טבעית במפעל אבן",
  cnc_machining: "מכונת CNC מכרסמת לוח פלדה",
  fuels_oils: "שמן תעשייתי נמזג לחבית",
  spare_parts_automotive: "דיסק בלם, מסננים ובולמים ליד רכב מסחרי",
  spare_parts_tractors: "גלגל טרקטור, גלגלי שיניים ומחפר",
  spare_parts_motorcycles: "אופנוע במוסך, ולפניו שרשרת ודיסק בלם",
  spare_parts_cranes: "אונקל של מנוף מול עגורן צריח",
  storage_products: "מחסן עם מדפי משטחים גבוהים",
  medical_equipment: "מוניטור ומשאבת עירוי בחדר ציוד רפואי",
  dental_implants: "שתלים דנטליים ומודל לסת על מגש",
  industrial_cleaning: "מיכלי חומר ניקוי תעשייתי וכפפות",
  industrial_machines: "קו ייצור במפעל",
  iron_metals: "קורות פלדה, צינורות וברזל בניין",
  dentists: "חדר טיפולים במרפאת שיניים",
};
export const databasePhoto = (id: string) => ({ src: `/images/database/${id}.webp`, alt: DATABASE_PHOTO_ALT[id] ?? "" });
