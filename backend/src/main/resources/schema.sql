-- =========================================================================
-- DATABASE INITIALIZATION SCHEMA - CAROUSELFY PoC
-- =========================================================================
DROP TABLE IF EXISTS export_logs CASCADE;
DROP TABLE IF EXISTS slides CASCADE;
DROP TABLE IF EXISTS carousels CASCADE;
DROP TABLE IF EXISTS users CASCADE;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. USERS TABLE
CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    tier VARCHAR(50) NOT NULL CHECK (tier IN ('FREE', 'PRO')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. CAROUSELS TABLE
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

-- 3. SLIDES TABLE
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

-- 4. EXPORT LOGS TABLE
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
-- User A (FREE)
INSERT INTO users (id, email, tier) 
VALUES ('c1a85b9b-8d6e-44d7-a50d-d41982b6e147', 'user_a_free@example.com', 'FREE')
ON CONFLICT (id) DO NOTHING;

-- User B (FREE)
INSERT INTO users (id, email, tier) 
VALUES ('f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f', 'user_b_free@example.com', 'FREE')
ON CONFLICT (id) DO NOTHING;

-- User C (PRO)
INSERT INTO users (id, email, tier) 
VALUES ('d2b512ba-7711-4a11-b552-09f1d1982b70', 'user_c_pro@example.com', 'PRO')
ON CONFLICT (id) DO NOTHING;
