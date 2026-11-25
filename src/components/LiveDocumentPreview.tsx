type FC<P = {}> = (props: P) => any;

export interface PreviewProps {
  documentData: Record<string, any>;
  templateType: string;
}

export const DocumentTemplateRenderer: FC<{ data: Record<string, any>; type: string }> = ({ data, type }) => {
  if (Array.isArray(data?.sections) && data.sections.length > 0) {
    return (
      <div className="space-y-6">
        {data.title && (
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 border-b pb-3 mb-4 text-center">
            {data.title}
          </h2>
        )}
        {data.subject && (
          <p className="font-bold text-slate-900 bg-slate-50 p-3 rounded-lg border border-slate-200">
            הנדון: {data.subject}
          </p>
        )}
        {data.sections.map((section: any, idx: number) => (
          <div key={idx} className="space-y-2">
            {section.heading && (
              <h3 className="font-bold text-slate-900 text-base sm:text-lg border-r-4 border-amber-600 pr-2">
                {section.heading}
              </h3>
            )}
            {Array.isArray(section.content) &&
              section.content.map((paragraph: string, pIdx: number) => (
                <p key={pIdx} className="text-slate-800 leading-relaxed text-sm sm:text-base whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4 text-slate-800">
      <div className="border-b pb-3 mb-4">
        <h2 className="text-xl font-bold text-slate-900">
          {data?.title || `מסמך מסוג: ${type}`}
        </h2>
        {data?.date && <p className="text-xs text-slate-500 mt-1">תאריך: {data.date}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-slate-50 p-4 rounded-xl border border-slate-100 mb-4">
        {data?.employerName && <div><span className="font-bold">מעסיק:</span> {data.employerName}</div>}
        {data?.employeeName && <div><span className="font-bold">עובד/ת:</span> {data.employeeName}</div>}
        {data?.roleTitle && <div><span className="font-bold">תפקיד:</span> {data.roleTitle}</div>}
        {data?.effectiveLastDay && <div><span className="font-bold">יום עבודה אחרון:</span> {data.effectiveLastDay}</div>}
      </div>

      {data?.bodyText ? (
        <div className="whitespace-pre-line leading-relaxed text-sm sm:text-base">
          {data.bodyText}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-slate-700 leading-relaxed">
            {data?.description || 'פרטי המסמך מוזנים כעת על ידי המשתמש ומתעדכנים בתצוגה המקדימה.'}
          </p>
        </div>
      )}
    </div>
  );
};

export const LiveDocumentPreview: FC<PreviewProps> = ({ documentData, templateType }) => {
  return (
    <div className="relative border rounded-lg p-8 bg-white shadow-inner select-none overflow-hidden" dir="rtl">
      {/* Security Watermark Overlay */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-15 rotate-[-30deg]">
        <span className="text-5xl font-extrabold text-red-700 tracking-wider border-8 border-red-700 p-6 rounded-xl text-center">
          תצוגה מקדימה - על האספלט
        </span>
      </div>

      {/* Render Document Text */}
      <div className="prose max-w-none text-gray-800 dir-rtl text-right relative z-10">
        <DocumentTemplateRenderer data={documentData} type={templateType} />
      </div>

      {/* Hardcoded Legal Disclaimer Footer */}
      <footer className="mt-10 pt-4 border-t border-gray-300 text-xs text-gray-500 text-center relative z-10 space-y-1">
        <p>מסמך זה הופק באמצעות כלי עזר טכנולוגי למילוי עצמי (Self-Help) על בסיס הנתונים שהזין המשתמש בלבד, ואינו מהווה ייעוץ משפטי.</p>
        <p>מסמך זה הופק כטיוטה לעיון ולשימוש עצמי בלבד באמצעות מערכת אוטומטית (Self-Help) ואינו מהווה חוות דעת משפטית.</p>
      </footer>
    </div>
  );
};

export default LiveDocumentPreview;
