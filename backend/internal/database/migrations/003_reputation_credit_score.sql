ALTER TABLE reputation_events DROP CONSTRAINT IF EXISTS reputation_events_loan_id_key;
ALTER TABLE reputation_events ADD COLUMN IF NOT EXISTS counterparty_id UUID REFERENCES users(id);
ALTER TABLE reputation_events ADD COLUMN IF NOT EXISTS event_type VARCHAR(32) NOT NULL DEFAULT 'legacy';
ALTER TABLE reputation_events ADD COLUMN IF NOT EXISTS score_before INTEGER;
ALTER TABLE reputation_events ADD COLUMN IF NOT EXISTS score_after INTEGER;
ALTER TABLE reputation_events ADD COLUMN IF NOT EXISTS pair_counted BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE reputation_events DROP CONSTRAINT IF EXISTS reputation_event_score_bounds;
ALTER TABLE reputation_events ADD CONSTRAINT reputation_event_score_bounds CHECK (
    (score_before IS NULL OR score_before BETWEEN 0 AND 110) AND
    (score_after IS NULL OR score_after BETWEEN 0 AND 110)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_reputation_user_loan_type
    ON reputation_events(user_id, loan_id, event_type) WHERE loan_id IS NOT NULL;

INSERT INTO reputation_events(
    user_id,event_type,delta,score_before,score_after,pair_counted,reason,created_at
)
SELECT id,'migration_clamp',GREATEST(0,LEAST(110,reputation_score))-reputation_score,
    NULL,GREATEST(0,LEAST(110,reputation_score)),false,
    format('Skor lama %s disesuaikan menjadi %s sesuai rentang reputasi baru.', reputation_score,
        GREATEST(0,LEAST(110,reputation_score))),now()
FROM users
WHERE reputation_score < 0 OR reputation_score > 110;

UPDATE users
SET reputation_score = GREATEST(0, LEAST(110, reputation_score));
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_reputation_score_check;
ALTER TABLE users ADD CONSTRAINT users_reputation_score_check
    CHECK (reputation_score BETWEEN 0 AND 110);

CREATE TABLE IF NOT EXISTS loan_ratings (
    loan_id UUID PRIMARY KEY REFERENCES loans(id),
    rater_id UUID NOT NULL REFERENCES users(id),
    ratee_id UUID NOT NULL REFERENCES users(id),
    score SMALLINT NOT NULL CHECK (score BETWEEN 1 AND 5),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (rater_id <> ratee_id)
);
CREATE TABLE IF NOT EXISTS reputation_pair_cooldowns (
    user_low_id UUID NOT NULL REFERENCES users(id),
    user_high_id UUID NOT NULL REFERENCES users(id),
    loan_id UUID NOT NULL REFERENCES loans(id),
    counted_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (user_low_id, user_high_id),
    CHECK (user_low_id < user_high_id)
);

INSERT INTO reputation_pair_cooldowns(user_low_id,user_high_id,loan_id,counted_at)
SELECT user_low_id,user_high_id,loan_id,counted_at
FROM (
    SELECT DISTINCT ON (LEAST(e.user_id,c.owner_id),GREATEST(e.user_id,c.owner_id))
        LEAST(e.user_id,c.owner_id) AS user_low_id,
        GREATEST(e.user_id,c.owner_id) AS user_high_id,
        e.loan_id,
        e.created_at AS counted_at
    FROM reputation_events e
    JOIN loans l ON l.id=e.loan_id
    JOIN book_copies c ON c.id=l.copy_id
    WHERE e.loan_id IS NOT NULL AND e.delta > 0
        AND e.created_at >= now() - INTERVAL '30 days'
        AND e.user_id <> c.owner_id
    ORDER BY LEAST(e.user_id,c.owner_id),GREATEST(e.user_id,c.owner_id),e.created_at DESC
) latest_pair_events
ON CONFLICT(user_low_id,user_high_id) DO NOTHING;
