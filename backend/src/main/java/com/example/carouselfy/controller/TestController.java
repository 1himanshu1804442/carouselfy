package com.example.carouselfy.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/**
 * Controller to reset and seed the database for E2E tests.
 * Restricted to dev/test profiles so it cannot truncate data in production deployments.
 */
@RestController
@Profile({"dev", "test"})
@RequestMapping("/api/test")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
@Slf4j
public class TestController {

    private final JdbcTemplate jdbcTemplate;

    @PostMapping("/reset")
    @ResponseStatus(HttpStatus.OK)
    @Transactional
    public void resetDatabase() {
        log.info("Reset database request received. Truncating tables and reseeding test users...");

        // Truncate all tables in reverse order of foreign key dependencies or cascade
        jdbcTemplate.execute("TRUNCATE TABLE export_logs CASCADE");
        jdbcTemplate.execute("TRUNCATE TABLE slides CASCADE");
        jdbcTemplate.execute("TRUNCATE TABLE carousels CASCADE");
        jdbcTemplate.execute("TRUNCATE TABLE users CASCADE");

        // Seed default test users
        jdbcTemplate.update("INSERT INTO users (id, email, tier) VALUES ('c1a85b9b-8d6e-44d7-a50d-d41982b6e147', 'user_a_free@example.com', 'FREE')");
        jdbcTemplate.update("INSERT INTO users (id, email, tier) VALUES ('f8c3df5b-6f81-4b13-a5c8-89c7d1982b6f', 'user_b_free@example.com', 'FREE')");
        jdbcTemplate.update("INSERT INTO users (id, email, tier) VALUES ('d2b512ba-7711-4a11-b552-09f1d1982b70', 'user_c_pro@example.com', 'PRO')");

        log.info("Database reset and user seed completed successfully.");
    }
}
