-- V1__init.sql

CREATE TABLE admins (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE brand_groups (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(60) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

INSERT INTO brand_groups (code, name, active) VALUES
    ('NATURA_AVON', 'Natura / Avon', TRUE),
    ('BOTICARIO_EUDORA_OUI', 'O Boticário / Eudora / O.U.i', TRUE);

CREATE TABLE customers (
    id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(11) NOT NULL UNIQUE,
    cpf VARCHAR(11) UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_customers_phone ON customers (phone);
CREATE INDEX idx_customers_cpf ON customers (cpf) WHERE cpf IS NOT NULL;

CREATE TABLE brand_orders (
    id BIGSERIAL PRIMARY KEY,
    brand_group_id BIGINT NOT NULL REFERENCES brand_groups(id) ON DELETE RESTRICT,
    order_number VARCHAR(60) NOT NULL,
    total_invoice_amount NUMERIC(10, 2) NOT NULL CHECK (total_invoice_amount >= 0),
    order_date DATE NOT NULL,
    notes VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_brand_order_number UNIQUE (brand_group_id, order_number)
);

CREATE TABLE customer_orders (
    id BIGSERIAL PRIMARY KEY,
    brand_order_id BIGINT NOT NULL REFERENCES brand_orders(id) ON DELETE CASCADE,
    customer_id BIGINT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount > 0),
    installments_count INTEGER NOT NULL CHECK (installments_count >= 1),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_customer_per_brand_order UNIQUE (brand_order_id, customer_id)
);

CREATE INDEX idx_customer_orders_customer_id ON customer_orders (customer_id);
CREATE INDEX idx_customer_orders_brand_order_id ON customer_orders (brand_order_id);

CREATE TABLE installments (
    id BIGSERIAL PRIMARY KEY,
    customer_order_id BIGINT NOT NULL REFERENCES customer_orders(id) ON DELETE CASCADE,
    installment_number INTEGER NOT NULL CHECK (installment_number >= 1),
    amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    due_date DATE NOT NULL,
    paid_at DATE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_installment_number_per_order UNIQUE (customer_order_id, installment_number)
);

CREATE INDEX idx_installments_customer_order_id ON installments (customer_order_id);
CREATE INDEX idx_installments_due_date_unpaid ON installments (due_date) WHERE paid_at IS NULL;
