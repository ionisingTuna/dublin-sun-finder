// SQLite storage for the SunnySip API.
//
// Node 22.5 and newer ship SQLite in the standard library (node:sqlite), so the
// API has no runtime dependencies. Node prints an ExperimentalWarning for it;
// that is expected and does not affect behaviour.

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const here = dirname(fileURLToPath(import.meta.url));
const schemaPath = join(here, "..", "schema.sql");

// The venues the app shipped with. They are inserted once, on an empty database,
// so a fresh install has something to show.
const DEFAULT_VENUES = [
  {
    id: "pavilion",
    name: "Pavilion Bar",
    area: "Trinity College",
    address: "College Green, South-East Inner City, Dublin, Ireland",
    latitude: 53.3442,
    longitude: -6.2594,
    terraceAspect: "S",
    phone: null,
    contactUrl: "https://www.pavilionbar.ie/info",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Pavilion+Bar&query_place_id=ChIJYZ6khZAOZ0gR0Sq8oY7nDcM",
    notes: "South-facing terrace on College Green.",
  },
  {
    id: "tea-rooms",
    name: "Phoenix Park Tea Rooms",
    area: "Phoenix Park",
    address: "Chesterfield Ave, Saint James, Dublin, Ireland",
    latitude: 53.3569,
    longitude: -6.3299,
    terraceAspect: "open",
    phone: "+35316719376",
    contactUrl: "https://phoenixparkcafe.ie/tea-rooms/",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Phoenix+Park+Tea+Rooms&query_place_id=ChIJA133-gANZ0gRnPoFzSd9pxE",
    notes: "Open seating on the park side, sun from mid-morning to late afternoon.",
  },
  {
    id: "woollen-mills",
    name: "The Woollen Mills",
    area: "North Quays",
    address: "Entrance on, 42 Ormond Quay Lower, Liffey St. Lower, North City, Dublin 1, D01 H304, Ireland",
    latitude: 53.3465,
    longitude: -6.2654,
    terraceAspect: "S",
    phone: "+35318280835",
    contactUrl: "https://www.thewoollenmills.com/contact.htm",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Woollen+Mills&query_place_id=ChIJXRnkfoIOZ0gRXvx4BukwPoc",
    notes: "Balcony terrace looking south over the Liffey.",
  },
];

function slugify(value) {
  return String(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "venue";
}

function toVenue(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    area: row.area,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    terraceAspect: row.terrace_aspect,
    phone: row.phone,
    contactUrl: row.contact_url,
    mapsUrl: row.maps_url,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toSubmission(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    area: row.area,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    terraceAspect: row.terrace_aspect,
    phone: row.phone,
    contactUrl: row.contact_url,
    mapsUrl: row.maps_url,
    notes: row.notes,
    status: row.status,
    createdAt: row.created_at,
    decidedAt: row.decided_at,
    venueId: row.venue_id,
  };
}

function toReport(row) {
  if (!row) return null;
  return {
    id: row.id,
    venueId: row.venue_id,
    reason: row.reason,
    note: row.note,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function openStore(databasePath = ":memory:") {
  const db = new DatabaseSync(databasePath);
  db.exec("PRAGMA foreign_keys = ON;");
  if (databasePath !== ":memory:") db.exec("PRAGMA journal_mode = WAL;");
  db.exec(readFileSync(schemaPath, "utf8"));

  const statements = {
    listVenues: db.prepare("SELECT * FROM venues WHERE status = 'published' ORDER BY name"),
    getVenue: db.prepare("SELECT * FROM venues WHERE id = ?"),
    insertVenue: db.prepare(`INSERT INTO venues
      (id, name, area, address, latitude, longitude, terrace_aspect, phone, contact_url, maps_url, notes, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)`),
    countVenues: db.prepare("SELECT count(*) AS total FROM venues"),
    insertSubmission: db.prepare(`INSERT INTO submissions
      (id, name, area, address, latitude, longitude, terrace_aspect, phone, contact_url, maps_url, notes, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`),
    listSubmissions: db.prepare("SELECT * FROM submissions WHERE status = ? ORDER BY created_at DESC LIMIT ?"),
    getSubmission: db.prepare("SELECT * FROM submissions WHERE id = ?"),
    decideSubmission: db.prepare("UPDATE submissions SET status = ?, decided_at = ?, venue_id = ? WHERE id = ?"),
    insertReport: db.prepare("INSERT INTO reports (id, venue_id, reason, note, status, created_at) VALUES (?, ?, ?, ?, 'open', ?)"),
    listReports: db.prepare("SELECT * FROM reports WHERE status = ? ORDER BY created_at DESC LIMIT ?"),
    getReport: db.prepare("SELECT * FROM reports WHERE id = ?"),
  };

  function seed() {
    const total = statements.countVenues.get().total;
    if (total > 0) return 0;
    const stamp = new Date().toISOString();
    for (const venue of DEFAULT_VENUES) {
      statements.insertVenue.run(
        venue.id, venue.name, venue.area, venue.address, venue.latitude, venue.longitude,
        venue.terraceAspect, venue.phone, venue.contactUrl, venue.mapsUrl, venue.notes, stamp, stamp,
      );
    }
    return DEFAULT_VENUES.length;
  }

  seed();

  function listVenues() {
    return statements.listVenues.all().map(toVenue);
  }

  function getVenue(id) {
    return toVenue(statements.getVenue.get(id));
  }

  function createVenue(input, at = new Date()) {
    const stamp = at.toISOString();
    const base = slugify(input.name);
    let id = base;
    for (let attempt = 2; statements.getVenue.get(id); attempt += 1) id = `${base}-${attempt}`;
    statements.insertVenue.run(
      id, input.name, input.area, input.address, input.latitude, input.longitude,
      input.terraceAspect ?? "open", input.phone ?? null, input.contactUrl ?? null,
      input.mapsUrl ?? null, input.notes ?? null, stamp, stamp,
    );
    return toVenue(statements.getVenue.get(id));
  }

  function getSubmission(id) {
    return toSubmission(statements.getSubmission.get(id));
  }

  function createSubmission(input, at = new Date()) {
    const id = `sub_${randomUUID()}`;
    statements.insertSubmission.run(
      id, input.name, input.area, input.address, input.latitude, input.longitude,
      input.terraceAspect ?? "open", input.phone ?? null, input.contactUrl ?? null,
      input.mapsUrl ?? null, input.notes ?? null, at.toISOString(),
    );
    return getSubmission(id);
  }

  function listSubmissions(status = "pending", limit = 50) {
    return statements.listSubmissions.all(status, limit).map(toSubmission);
  }

  function approveSubmission(id, at = new Date()) {
    const submission = getSubmission(id);
    if (!submission) return { submission: null, venue: null };
    if (submission.status === "approved") {
      return { submission, venue: getVenue(submission.venueId) };
    }
    const venue = createVenue({
      name: submission.name,
      area: submission.area,
      address: submission.address,
      latitude: submission.latitude,
      longitude: submission.longitude,
      terraceAspect: submission.terraceAspect,
      phone: submission.phone,
      contactUrl: submission.contactUrl,
      mapsUrl: submission.mapsUrl,
      notes: submission.notes,
    }, at);
    statements.decideSubmission.run("approved", at.toISOString(), venue.id, id);
    return { submission: getSubmission(id), venue };
  }

  function rejectSubmission(id, at = new Date()) {
    const submission = getSubmission(id);
    if (!submission) return null;
    statements.decideSubmission.run("rejected", at.toISOString(), null, id);
    return getSubmission(id);
  }

  function createReport(input, at = new Date()) {
    const id = `rep_${randomUUID()}`;
    statements.insertReport.run(id, input.venueId, input.reason, input.note ?? null, at.toISOString());
    return toReport(statements.getReport.get(id));
  }

  function listReports(status = "open", limit = 50) {
    return statements.listReports.all(status, limit).map(toReport);
  }

  return {
    listVenues,
    getVenue,
    createVenue,
    createSubmission,
    listSubmissions,
    getSubmission,
    approveSubmission,
    rejectSubmission,
    createReport,
    listReports,
    close() {
      db.close();
    },
  };
}
