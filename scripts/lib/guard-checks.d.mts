export declare const SOURCE_EXTENSIONS: string[];
export declare const PAYMENT_BOX_MARKER: string;
export declare const MIN_HTML_BYTES: number;
export declare function walkFiles(dir: string, exts: string[], acc?: string[]): string[];
export declare function findEmptySourceFiles(root: string): string[];
export declare function paymentGateHasSlot(content: string): boolean;
export declare function importsServicePaymentBox(content: string): boolean;
export declare function distPathForPage(pagesRel: string): string | null;
export declare function isPaymentPageScope(pagesRel: string): boolean;
export declare function isRedirectHtml(html: string): boolean;
export declare function verifyDist(root: string): {
  errors: string[];
  summary: { paymentPages: string[]; dynamicSkipped: string[]; htmlFiles: number; tinyRedirects: number; verbatimStatic: number };
};
