-- Downloads are counted per day, file and version: nothing about who made them.
CREATE TABLE downloads (
  day TEXT NOT NULL,
  what TEXT NOT NULL,
  version TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, what, version)
);
-- One row a person. `updates` is 1 only for someone who asked to hear about new versions.
CREATE TABLE emails (
  email TEXT PRIMARY KEY,
  what TEXT NOT NULL,
  updates INTEGER NOT NULL DEFAULT 0,
  added TEXT NOT NULL
);
