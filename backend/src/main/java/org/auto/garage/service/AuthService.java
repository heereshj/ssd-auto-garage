package org.auto.garage.service;

import org.auto.garage.dto.auth.LoginRequest;
import org.auto.garage.dto.auth.LoginResponse;
import org.auto.garage.entity.GarageUser;
import org.auto.garage.repository.GarageUserRepository;
import org.auto.garage.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final GarageUserRepository garageUserRepository;
    private final JwtService jwtService;

    public AuthService(
            AuthenticationManager authenticationManager,
            GarageUserRepository garageUserRepository,
            JwtService jwtService) {
        this.authenticationManager = authenticationManager;
        this.garageUserRepository = garageUserRepository;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getUsername(),
                        request.getPassword()
                )
        );

        GarageUser garageUser = garageUserRepository
                .findByUsername(request.getUsername())
                .orElseThrow(() -> new IllegalArgumentException("Invalid credentials"));

        String token = jwtService.generateToken(garageUser.getUsername());

        LoginResponse.UserInfo userInfo = new LoginResponse.UserInfo(
                garageUser.getId(),
                garageUser.getUsername(),
                garageUser.getEmail(),
                garageUser.getRole().name(),
                garageUser.getGarage().getId(),
                garageUser.getGarage().getName()
        );

        return new LoginResponse(token, userInfo);
    }
}
