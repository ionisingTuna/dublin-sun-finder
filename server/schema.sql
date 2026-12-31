-- SunnySip Dublin API schema (SQLite).
-- Applied on every start with CREATE TABLE IF NOT EXISTS, so it is safe to run
-- against an existing database.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS venues (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  area TEXT NOT NULL,
  address TEXT NOT NULL,
  latitude REAL NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude REAL NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  terrace_aspect TEXT NOT NULL DEFAULT 'open'
    CHECK (terrace_aspect IN ('N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'open')),
  phone TEXT,
  contact_url TEXT,
  maps_url TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'hidden')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS venues_status_idx ON venues (status);

-- A venue someone asked us to add. It only becomes a venue once a moderator
-- approves it, so nothing a stranger posts shows up in the app unreviewed.
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  area TEXT NOT NULL,
  address TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  terrace_aspect TEXT NOT NULL DEFAULT 'open',
  phone TEXT,
  contact_url TEXT,
  maps_url TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TEXT NOT NULL,
  decided_at TEXT,
  venue_id TEXT REFERENCES venues (id)
);

CREATE INDEX IF NOT EXISTS submissions_status_idx ON submissions (status, created_at);

-- "This place is closed" or "the terrace is in shade". Kept for moderators and
-- for showing a venue a recent report count.
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  venue_id TEXT NOT NULL REFERENCES venues (id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (reason IN ('closed', 'not-sunny', 'wrong-details', 'other')),
  note TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS reports_venue_idx ON reports (venue_id, created_at);
