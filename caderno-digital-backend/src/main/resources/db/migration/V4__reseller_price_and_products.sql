-- V4__reseller_price_and_products.sql

ALTER TABLE customer_order_items
    ADD COLUMN reseller_unit_price NUMERIC(10, 2);

CREATE TABLE products (
    id BIGSERIAL PRIMARY KEY,
    product_code VARCHAR(60) NOT NULL UNIQUE,
    product_name VARCHAR(200) NOT NULL,
    reseller_unit_price NUMERIC(10, 2),
    sale_unit_price NUMERIC(10, 2),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_products_product_name ON products (product_name);
