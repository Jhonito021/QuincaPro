
CREATE TABLE IF NOT EXISTS units (
    id TEXT NOT NULL PRIMARY KEY,

    name TEXT NOT NULL COLLATE NOCASE UNIQUE,

    symbol TEXT NOT NULL COLLATE NOCASE UNIQUE,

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

    CHECK (length(trim(symbol)) BETWEEN 1 AND 20)
);

CREATE INDEX IF NOT EXISTS idx_units_is_active
    ON units (is_active);

CREATE INDEX IF NOT EXISTS idx_units_deleted_at
    ON units (deleted_at);

CREATE INDEX IF NOT EXISTS idx_units_sync_status
    ON units (sync_status);

CREATE INDEX IF NOT EXISTS idx_units_updated_at
    ON units (updated_at);
