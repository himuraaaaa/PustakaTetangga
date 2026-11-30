CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(16) NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
    city VARCHAR(120) NOT NULL DEFAULT '',
    reputation_score INTEGER NOT NULL DEFAULT 100 CHECK (reputation_score BETWEEN 0 AND 110),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO categories(name) VALUES
    ('Fiksi Sastra'),
    ('Filsafat & Psikologi'),
    ('Produktivitas'),
    ('Teknologi & Sistem'),
    ('Sejarah & Antropologi'),
    ('Esai & Budaya')
ON CONFLICT(name) DO NOTHING;
CREATE TABLE IF NOT EXISTS books (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    isbn VARCHAR(32) NOT NULL DEFAULT '',
    title VARCHAR(240) NOT NULL,
    author VARCHAR(180) NOT NULL,
    cover_url TEXT,
    accent_hex VARCHAR(7) NOT NULL DEFAULT '#2563EB',
    synopsis TEXT NOT NULL DEFAULT '',
    category_id UUID NOT NULL REFERENCES categories(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_books_category ON books(category_id);
CREATE INDEX IF NOT EXISTS idx_books_search ON books USING gin (
    to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(author, '') || ' ' || coalesce(isbn, ''))
);
CREATE TABLE IF NOT EXISTS book_copies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    book_id UUID NOT NULL REFERENCES books(id),
    owner_id UUID NOT NULL REFERENCES users(id),
    holder_id UUID NOT NULL REFERENCES users(id),
    condition VARCHAR(16) NOT NULL CHECK (condition IN ('Baru', 'Baik', 'Cukup')),
    status VARCHAR(16) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'borrowed', 'unavailable')),
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_copies_book_status ON book_copies(book_id, status);
CREATE INDEX IF NOT EXISTS idx_copies_owner ON book_copies(owner_id);
CREATE TABLE IF NOT EXISTS loans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    copy_id UUID NOT NULL REFERENCES book_copies(id),
    borrower_id UUID NOT NULL REFERENCES users(id),
    status VARCHAR(16) NOT NULL CHECK (status IN ('requested', 'approved', 'handed_over', 'returned', 'rejected', 'cancelled', 'overdue', 'disputed')),
    duration_days SMALLINT NOT NULL CHECK (duration_days BETWEEN 3 AND 30),
    requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    approved_at TIMESTAMPTZ,
    owner_confirmed_at TIMESTAMPTZ,
    borrower_confirmed_at TIMESTAMPTZ,
    handed_over_at TIMESTAMPTZ,
    due_date TIMESTAMPTZ,
    returned_at TIMESTAMPTZ,
    extended_count SMALLINT NOT NULL DEFAULT 0 CHECK (extended_count BETWEEN 0 AND 1),
    extension_requested BOOLEAN NOT NULL DEFAULT false,
    reject_reason TEXT
);
CREATE INDEX IF NOT EXISTS idx_loans_borrower ON loans(borrower_id, requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_loans_copy ON loans(copy_id, requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_loans_due ON loans(due_date) WHERE status = 'handed_over';
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_loan_per_copy
    ON loans(copy_id) WHERE status IN ('requested', 'approved', 'handed_over', 'overdue');
CREATE TABLE IF NOT EXISTS loan_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    loan_id UUID NOT NULL REFERENCES loans(id),
    actor_id TEXT NOT NULL,
    from_status VARCHAR(16),
    to_status VARCHAR(16) NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_loan_events_loan_created ON loan_events(loan_id, created_at);
CREATE TABLE IF NOT EXISTS waitlists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    copy_id UUID NOT NULL REFERENCES book_copies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    notified_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_waitlist_active_user_copy ON waitlists(copy_id,user_id) WHERE notified_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_waitlists_fifo ON waitlists(copy_id, created_at) WHERE notified_at IS NULL;
CREATE TABLE IF NOT EXISTS reputation_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    loan_id UUID REFERENCES loans(id),
    counterparty_id UUID REFERENCES users(id),
    event_type VARCHAR(32) NOT NULL DEFAULT 'legacy',
    delta INTEGER NOT NULL,
    score_before INTEGER,
    score_after INTEGER,
    pair_counted BOOLEAN NOT NULL DEFAULT false,
    reason TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT reputation_event_score_bounds CHECK (
        (score_before IS NULL OR score_before BETWEEN 0 AND 110) AND
        (score_after IS NULL OR score_after BETWEEN 0 AND 110)
    )
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_reputation_user_loan_type
    ON reputation_events(user_id, loan_id, event_type) WHERE loan_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reputation_user_created ON reputation_events(user_id, created_at DESC);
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
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    type VARCHAR(40) NOT NULL,
    loan_id UUID REFERENCES loans(id),
    message TEXT NOT NULL,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC);
