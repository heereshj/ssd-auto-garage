package org.auto.garage.config;

import org.auto.garage.entity.Garage;
import org.auto.garage.entity.GarageUser;
import org.auto.garage.entity.UserRole;
import org.auto.garage.repository.GarageRepository;
import org.auto.garage.repository.GarageUserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

@Configuration
public class AdminBootstrap {

    @Bean
    CommandLineRunner createInitialAdmin(
            GarageUserRepository userRepository,
            GarageRepository garageRepository,
            PasswordEncoder passwordEncoder,
            @Value("${ADMIN_USERNAME:}") String username,
            @Value("${ADMIN_EMAIL:}") String email,
            @Value("${ADMIN_PASSWORD:}") String password,
            @Value("${ADMIN_GARAGE_ID:}") String garageId) {

        return args -> createAdmin(
                userRepository,
                garageRepository,
                passwordEncoder,
                username,
                email,
                password,
                garageId
        );
    }

    @Transactional
    public void createAdmin(
            GarageUserRepository userRepository,
            GarageRepository garageRepository,
            PasswordEncoder passwordEncoder,
            String username,
            String email,
            String password,
            String garageId) {

        if (username.isBlank() || password.isBlank() || garageId.isBlank()) {
            System.out.println("Admin bootstrap skipped: credentials not configured.");
            return;
        }

        if (userRepository.existsByUsername(username)) {
            System.out.println("Initial admin already exists. No changes made.");
            return;
        }

        Long id = Long.valueOf(garageId);
        Garage garage = garageRepository.findById(id)
                .orElseThrow(() -> new IllegalStateException(
                        "Admin bootstrap failed: garage not found: " + id));

        if (!garage.isActive()) {
            throw new IllegalStateException("Admin bootstrap failed: garage is inactive.");
        }

        GarageUser admin = new GarageUser();
        admin.setUsername(username);
        admin.setEmail(email.isBlank() ? null : email);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRole(UserRole.ADMIN);
        admin.setGarage(garage);
        admin.setActive(true);

        userRepository.save(admin);

        System.out.println("Initial admin account created successfully.");
    }
}
