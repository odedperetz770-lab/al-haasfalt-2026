export interface ClearDataButtonProps {
  className?: string;
}

export function ClearDataButton({
  className = "text-xs text-red-600 hover:underline flex items-center gap-1",
}: ClearDataButtonProps) {
  return (
    <button
      type="button"
      onClick={() => {
        try { localStorage.clear(); } catch (e) { }
        try {
          localStorage.clear();
          sessionStorage.clear();
          document.querySelectorAll("form").forEach((f) => f.reset());
        } catch (e) { }
        window.location.reload();
      }}
      className={className}
    >
      <span aria-hidden="true">🗑️</span>
      <span>נקה טופס ומחק נתונים שמורים מהדפדפן</span>
    </button>
  );
}

export default ClearDataButton;
