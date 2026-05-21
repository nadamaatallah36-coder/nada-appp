package com.codewithme.bridgesapp1;

import com.codewithme.bridgesapp1.model.User;
import com.codewithme.bridgesapp1.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {

        // ── Admin ──────────────────────────────────────────────────────
        if (!userRepository.existsByEmail("admin@gmail.com")) {
            User admin = new User();
            admin.setEmail("admin@gmail.com");
            admin.setUsername("admin");
            admin.setPassword(passwordEncoder.encode("admin123"));
            admin.setRole("ADMIN");
            admin.setFullName("System Administrator");
            admin.setActive(true);
            userRepository.save(admin);
            System.out.println(" Default admin created!");
        }

        // ── Gestionnaire ───────────────────────────────────────────────
        if (!userRepository.existsByEmail("gestionnaire@gmail.com")) {
            User gestionnaire = new User();
            gestionnaire.setEmail("gestionnaire@gmail.com");
            gestionnaire.setUsername("gestionnaire");
            gestionnaire.setPassword(passwordEncoder.encode("gest123"));
            gestionnaire.setRole("GESTIONNAIRE");
            gestionnaire.setFullName("Default Gestionnaire");
            gestionnaire.setActive(true);
            userRepository.save(gestionnaire);
            System.out.println(" Default gestionnaire created!");
        }

        // ── Responsable Audit ──────────────────────────────────────────
        if (!userRepository.existsByEmail("audit@gmail.com")) {
            User audit = new User();
            audit.setEmail("audit@gmail.com");
            audit.setUsername("audit");
            audit.setPassword(passwordEncoder.encode("audit123"));
            audit.setRole("RESP_AUDIT");
            audit.setFullName("Responsable Audit");
            audit.setActive(true);
            userRepository.save(audit);
            System.out.println(" Default responsable audit created!");
        }

        // ── Second gestionnaire (for demo — shows isolation) ───────────
        if (!userRepository.existsByEmail("gestionnaire2@gmail.com")) {
            User gest2 = new User();
            gest2.setEmail("gestionnaire2@gmail.com");
            gest2.setUsername("gestionnaire2");
            gest2.setPassword(passwordEncoder.encode("gest456"));
            gest2.setRole("GESTIONNAIRE");
            gest2.setFullName("Ali Gestionnaire");
            gest2.setActive(true);
            userRepository.save(gest2);
            System.out.println(" Second gestionnaire created!");
        }
    }
}