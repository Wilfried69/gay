-- Schéma commun MySQL / SQLite. {ID}, {STR}, {TXT}, {INT}, {DT} sont remplacés selon la base.
CREATE TABLE users (
  id {ID},
  email {STR} NOT NULL,
  status {STR} NOT NULL DEFAULT 'active',
  first_name {STR} NOT NULL,
  birthdate {STR} NOT NULL,
  city {STR}, district {STR},
  intention {STR}, couple {STR}, position {STR}, visibility {STR}, zodiac {STR},
  job {STR}, height {INT}, weight {INT},
  languages {TXT}, interests {TXT},
  prompt {STR}, answer {TXT}, question {STR},
  voice {STR},
  verification {STR} NOT NULL DEFAULT 'pending',
  settings {TXT},
  is_demo {INT} NOT NULL DEFAULT 0,
  created_at {DT} NOT NULL,
  last_seen {DT}
){ENGINE};
CREATE UNIQUE INDEX users_email ON users(email);

CREATE TABLE photos (
  id {ID}, user_id {INT} NOT NULL, file {STR} NOT NULL, position {INT} NOT NULL DEFAULT 0,
  status {STR} NOT NULL DEFAULT 'pending', created_at {DT} NOT NULL
){ENGINE};
CREATE INDEX photos_user ON photos(user_id);

CREATE TABLE selfies (
  id {ID}, user_id {INT} NOT NULL, file {STR} NOT NULL, gesture {STR}, created_at {DT} NOT NULL
){ENGINE};

CREATE TABLE login_tokens (
  id {ID}, email {STR} NOT NULL, token_hash {STR} NOT NULL, expires_at {DT} NOT NULL, used_at {DT}, created_at {DT} NOT NULL
){ENGINE};
CREATE INDEX login_tokens_hash ON login_tokens(token_hash);

CREATE TABLE likes (id {ID}, from_id {INT} NOT NULL, to_id {INT} NOT NULL, answer {TXT}, created_at {DT} NOT NULL){ENGINE};
CREATE UNIQUE INDEX likes_pair ON likes(from_id, to_id);
CREATE TABLE passes (id {ID}, from_id {INT} NOT NULL, to_id {INT} NOT NULL, created_at {DT} NOT NULL){ENGINE};
CREATE UNIQUE INDEX passes_pair ON passes(from_id, to_id);
CREATE TABLE winks (id {ID}, from_id {INT} NOT NULL, to_id {INT} NOT NULL, created_at {DT} NOT NULL){ENGINE};
CREATE UNIQUE INDEX winks_pair ON winks(from_id, to_id);
CREATE TABLE blocks (id {ID}, from_id {INT} NOT NULL, to_id {INT} NOT NULL, created_at {DT} NOT NULL){ENGINE};
CREATE UNIQUE INDEX blocks_pair ON blocks(from_id, to_id);

CREATE TABLE reports (
  id {ID}, from_id {INT} NOT NULL, to_id {INT} NOT NULL, reason {STR} NOT NULL,
  status {STR} NOT NULL DEFAULT 'open', created_at {DT} NOT NULL
){ENGINE};

CREATE TABLE messages (
  id {ID}, from_id {INT} NOT NULL, to_id {INT} NOT NULL, type {STR} NOT NULL DEFAULT 'text',
  body {TXT}, place {STR}, slot {STR}, status {STR}, created_at {DT} NOT NULL, read_at {DT}
){ENGINE};
CREATE INDEX messages_pair ON messages(from_id, to_id);
CREATE INDEX messages_to ON messages(to_id);
