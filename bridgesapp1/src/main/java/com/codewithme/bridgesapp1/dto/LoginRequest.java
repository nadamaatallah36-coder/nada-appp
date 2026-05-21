package com.codewithme.bridgesapp1.dto;

import lombok.Data;

@Data
public class LoginRequest {

    private String email;
    private String password;
    private String role;
}