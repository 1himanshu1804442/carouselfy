package com.example.carouselfy.entity;

import jakarta.persistence.*;
import lombok.*;
import java.util.UUID;

/**
 * Entity representing a User in the system.
 */
@Entity
@Table(name = "users")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String tier; // FREE or PRO
}
