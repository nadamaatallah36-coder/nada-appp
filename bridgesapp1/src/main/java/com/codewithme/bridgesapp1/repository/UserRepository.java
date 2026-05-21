package com.codewithme.bridgesapp1.repository;

import com.codewithme.bridgesapp1.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    
    Optional<User> findByEmail(String email);

    // Check if email already exists
    Boolean existsByEmail(String email);
}