package com.codewithme.bridgesapp1.service;

import com.codewithme.bridgesapp1.model.User;
import java.util.List;

public interface UserService {

    User register(User user);

    String login(String email, String password, String role);
    
    List<User> getAllUsers();

    User getById(Long id);

    User update(Long id, User updatedUser);

    void delete(Long id);

    void changePassword(String email , String oldPassword, String newPassword);

    void sendPasswordResetEmail(String email);

    void resetPassword(String email, String newPassword);
}