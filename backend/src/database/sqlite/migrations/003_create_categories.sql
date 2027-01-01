
CREATE TABLE IF NOT EXISTS categories (
    id TEXT NOT NULL PRIMARY KEY,

    name TEXT NOT NULL COLLATE NOCASE UNIQUE,

    description TEXT DEFAULT NULL,

    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),

    created_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    updated_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    deleted_at TEXT DEFAULT NULL,

    sync_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (
            sync_status IN (
                'pending',
                'synced',
                'conflict'
            )
        ),

    synced_at TEXT DEFAULT NULL,

    CHECK (length(trim(name)) BETWEEN 2 AND 100),

    CHECK (
        description IS NULL
        OR length(description) <= 500
    )
);

CREATE INDEX IF NOT EXISTS idx_categories_is_active
    ON categories (is_active);

CREATE INDEX IF NOT EXISTS idx_categories_deleted_at
    ON categories (deleted_at);

CREATE INDEX IF NOT EXISTS idx_categories_sync_status
    ON categories (sync_status);

CREATE INDEX IF NOT EXISTS idx_categories_updated_at
    ON categories (updated_at);
