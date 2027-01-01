
CREATE TABLE IF NOT EXISTS users (
    id CHAR(36) NOT NULL,

    name VARCHAR(150) NOT NULL,

    username VARCHAR(100) NOT NULL,

    password_hash VARCHAR(255) NOT NULL,

    role ENUM('admin', 'cashier')
        NOT NULL DEFAULT 'cashier',

    is_active TINYINT(1) NOT NULL DEFAULT 1,

    last_login_at DATETIME NULL,

    created_at DATETIME NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    updated_at DATETIME NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    deleted_at DATETIME NULL,

    sync_status ENUM('pending', 'synced', 'conflict')
        NOT NULL DEFAULT 'synced',

    synced_at DATETIME NULL,

    PRIMARY KEY (id),

    UNIQUE KEY uq_users_username (username),

    KEY idx_users_role (role),

    KEY idx_users_is_active (is_active),

    KEY idx_users_sync_status (sync_status),

    CONSTRAINT chk_users_is_active
        CHECK (is_active IN (0, 1))

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
