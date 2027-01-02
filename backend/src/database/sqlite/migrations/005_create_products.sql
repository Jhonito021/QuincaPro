
CREATE TABLE products (
    id TEXT PRIMARY KEY NOT NULL,

    reference TEXT COLLATE NOCASE NOT NULL UNIQUE,

    name TEXT NOT NULL,

    category_id TEXT NOT NULL,

    unit_id TEXT NOT NULL,

    purchase_price INTEGER NOT NULL DEFAULT 0,

    selling_price INTEGER NOT NULL DEFAULT 0,

    stock_quantity INTEGER NOT NULL DEFAULT 0,

    alert_threshold INTEGER NOT NULL DEFAULT 0,

    is_active INTEGER NOT NULL DEFAULT 1,

    created_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    updated_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    deleted_at TEXT DEFAULT NULL,

    sync_status TEXT NOT NULL DEFAULT 'pending',

    synced_at TEXT DEFAULT NULL,

    CONSTRAINT fk_products_category
        FOREIGN KEY (category_id)
        REFERENCES categories(id)
        ON UPDATE RESTRICT
        ON DELETE RESTRICT,

    CONSTRAINT fk_products_unit
        FOREIGN KEY (unit_id)
        REFERENCES units(id)
        ON UPDATE RESTRICT
        ON DELETE RESTRICT,

    CHECK (length(id) = 36),

    CHECK (length(trim(reference)) BETWEEN 1 AND 50),

    CHECK (length(trim(name)) BETWEEN 2 AND 150),

    CHECK (
        typeof(purchase_price) = 'integer'
        AND purchase_price BETWEEN 0 AND 999999999999999
    ),

    CHECK (
        typeof(selling_price) = 'integer'
        AND selling_price BETWEEN 0 AND 999999999999999
    ),

    CHECK (
        typeof(stock_quantity) = 'integer'
        AND stock_quantity BETWEEN 0 AND 999999999999999
    ),

    CHECK (
        typeof(alert_threshold) = 'integer'
        AND alert_threshold BETWEEN 0 AND 999999999999999
    ),

    CHECK (is_active IN (0, 1)),

    CHECK (
        sync_status IN (
            'pending',
            'synced',
            'conflict'
        )
    )
);

CREATE INDEX idx_products_name
    ON products(name COLLATE NOCASE);

CREATE INDEX idx_products_category
    ON products(category_id);

CREATE INDEX idx_products_unit
    ON products(unit_id);

CREATE INDEX idx_products_active
    ON products(is_active);

CREATE INDEX idx_products_deleted
    ON products(deleted_at);

CREATE INDEX idx_products_sync
    ON products(sync_status);

CREATE INDEX idx_products_updated
    ON products(updated_at);

CREATE INDEX idx_products_stock
    ON products(stock_quantity);
