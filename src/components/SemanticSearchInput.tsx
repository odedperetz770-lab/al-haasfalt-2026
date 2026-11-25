import { resolveSearchIntent, type IntentMatch } from "../lib/eligibility-engine.ts";

type FC<P = {}> = (props: P) => any;
declare function useState<T>(initialState: T): [T, (newState: T) => void];

export interface SemanticSearchInputProps {
  className?: string;
  placeholder?: string;
  id?: string;
}

export const SemanticSearchInput: FC<SemanticSearchInputProps> = ({
  className = "",
  placeholder = "ספר לנו מה קרה במילים שלך...",
  id = "semantic-search-root",
}) => {
  const [query, setQuery] = useState<string>("");
  const match: IntentMatch | null = query.trim().length > 1 ? resolveSearchIntent(query) : null;

  return (
    <div
      id={id}
      className={`semantic-search-container w-full max-w-3xl mx-auto my-6 text-right ${className}`}
      dir="rtl"
    >
      <div className="relative">
        <div className="relative flex items-center">
          <input
            type="text"
            className="w-full py-4 pr-12 pl-24 rounded-2xl border-2 border-slate-300 focus:border-amber-500 focus:ring-4 focus:ring-amber-100 bg-white text-slate-900 placeholder:text-slate-400 font-medium text-sm sm:text-base shadow-sm transition-all"
            placeholder={placeholder}
            value={query}
          />
          <div className="absolute right-4 text-slate-400 pointer-events-none text-xl">
            🔍
          </div>
          <button
            type="button"
            className="absolute left-2.5 py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs sm:text-sm shadow-xs transition-all"
          >
            איתור כלי
          </button>
        </div>

        {/* Quick Suggestion Pills */}
        <div className="flex items-center gap-2 mt-2.5 flex-wrap text-xs text-slate-500">
          <span className="font-bold">חיפושים נפוצים:</span>
          {["פנסיה שלא שולמה", "איחור טכנאי", "ביטול טיסה", "הודעת ספאם", "ערבות שכירות"].map((tag, idx) => (
            <button
              key={idx}
              type="button"
              className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-amber-50 hover:text-amber-900 border border-slate-200 transition-colors cursor-pointer text-[11px]"
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Real-time Match Card */}
        {match && (
          <div className="mt-3 p-4 rounded-2xl bg-white border-2 border-amber-400 shadow-md flex items-center justify-between flex-wrap gap-3">
            <div>
              <span className="text-[10px] font-black uppercase text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                קטגוריה: {match.category}
              </span>
              <h4 className="font-black text-slate-900 text-sm sm:text-base mt-1">
                {match.label}
              </h4>
            </div>
            <a
              href={match.route}
              className="py-2 px-4 rounded-xl bg-slate-900 hover:bg-amber-800 text-white font-bold text-xs shadow-xs transition-all no-underline"
            >
              למעבר לכלי המדויק ←
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

export default SemanticSearchInput;
