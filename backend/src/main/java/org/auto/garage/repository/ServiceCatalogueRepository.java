package org.auto.garage.repository;

import org.auto.garage.entity.ServiceCatalogue;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ServiceCatalogueRepository
        extends JpaRepository<ServiceCatalogue, Long> {

    List<ServiceCatalogue> findByGarage_IdOrderByServiceNameAsc(Long garageId);

    List<ServiceCatalogue> findByGarage_IdAndActiveTrueOrderByServiceNameAsc(
            Long garageId
    );

    Optional<ServiceCatalogue> findByIdAndGarage_Id(
            Long serviceId,
            Long garageId
    );

    boolean existsByGarage_IdAndServiceNameIgnoreCase(
            Long garageId,
            String serviceName
    );

    boolean existsByGarage_IdAndServiceNameIgnoreCaseAndIdNot(
            Long garageId,
            String serviceName,
            Long serviceId
    );
}