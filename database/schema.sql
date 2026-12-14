-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT users_name_not_empty
        CHECK (LENGTH(TRIM(name)) > 0)
);

-- Prevent duplicate emails regardless of letter casing.
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique
ON users (LOWER(email));


-- 2. EXPENSES TABLE
CREATE TABLE IF NOT EXISTS expenses (
    id BIGSERIAL PRIMARY KEY,

    user_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    amount NUMERIC(10, 2) NOT NULL,
    category VARCHAR(100) NOT NULL,

    idempotency_key VARCHAR(255) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT expenses_user_fk
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT expenses_amount_positive
        CHECK (amount > 0),

    CONSTRAINT expenses_title_not_empty
        CHECK (LENGTH(TRIM(title)) > 0),

    CONSTRAINT expenses_category_not_empty
        CHECK (LENGTH(TRIM(category)) > 0),

    CONSTRAINT expenses_idempotency_key_not_empty
        CHECK (LENGTH(TRIM(idempotency_key)) > 0),

    CONSTRAINT expenses_user_idempotency_unique
        UNIQUE (user_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS expenses_user_id_idx
ON expenses(user_id);


-- 3. TASKS TABLE
CREATE TABLE IF NOT EXISTS tasks (
    id BIGSERIAL PRIMARY KEY,

    user_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT tasks_user_fk
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT tasks_title_not_empty
        CHECK (LENGTH(TRIM(title)) > 0),

    CONSTRAINT tasks_status_valid
        CHECK (status IN ('pending', 'in_progress', 'completed'))
);

CREATE INDEX IF NOT EXISTS tasks_user_id_idx
ON tasks(user_id);
