-- =========================================================================
-- DATABASE INITIALIZATION SCHEMA - CAROUSELFY PoC
-- =========================================================================
-- Why Drop Tables Cascade: Rebuilds database schemas cleanly on server restart, ensuring full test isolation
-- and avoiding stale table states across E2E test suite executions.
DROP TABLE IF EXISTS export_logs CASCADE;
DROP TABLE IF EXISTS slides CASCADE;
DROP TABLE IF EXISTS carousels CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Why Enable uuid-ossp Extension: Provides native PostgreSQL UUID generation capabilities (e.g. uuid_generate_v4()) 
-- which is useful for generating new IDs directly in the DB if needed.
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================================================================
-- 1. USERS TABLE
-- =========================================================================
-- Why UUID Primary Key: Standardizes user records across SaaS applications using UUIDs.
-- Why tier constraint: Enforces billing tier states at the schema level.
CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    tier VARCHAR(50) NOT NULL CHECK (tier IN ('FREE', 'PRO')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- =========================================================================
-- 2. CAROUSELS TABLE
-- =========================================================================
-- Why title length constraint: Prevents empty title creations as validated by the E2E boundary tests.
-- Why cascade delete on user_id: Deletes all associated carousels if a user is removed.
CREATE TABLE carousels (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    brand_handle VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_carousel_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT chk_carousel_title_non_empty CHECK (length(trim(title)) > 0)
);

-- =========================================================================
-- 3. SLIDES TABLE
-- =========================================================================
-- Why slide_order: Maintains sequence ordering of slides in the editor.
-- Why unique constraint on (carousel_id, slide_order): Guarantees no two slides occupy the same order index 
-- within a single carousel.
-- Why cascade delete on carousel_id: Automatically cleans up slide entries when their parent carousel is deleted.
CREATE TABLE slides (
    id UUID PRIMARY KEY,
    carousel_id UUID NOT NULL,
    slide_order INT NOT NULL,
    title VARCHAR(255),
    content TEXT,
    slide_type VARCHAR(50) NOT NULL CHECK (slide_type IN ('INTRO', 'CONTENT', 'OUTRO')),
    background_color VARCHAR(50) DEFAULT '#ffffff',
    text_color VARCHAR(50) DEFAULT '#000000',
    CONSTRAINT fk_slide_carousel FOREIGN KEY (carousel_id) REFERENCES carousels(id) ON DELETE CASCADE,
    CONSTRAINT uq_carousel_slide_order UNIQUE (carousel_id, slide_order)
);

-- =========================================================================
-- 4. EXPORT LOGS TABLE
-- =========================================================================
-- Why ON DELETE SET NULL on carousel_id: Retains audit logs for limits check even after draft deletions.
-- This ensures deleting a carousel does NOT reset or decrement the user's monthly export quota.
CREATE TABLE export_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    carousel_id UUID,
    exported_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_export_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_export_carousel FOREIGN KEY (carousel_id) REFERENCES carousels(id) ON DELETE SET NULL
);

-- =========================================================================
-- SEED DATA - CONTEXT E2E USERS
-- =========================================================================
-- Why seeded users: These credentials are used directly by the E2E test suite to execute positive, 
-- boundary, and concurrency test cases.
-- User A (FREE): ID c1a85b9b-8d6e-44d7-a50d-d41982b6e147
INSERT INTO users (id, email, tier) 
VALUES ('c1a85b9b-8d6e-44d7-a50d-d41982b6e147', 'user_a_free@example.com', 'FREE')
ON CONFLICT (id) DO NOTHING;

-- User B (FREE): ID f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f
INSERT INTO users (id, email, tier) 
VALUES ('f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f', 'user_b_free@example.com', 'FREE')
ON CONFLICT (id) DO NOTHING;

-- User C (PRO): ID d2b512ba-7711-4a11-b552-09f1d1982b70
INSERT INTO users (id, email, tier) 
VALUES ('d2b512ba-7711-4a11-b552-09f1d1982b70', 'user_c_pro@example.com', 'PRO')
ON CONFLICT (id) DO NOTHING;
