import assert from "node:assert/strict";
import test from "node:test";
import {
  nextStationTicket,
  stationTicketPreview,
} from "../apps/web/src/station-ticket.ts";

test("preview state enforces one ticket, a valid scan and one boarding", () => {
  assert.equal(nextStationTicket("idle", "scan"), "idle");
  assert.equal(nextStationTicket("idle", "board"), "idle");
  const selected = nextStationTicket("idle", "select");
  assert.equal(selected, "selected");
  assert.equal(nextStationTicket(selected, "cancel"), "idle");
  assert.equal(nextStationTicket(selected, "scan"), selected);
  const printed = nextStationTicket(selected, "print");
  assert.equal(printed, "printed");
  assert.equal(nextStationTicket(printed, "print"), printed);
  assert.equal(nextStationTicket(printed, "board"), printed);
  const validated = nextStationTicket(printed, "scan");
  assert.equal(validated, "validated");
  assert.equal(nextStationTicket(validated, "scan"), validated);
  assert.equal(nextStationTicket(validated, "board"), "idle");
});

test("boarding condition defaults to layered Cartoon Dongzhimen", () => {
  const query = "?map-actions=preview&visual-style=cartoon";
  assert.equal(stationTicketPreview("dongzhimen", query), true);
  assert.equal(stationTicketPreview("dongzhimen", ""), true);
  assert.equal(
    stationTicketPreview("dongzhimen", query + "&station=legacy"),
    false,
  );
  assert.equal(
    stationTicketPreview("dongzhimen", query + "&stationArt=original"),
    false,
  );
  assert.equal(stationTicketPreview("dongzhimen", "?map-actions=off"), false);
  assert.equal(
    stationTicketPreview("dongzhimen", "?visual-style=classic"),
    false,
  );
  assert.equal(
    stationTicketPreview("dongzhimen-train-vestibule", query),
    false,
  );
});
