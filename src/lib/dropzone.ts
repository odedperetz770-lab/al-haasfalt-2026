// Shared file-dropzone behavior - CvPolishForm, GoReady, and ResumeUploadForm
// with enhanced micro-interaction feedback ("Field Success" thumbs-up & checkmark animation).

export interface DropzoneElements {
  fileInput: HTMLInputElement;
  dropzone: HTMLElement;
  fileNameEl: HTMLElement;
  fileErrorEl: HTMLElement;
  successFeedbackEl?: HTMLElement;
}

export interface DropzoneOptions {
  maxBytes: number;
  acceptedTypes: string[];
  /** Called after a file passes validation and is reflected into the input. */
  onFileSelected?: (file: File) => void;
  /** Called after every selection attempt (valid or not) - forms use this to re-run their disabled-state check. */
  onChange?: () => void;
}

export interface DropzoneHandle {
  showFileError: (message: string) => void;
  clearFileError: () => void;
  validateFile: (file: File) => string | null;
}

export function setupDropzone(els: DropzoneElements, opts: DropzoneOptions): DropzoneHandle {
  const validateFile = (file: File): string | null => {
    if (!opts.acceptedTypes.includes(file.type)) {
      return "פורמט לא נתמך. אפשר להעלות קובץ PDF, Word, תמונה או שמע בלבד.";
    }
    if (file.size > opts.maxBytes) {
      return `הקובץ גדול מדי. הגודל המקסימלי הוא ${Math.round(opts.maxBytes / (1024 * 1024))}MB.`;
    }
    return null;
  };

  const showFileError = (message: string) => {
    els.fileErrorEl.textContent = message;
    els.fileErrorEl.classList.remove("hidden");
    if (els.successFeedbackEl) {
      els.successFeedbackEl.classList.add("hidden");
    }
  };

  const clearFileError = () => els.fileErrorEl.classList.add("hidden");

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    const error = validateFile(file);
    if (error) {
      showFileError(error);
      els.fileNameEl.classList.add("hidden");
      els.fileInput.value = "";
      opts.onChange?.();
      return;
    }
    clearFileError();

    // Animate file card entry
    els.fileNameEl.textContent = file.name;
    els.fileNameEl.classList.remove("hidden");
    els.fileNameEl.classList.add("animate-checkmark-bounce");

    // Display "Field Success" thumbs-up + scanned message
    if (els.successFeedbackEl) {
      els.successFeedbackEl.innerHTML = `
        <div class="flex items-center gap-2 mt-3 p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold shadow-sm animate-checkmark-bounce">
          <span class="text-base">👍</span>
          <span>הקובץ נקלט בהצלחה – המנועים סורקים כעת את הנתונים 🚀</span>
        </div>
      `;
      els.successFeedbackEl.classList.remove("hidden");
    }

    opts.onChange?.();
    opts.onFileSelected?.(file);
  };

  els.fileInput.addEventListener("change", () => handleFileSelected(els.fileInput.files?.[0]));

  els.dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    els.dropzone.classList.add("border-[#F97316]", "bg-[#F97316]/10");
  });
  els.dropzone.addEventListener("dragleave", () => {
    els.dropzone.classList.remove("border-[#F97316]", "bg-[#F97316]/10");
  });
  els.dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    els.dropzone.classList.remove("border-[#F97316]", "bg-[#F97316]/10");
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      const dt = new DataTransfer();
      dt.items.add(file);
      els.fileInput.files = dt.files;
      handleFileSelected(file);
    }
  });

  return { showFileError, clearFileError, validateFile };
}
