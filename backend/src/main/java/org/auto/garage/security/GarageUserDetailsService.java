package org.auto.garage.security;

import org.auto.garage.entity.GarageUser;
import org.auto.garage.repository.GarageUserRepository;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GarageUserDetailsService implements UserDetailsService {

    private final GarageUserRepository garageUserRepository;

    public GarageUserDetailsService(GarageUserRepository garageUserRepository) {
        this.garageUserRepository = garageUserRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String username) {

        GarageUser garageUser = garageUserRepository.findByUsername(username)
                .orElseThrow(() ->
                        new UsernameNotFoundException("Invalid username or password"));

        if (!garageUser.isActive() || !garageUser.getGarage().isActive()) {
            throw new UsernameNotFoundException("User account is inactive");
        }

        return User.builder()
                .username(garageUser.getUsername())
                .password(garageUser.getPasswordHash())
                .roles(garageUser.getRole().name())
                .disabled(false)
                .build();
    }
}
