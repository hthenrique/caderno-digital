-- V3__add_product_code.sql

ALTER TABLE customer_order_items
    ADD COLUMN product_code VARCHAR(60);
