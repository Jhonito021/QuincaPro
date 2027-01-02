
CREATE TABLE products (
    id CHAR(36)
        CHARACTER SET ascii
        COLLATE ascii_bin
        NOT NULL,

    reference VARCHAR(50) NOT NULL,

    name VARCHAR(150) NOT NULL,

    category_id CHAR(36)
        CHARACTER SET ascii
        COLLATE ascii_bin
        NOT NULL,

    unit_id CHAR(36)
        CHARACTER SET ascii
        COLLATE ascii_bin
        NOT NULL,

    purchase_price DECIMAL(15, 2)
        NOT NULL DEFAULT 0.00,

    selling_price DECIMAL(15, 2)
        NOT NULL DEFAULT 0.00,

    stock_quantity DECIMAL(15, 3)
        NOT NULL DEFAULT 0.000,

    alert_threshold DECIMAL(15, 3)
        NOT NULL DEFAULT 0.000,

    is_active TINYINT(1)
        NOT NULL DEFAULT 1,

    created_at DATETIME(3)
        NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    updated_at DATETIME(3)
        NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),

    deleted_at DATETIME(3)
        DEFAULT NULL,

    sync_status ENUM(
        'pending',
        'synced',
        'conflict'
    ) NOT NULL DEFAULT 'synced',

    synced_at DATETIME(3)
        DEFAULT NULL,

    PRIMARY KEY (id),

    UNIQUE KEY uq_products_reference (
        reference
    ),

    KEY idx_products_name (
        name
    ),

    KEY idx_products_category (
        category_id
    ),

    KEY idx_products_unit (
        unit_id
    ),

    KEY idx_products_active (
        is_active
    ),

    KEY idx_products_deleted (
        deleted_at
    ),

    KEY idx_products_sync (
        sync_status
    ),

    KEY idx_products_updated (
        updated_at
    ),

    KEY idx_products_stock (
        stock_quantity
    ),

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

    CONSTRAINT chk_products_reference
        CHECK (
            CHAR_LENGTH(TRIM(reference))
            BETWEEN 1 AND 50
        ),

    CONSTRAINT chk_products_name
        CHECK (
            CHAR_LENGTH(TRIM(name))
            BETWEEN 2 AND 150
        ),

    CONSTRAINT chk_products_purchase_price
        CHECK (purchase_price >= 0),

    CONSTRAINT chk_products_selling_price
        CHECK (selling_price >= 0),

    CONSTRAINT chk_products_stock
        CHECK (stock_quantity >= 0),

    CONSTRAINT chk_products_threshold
        CHECK (alert_threshold >= 0),

    CONSTRAINT chk_products_active
        CHECK (is_active IN (0, 1))

) ENGINE = InnoDB
  DEFAULT CHARACTER SET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
