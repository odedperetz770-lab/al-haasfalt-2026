export type SeoRouteClass="home"|"service-index"|"service"|"blog-index"|"article"|"tool"|"legal"|"utility"|"future-product";
export interface UrlInspectionTarget {url:string;routeClass:SeoRouteClass;priority:1|2|3;reason:string;}
export const SITE_ORIGIN="https://al-haasfalt.com";
export const URL_INSPECTION_PRIORITY:readonly UrlInspectionTarget[]=[
 {url:`${SITE_ORIGIN}/`,routeClass:"home",priority:1,reason:"Primary brand/topic entry."},{url:`${SITE_ORIGIN}/services/`,routeClass:"service-index",priority:1,reason:"Commercial discovery hub."},{url:`${SITE_ORIGIN}/blog/`,routeClass:"blog-index",priority:1,reason:"Knowledge archive and pagination root."},
 ...["candidate-assessment","consulting","circle","cv-polish","interview-prep","onboarding","lectures"].map(slug=>({url:`${SITE_ORIGIN}/services/${slug}/`,routeClass:"service" as const,priority:1 as const,reason:"Major service conversion page."})),
 {url:`${SITE_ORIGIN}/tools/interview-questions/`,routeClass:"tool",priority:2,reason:"Useful but currently orphaned tool."},{url:`${SITE_ORIGIN}/tools/onboarding-checklist/`,routeClass:"tool",priority:2,reason:"Useful but currently orphaned tool."},
 {url:`${SITE_ORIGIN}/blog/2024-11-13-blog-post_1/`,routeClass:"article",priority:2,reason:"Representative older recruitment article."},{url:`${SITE_ORIGIN}/blog/2026-08-05-blog-post_05/`,routeClass:"article",priority:2,reason:"Representative recent interview article."}
];
export interface TopicClusterRule {id:string;pillar:string;terms:RegExp;serviceTargets:string[];toolTargets:string[];}
export const TOPIC_CLUSTER_RULES:readonly TopicClusterRule[]=[
 {id:"recruitment",pillar:"גיוס ואבחון אנשי מכירות שטח",terms:/גיוס|מועמד|בחירת.*איש.*מכירות/u,serviceTargets:["/services/candidate-screening/"],toolTargets:["/tools/interview-questions/"]},
 {id:"cv",pillar:"קורות חיים למכירות שטח",terms:/קורות חיים|שדרוג/u,serviceTargets:["/services/cv-polish/"],toolTargets:[]},
 {id:"interview",pillar:"הכנה לראיון במכירות",terms:/ראיון|להתראיין/u,serviceTargets:["/services/interview-prep/","/services/candidate-screening/"],toolTargets:["/tools/interview-questions/"]},
 {id:"management",pillar:"ניהול מכירות שטח",terms:/ניהול מכירות|מנהל מכירות|יעדים/u,serviceTargets:[],toolTargets:[]},
 {id:"onboarding",pillar:"חפיפה וקליטת אנשי שטח",terms:/חפיפה|קליטת|כניסה לתפקיד/u,serviceTargets:[],toolTargets:["/tools/onboarding-checklist/"]},
 {id:"field-practice",pillar:"עבודת מכירות שטח",terms:/מכירות שטח|סוכן שטח|התנגדויות|גבייה|עמלות/u,serviceTargets:[],toolTargets:[]}
];
export function classifyArticle(input:{slug:string;title:string;description:string;body:string}){const text=`${input.title} ${input.description} ${input.body}`;const matches=TOPIC_CLUSTER_RULES.filter(r=>r.terms.test(text)).map(r=>({clusterId:r.id,score:r.terms.test(input.title)?1:.7,serviceTargets:r.serviceTargets,toolTargets:r.toolTargets}));return{slug:input.slug,matches,reviewNeeded:matches.length===0||matches.filter(m=>m.score===1).length>2};}
export interface IndexNowNotification {event:"created"|"updated"|"deleted";urls:string[];occurredAt:string;}
export interface IndexNowAdapter {readonly provider:"indexnow";validate(notification:IndexNowNotification):{valid:boolean;errors:string[]};prepare(notification:IndexNowNotification):{host:string;keyLocation:string;urlList:string[]};submit(notification:IndexNowNotification,idempotencyKey:string):Promise<{accepted:boolean;status:number}>;}
export function validateIndexNow(notification:IndexNowNotification){const errors:string[]=[];if(notification.urls.length<1||notification.urls.length>10000)errors.push("URL list must contain 1-10000 URLs.");for(const url of notification.urls){try{if(new URL(url).origin!==SITE_ORIGIN)errors.push(`URL is outside Asphalt origin: ${url}`);}catch{errors.push(`Invalid URL: ${url}`)}}return{valid:errors.length===0,errors};}
export const FUTURE_DATABASE_SEO={categoryHub:"/data/{category}/",regionHub:"/data/region/{region}/",pack:"/data/{category}/{region}/",indexPackOnlyWhen:["pack is sellable","unique verified coverage and value are visible","substantive non-template content exists"],canonical:"self-referential on eligible hubs/packs; unavailable combinations must not be indexed",breadcrumbs:["Data","Category","Region pack"],structuredData:["BreadcrumbList","Product only when a real purchasable offer exists"]} as const;
