/**
 * clientCompressor.js
 * כיווץ תמונות מהיר בצד לקוח (Canvas API) ללא ספריות חיצוניות
 */

export async function compressImageFile(file, options = {}) {
  const {
    maxWidth = 1600,
    maxHeight = 1600,
    quality = 0.8,
    skipIfSmallerThanKb = 400
  } = options;

  // 1. אם הקובץ אינו תמונה (למשל PDF), החזר אותו ללא שינוי
  if (!file || !file.type || !file.type.startsWith('image/')) {
    return {
      file,
      originalSize: file ? file.size : 0,
      compressedSize: file ? file.size : 0,
      wasCompressed: false
    };
  }

  // 2. אם התמונה כבר קטנה מ-400KB, אין טעם לכווץ שוב
  if (file.size <= skipIfSmallerThanKb * 1024) {
    return {
      file,
      originalSize: file.size,
      compressedSize: file.size,
      wasCompressed: false
    };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;

      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // חישוב יחסי ממדים לשמירה על פרופורציות
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        // ציור על Canvas
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            file,
            originalSize: file.size,
            compressedSize: file.size,
            wasCompressed: false
          });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        // המרה ל-Blob בפורמט JPEG מכווץ
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve({
                file,
                originalSize: file.size,
                compressedSize: file.size,
                wasCompressed: false
              });
              return;
            }

            // יצירת אובייקט File חדש עם השם המקורי
            const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, '.jpg'), {
              type: 'image/jpeg',
              lastModified: Date.now()
            });

            resolve({
              file: compressedFile,
              originalSize: file.size,
              compressedSize: compressedFile.size,
              wasCompressed: true
            });
          },
          'image/jpeg',
          quality
        );
      };

      img.onerror = () => {
        resolve({
          file,
          originalSize: file.size,
          compressedSize: file.size,
          wasCompressed: false
        });
      };
    };

    reader.onerror = () => {
      resolve({
        file,
        originalSize: file.size,
        compressedSize: file.size,
        wasCompressed: false
      });
    };
  });
}
