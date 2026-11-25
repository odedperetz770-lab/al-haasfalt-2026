export const ALLOWED_MIME_TYPES = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/heic': 'heic'
};

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export function validateFile(file) {
  if (!file) return { valid: false, error: 'לא נבחר קובץ' };
  if (file.size > MAX_FILE_SIZE) return { valid: false, error: 'הקובץ גדול מ-10MB' };
  if (!ALLOWED_MIME_TYPES[file.type]) {
    return { valid: false, error: 'סוג קובץ לא נתמך. מותר רק PDF, JPG, PNG, HEIC' };
  }
  const ext = file.name.split('.').pop().toLowerCase();
  if (!['pdf', 'jpg', 'jpeg', 'png', 'heic'].includes(ext)) {
    return { valid: false, error: 'סיומת הקובץ אינה תואמת לתוכן' };
  }
  return { valid: true, error: null };
}
