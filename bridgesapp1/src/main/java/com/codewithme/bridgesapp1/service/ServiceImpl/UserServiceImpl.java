package com.codewithme.bridgesapp1.service.ServiceImpl;

import com.codewithme.bridgesapp1.model.User;
import com.codewithme.bridgesapp1.repository.UserRepository;
import com.codewithme.bridgesapp1.security.JwtUtil;
import com.codewithme.bridgesapp1.service.EmailService;
import com.codewithme.bridgesapp1.service.UserService;

import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final EmailService emailService;

    @Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl;


    @Override
    public User register(User user) {
        if (userRepository.existsByEmail(user.getEmail())) {
            throw new RuntimeException("Email already exists");
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));

        if (user.getRole() == null) {
            user.setRole("GESTIONNAIRE");
        }
        List <String> allowedRoles = List.of(
                "ADMIN",
                "GESTIONNAIRE",
                "RESP_AUDIT"
        );
        if (!allowedRoles.contains(
                user.getRole().toUpperCase()
        )){
            throw new RuntimeException(
                    "invalid role "
            );
        }
        return userRepository.save(user);
    }

    @Override
    public String login(String email, String password, String role) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!user.getActive()) {
            throw new RuntimeException("Account is disabled");
        }

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new RuntimeException("Invalid password");
        }

        if (!user.getRole().equalsIgnoreCase(role)) {
            throw new RuntimeException("Invalid role");
        }

        return jwtUtil.generateToken(user.getEmail(), user.getRole());
    }

    private static final String SUPER_ADMIN_USERNAME = "admin";

    @Override
    public List<User> getAllUsers() {
        return userRepository.findAll()
                .stream()
                .filter(u -> !SUPER_ADMIN_USERNAME.equals(u.getUsername()))
                .toList();
    }

    @Override
    public User getById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    @Override
    public User update(Long id, User updatedUser) {
        User user = getById(id);
        user.setFullName(updatedUser.getFullName());
        user.setEmail(updatedUser.getEmail());
        user.setRole(updatedUser.getRole());
        user.setActive(updatedUser.getActive());
        return userRepository.save(user);
    }

    @Override
    public void delete(Long id) {
        userRepository.deleteById(id);
    }

    @Override
    public void changePassword(String email, String oldPassword, String newPassword) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!passwordEncoder.matches(oldPassword, user.getPassword())) {
            throw new RuntimeException("Old password is incorrect");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }


    @Override
    public void sendPasswordResetEmail(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        String resetLink = frontendUrl + "/reset-password?email=" + email;

        String subject = "Réinitialisation de votre mot de passe — FraudGuard";

        String content = """
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px">
              <div style="text-align:center;margin-bottom:24px">
                <div style="width:56px;height:56px;border-radius:14px;background:#1A56DB;display:inline-flex;align-items:center;justify-content:center;margin-bottom:12px">
                  <span style="color:white;font-size:24px">🛡️</span>
                </div>
                <h2 style="color:#0F172A;margin:0;font-size:20px">FraudGuard</h2>
                <p style="color:#64748B;font-size:12px;margin:4px 0 0">BY BRIDGES — Détection de Fraude</p>
              </div>
              <hr style="border:none;border-top:1px solid #E2E8F0;margin:0 0 24px"/>
              <h3 style="color:#0F172A;font-size:18px;margin:0 0 12px">Réinitialisation de mot de passe</h3>
              <p style="color:#64748B;font-size:14px;line-height:1.6;margin:0 0 24px">
                Vous avez demandé à réinitialiser votre mot de passe.<br/>
                Cliquez sur le bouton ci-dessous pour créer un nouveau mot de passe.<br/>
                Ce lien est valable pendant <strong>30 minutes</strong>.
              </p>
              <div style="text-align:center;margin:0 0 24px">
                <a href="%s"
                   style="display:inline-block;padding:13px 32px;background:#1A56DB;color:#fff;text-decoration:none;border-radius:10px;font-size:15px;font-weight:600">
                  Réinitialiser mon mot de passe →
                </a>
              </div>
              <p style="color:#94A3B8;font-size:12px;line-height:1.6;margin:0">
                Si vous n'avez pas demandé cette réinitialisation, ignorez cet email.<br/>
                Votre mot de passe actuel reste inchangé.
              </p>
              <hr style="border:none;border-top:1px solid #E2E8F0;margin:24px 0 12px"/>
              <p style="color:#CBD5E1;font-size:11px;text-align:center;margin:0">
                © 2026 Bridges Assurance — Tous droits réservés
              </p>
            </div>
        """.formatted(resetLink);

        emailService.sendEmail(email, subject, content);
    }

    @Override
    public void resetPassword(String email, String newPassword) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }
}