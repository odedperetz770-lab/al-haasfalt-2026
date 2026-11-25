import { createServiceRequest, upsertCustomer } from "./cv-polish-db";
import { logEvent } from "./event-log";

export const CUSTOMER_ACCOUNT_SERVICE_TYPE = "customer_account";

export async function recordCustomerAccountSignup(
  db: D1Database,
  args: { email: string; userId: string; role: string; method: "password" | "google" },
): Promise<string> {
  const email = args.email.toLowerCase();
  const customerId = await upsertCustomer(db, { email, phone: "" });
  const serviceRequestId = await createServiceRequest(db, {
    serviceType: CUSTOMER_ACCOUNT_SERVICE_TYPE,
    contactName: email,
    contactEmail: email,
    contactPhone: "",
    payload: {
      user_id: args.userId,
      role: args.role,
      method: args.method,
      accepted_terms: "true",
      accepted_terms_at: new Date().toISOString(),
    },
  });
  await logEvent(db, {
    requestId: serviceRequestId,
    customerId,
    serviceType: CUSTOMER_ACCOUNT_SERVICE_TYPE,
    eventType: "REQUEST_CREATED",
    actorType: "client",
    actorId: args.userId,
    metadata: { method: args.method },
  });
  return serviceRequestId;
}
