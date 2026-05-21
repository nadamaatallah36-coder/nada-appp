package com.codewithme.bridgesapp1.controller;

import com.codewithme.bridgesapp1.model.User;
import com.codewithme.bridgesapp1.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    private static final String SUPER_ADMIN_USERNAME = "admin";

    // GET all users (admin only)
    @GetMapping
    public List<User> getAll() {
        return userService.getAllUsers();
    }

    // GET one user
    @GetMapping("/{id}")
    public User getById(@PathVariable Long id) {
        return userService.getById(id);
    }

    // PUT update user
    @PutMapping("/{id}")
    public User update(@PathVariable Long id, @RequestBody User user) {
        User existing = userService.getById(id);
        if (SUPER_ADMIN_USERNAME.equals(existing.getUsername())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Ce compte ne peut pas être modifié"
            );
        }
        return userService.update(id, user);
    }

    // DELETE user
    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        User existing = userService.getById(id);
        if (SUPER_ADMIN_USERNAME.equals(existing.getUsername())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Ce compte ne peut pas être supprimé"
            );
        }
        userService.delete(id);
    }
}