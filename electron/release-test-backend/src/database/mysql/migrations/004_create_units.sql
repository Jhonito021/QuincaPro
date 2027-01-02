
CREATE TABLE IF NOT EXISTS units (
    id CHAR(36)
        CHARACTER SET ascii
        COLLATE ascii_bin
        NOT NULL,

    name VARCHAR(100) NOT NULL,

    symbol VARCHAR(20) NOT NULL,

    is_active TINYINT(1) NOT NULL DEFAULT 1,

    created_at DATETIME(3) NOT NULL
        DEFAULT CURRENT_TIMESTAMP(3),

    updated_at DATETIME(3) NOT NULL
        DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),

    deleted_at DATETIME(3) DEFAULT NULL,

    sync_status ENUM(
        'pending',
        'synced',
        'conflict'
    ) NOT NULL DEFAULT 'synced',

    synced_at DATETIME(3) DEFAULT NULL,

    PRIMARY KEY (id),

    UNIQUE KEY uq_units_name (name),

    UNIQUE KEY uq_units_symbol (symbol),

    KEY idx_units_is_active (is_active),

    KEY idx_units_deleted_at (deleted_at),

    KEY idx_units_sync_status (sync_status),

    KEY idx_units_updated_at (updated_at),

    CONSTRAINT chk_units_is_active
        CHECK (is_active IN (0, 1)),

    CONSTRAINT chk_units_name
        CHECK (
            CHAR_LENGTH(TRIM(name)) BETWEEN 2 AND 100
        ),

    CONSTRAINT chk_units_symbol
        CHECK (
            CHAR_LENGTH(TRIM(symbol)) BETWEEN 1 AND 20
        )

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
