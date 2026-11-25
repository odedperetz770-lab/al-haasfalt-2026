export const LEGAL_RESOURCES = {
  '22': {
    title: 'תקנה 22 לתקנות התעבורה - אי ציות לתמרור',
    nevoUrl: 'https://www.nevo.co.il/law_html/law01/008_001.htm#Seif22',
    govUrl: 'https://www.gov.il/he/departments/guides/traffic-fines'
  },
  '54': {
    title: 'תקנה 54 לתקנות התעבורה - מהירות מופרזת',
    nevoUrl: 'https://www.nevo.co.il/law_html/law01/008_001.htm#Seif54',
    govUrl: 'https://www.gov.il/he/departments/guides/traffic-fines'
  },
  '28': {
    title: 'תקנה 28(ב) לתקנות התעבורה - אחיזה או שימוש בטלפון נייד',
    nevoUrl: 'https://www.nevo.co.il/law_html/law01/008_001.htm#Seif28',
    govUrl: 'https://www.gov.il/he/departments/guides/traffic-fines'
  },
  '62': {
    title: 'סעיף 62(3) לפקודת התעבורה - נהיגה בשכרות / תחת השפעת סמים',
    nevoUrl: 'https://www.nevo.co.il/law_html/law01/255_001.htm#Seif62',
    govUrl: 'https://www.gov.il/he/departments/guides/traffic-fines'
  },
  'default': {
    title: 'מדריך עבירות תנועה ופסיקה רלוונטית',
    nevoUrl: 'https://www.nevo.co.il/law_html/law01/008_001.htm',
    govUrl: 'https://www.gov.il/he/departments/guides/traffic-fines'
  }
};

export function getLegalLinks(offenseCode) {
  const code = String(offenseCode || '').trim();
  const resource = LEGAL_RESOURCES[code] || LEGAL_RESOURCES['default'];
  return {
    title: resource.title,
    regulationLink: resource.nevoUrl,
    generalGuideLink: resource.govUrl
  };
}
