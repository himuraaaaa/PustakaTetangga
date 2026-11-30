ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE users ADD COLUMN firebase_uid TEXT UNIQUE;
ALTER TABLE users ADD COLUMN email_verified_at TIMESTAMPTZ;

UPDATE users
SET password_hash = NULL,
    email_verified_at = COALESCE(email_verified_at, created_at);
