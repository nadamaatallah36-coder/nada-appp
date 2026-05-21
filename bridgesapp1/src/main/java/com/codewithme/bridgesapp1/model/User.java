package com.codewithme.bridgesapp1.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Username for login
    private String username;

    // Encrypted password
    private String password;

    // Role: GESTIONNAIRE / ADMIN / CONTROLEUR
    private String role;

    // Full name
    private String fullName;

    // Email
    private String email;

    // Account active or not
    private Boolean active = true;
}