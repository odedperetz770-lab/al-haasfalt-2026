import assert from "node:assert/strict";
import {
  calculateFlightCompensation,
  buildFlightDocument,
  FLIGHT_DISTANCE_BRACKETS,
  FLIGHT_EVENT_TYPES,
  type FlightCompensationInput,
} from "./flight-compensation.ts";
import { LEGAL_SHIELD_FOOTER_NOTICE } from "../content/disclaimers.ts";

// 1. Bracket statutory amounts check
assert.equal(FLIGHT_DISTANCE_BRACKETS.up_to_2000km.statutoryIls, 1530);
assert.equal(FLIGHT_DISTANCE_BRACKETS.up_to_4500km.statutoryIls, 2450);
assert.equal(FLIGHT_DISTANCE_BRACKETS.above_4500km.statutoryIls, 3670);

// 2. Calculation logic tests
const c1 = calculateFlightCompensation({
  distanceBracket: "up_to_2000km",
  passengersCount: 2,
  expenses: { foodIls: 150, hotelIls: 400 },
});
assert.equal(c1.statutoryPerPassenger, 1530);
assert.equal(c1.passengersCount, 2);
assert.equal(c1.totalStatutoryCompensation, 3060);
assert.equal(c1.totalExpenses, 550);
assert.equal(c1.totalDemandAmount, 3610);

const c2 = calculateFlightCompensation({
  distanceBracket: "above_4500km",
  passengersCount: 3,
});
assert.equal(c2.statutoryPerPassenger, 3670);
assert.equal(c2.totalStatutoryCompensation, 11010);
assert.equal(c2.totalExpenses, 0);
assert.equal(c2.totalDemandAmount, 11010);

// 3. Document generation test (Demand Letter)
const inputDemand: FlightCompensationInput = {
  airlineName: "אל על נתיבי אויר לישראל בע״מ",
  flightNumber: "LY315",
  originAirport: "תל אביב (TLV)",
  destinationAirport: "לונדון (LHR)",
  scheduledFlightDate: "2026-08-15",
  eventType: "cancellation",
  distanceBracket: "up_to_4500km",
  passengersCount: 2,
  passenger: {
    fullName: "דני כהן",
    idNumber: "012345678",
    address: "הרצל 15, תל אביב",
    phone: "054-1234567",
    email: "dani@example.com",
  },
  expenses: { foodIls: 200, alternativeTicketIls: 1500 },
  documentType: "demand_letter",
};

const doc1 = buildFlightDocument(inputDemand, { isPreview: true });
assert.ok(doc1.title.includes("מכתב התראה"));
assert.ok(doc1.text.includes("LY315"));
assert.ok(doc1.text.includes("14 ימים"));
assert.ok(doc1.htmlContent.includes(LEGAL_SHIELD_FOOTER_NOTICE));
assert.ok(doc1.htmlContent.includes("טיוטה אוטומטית להמחשה בלבד"));

// 4. Document generation test (Small Claim)
const inputClaim: FlightCompensationInput = {
  ...inputDemand,
  documentType: "small_claim",
};
const doc2 = buildFlightDocument(inputClaim, { isPreview: false });
assert.ok(doc2.title.includes("כתב תביעה"));
assert.ok(doc2.text.includes("בבית המשפט לתביעות קטנות"));
assert.ok(doc2.htmlContent.includes(LEGAL_SHIELD_FOOTER_NOTICE));
assert.ok(!doc2.htmlContent.includes("טיוטה אוטומטית להמחשה בלבד"));

console.log("flight-compensation tests passed!");
