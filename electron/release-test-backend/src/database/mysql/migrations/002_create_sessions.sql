
CREATE TABLE IF NOT EXISTS sessions (
    id CHAR(36) NOT NULL,

    user_id CHAR(36) NOT NULL,

    token_hash CHAR(64) NOT NULL,

    created_at DATETIME NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    expires_at DATETIME NOT NULL,

    last_activity_at DATETIME NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    revoked_at DATETIME NULL,

    revoke_reason VARCHAR(255) NULL,

    PRIMARY KEY (id),

    UNIQUE KEY uq_sessions_token_hash (token_hash),

    KEY idx_sessions_user_id (user_id),

    KEY idx_sessions_expires_at (expires_at),

    KEY idx_sessions_revoked_at (revoked_at),

    CONSTRAINT fk_sessions_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
