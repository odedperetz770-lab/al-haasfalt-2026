export type IndexNowHealth={keyConfigured:boolean;providerEnabled:boolean;lastSubmission?:string;submissionFailure?:string;retryPending:boolean};
export const indexNowHealth=(input:IndexNowHealth):IndexNowHealth=>({...input});
