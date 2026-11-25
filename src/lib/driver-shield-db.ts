// D1 database helpers for Driver Shield (מגן נהג) traffic ticket workflow.
// ISO string timestamps, crypto.randomUUID() primary keys.

export interface DriverShieldTicketRow {
  id: string;
  service_request_id: string | null;
  ticket_number: string | null;
  ticket_type: "police" | "municipal";
  issuing_authority: string;
  incident_date: string | null;
  incident_time: string | null;
  incident_location: string | null;
  offense_type: string | null;
  penalty_amount: number;
  points_assigned: number;
  measuring_device: string | null;
  measured_speed: number | null;
  allowed_speed: number | null;
  officer_name: string | null;
  officer_id: string | null;
  ticket_description: string | null;
  procedural_flaws_json: string | null;
  raw_json: string;
  created_at: string;
  updated_at: string;
}

function nowIso(): string {
  return new Date().toISOString();
}

export async function insertDriverShieldTicket(
  db: D1Database,
  args: {
    serviceRequestId?: string;
    ticketNumber: string;
    ticketType: "police" | "municipal";
    issuingAuthority: string;
    incidentDate?: string;
    incidentTime?: string;
    incidentLocation?: string;
    offenseType?: string;
    penaltyAmount?: number;
    pointsAssigned?: number;
    measuringDevice?: string;
    measuredSpeed?: number;
    allowedSpeed?: number;
    officerName?: string;
    officerId?: string;
    ticketDescription?: string;
    proceduralFlaws: string[];
    rawJson?: string;
  },
): Promise<string> {
  const id = crypto.randomUUID();
  const ts = nowIso();
  const rawJson = args.rawJson || JSON.stringify(args);

  await db
    .prepare(
      `INSERT INTO driver_shield_tickets (
        id, service_request_id, ticket_number, ticket_type, issuing_authority,
        incident_date, incident_time, incident_location, offense_type, penalty_amount,
        points_assigned, measuring_device, measured_speed, allowed_speed, officer_name,
        officer_id, ticket_description, procedural_flaws_json, raw_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      args.serviceRequestId || null,
      args.ticketNumber,
      args.ticketType,
      args.issuingAuthority,
      args.incidentDate || null,
      args.incidentTime || null,
      args.incidentLocation || null,
      args.offenseType || null,
      args.penaltyAmount ?? 0,
      args.pointsAssigned ?? 0,
      args.measuringDevice || null,
      args.measuredSpeed ?? null,
      args.allowedSpeed ?? null,
      args.officerName || null,
      args.officerId || null,
      args.ticketDescription || null,
      JSON.stringify(args.proceduralFlaws),
      rawJson,
      ts,
      ts,
    )
    .run();
  return id;
}

export async function getDriverShieldTicketByServiceRequestId(
  db: D1Database,
  serviceRequestId: string,
): Promise<DriverShieldTicketRow | null> {
  const row = await db
    .prepare(`SELECT * FROM driver_shield_tickets WHERE service_request_id = ? ORDER BY created_at DESC LIMIT 1`)
    .bind(serviceRequestId)
    .first<DriverShieldTicketRow>();
  return row ?? null;
}
