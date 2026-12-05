package org.auto.garage.repository;

import org.auto.garage.entity.GarageUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface GarageUserRepository extends JpaRepository<GarageUser, Long> {

    Optional<GarageUser> findByUsername(String username);

    boolean existsByUsername(String username);
}
