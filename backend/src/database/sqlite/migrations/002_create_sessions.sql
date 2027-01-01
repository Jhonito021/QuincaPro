
CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY NOT NULL,

    user_id TEXT NOT NULL,

    token_hash TEXT NOT NULL UNIQUE
        CHECK (length(token_hash) = 64),

    created_at TEXT NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    expires_at TEXT NOT NULL,

    last_activity_at TEXT NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    revoked_at TEXT,

    revoke_reason TEXT,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id
    ON sessions(user_id);

CREATE INDEX IF NOT EXISTS idx_sessions_expires_at
    ON sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_sessions_revoked_at
    ON sessions(revoked_at);
