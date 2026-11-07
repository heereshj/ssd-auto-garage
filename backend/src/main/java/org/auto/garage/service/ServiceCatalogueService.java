package org.auto.garage.service;

import lombok.RequiredArgsConstructor;
import org.auto.garage.dto.ServiceCatalogueRequest;
import org.auto.garage.dto.ServiceCatalogueResponse;
import org.auto.garage.entity.Garage;
import org.auto.garage.entity.ServiceCatalogue;
import org.auto.garage.exception.ResourceNotFoundException;
import org.auto.garage.repository.ServiceCatalogueRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ServiceCatalogueService {

    private final ServiceCatalogueRepository serviceRepository;
    private final GarageService garageService;

    public ServiceCatalogueResponse create(
            Long garageId,
            ServiceCatalogueRequest request) {

        Garage garage = garageService.getEntityById(garageId);

        if (!garage.isActive()) {
            throw new IllegalArgumentException("Garage is inactive");
        }

        if (serviceRepository.existsByGarage_IdAndServiceNameIgnoreCase(
                garageId, request.serviceName().trim())) {
            throw new IllegalArgumentException(
                    "A service with this name already exists in this garage"
            );
        }

        ServiceCatalogue service = new ServiceCatalogue();
        service.setGarage(garage);

        applyRequest(service, request);

        return toResponse(serviceRepository.save(service));
    }

    @Transactional(readOnly = true)
    public List<ServiceCatalogueResponse> getAll(Long garageId) {
        garageService.getEntityById(garageId);

        return serviceRepository
                .findByGarage_IdOrderByServiceNameAsc(garageId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ServiceCatalogueResponse> getActive(Long garageId) {
        garageService.getEntityById(garageId);

        return serviceRepository
                .findByGarage_IdAndActiveTrueOrderByServiceNameAsc(garageId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public ServiceCatalogueResponse update(
            Long garageId,
            Long serviceId,
            ServiceCatalogueRequest request) {

        ServiceCatalogue service = findService(garageId, serviceId);

        boolean duplicate = serviceRepository
                .existsByGarage_IdAndServiceNameIgnoreCaseAndIdNot(
                        garageId,
                        request.serviceName().trim(),
                        serviceId
                );

        if (duplicate) {
            throw new IllegalArgumentException(
                    "A service with this name already exists in this garage"
            );
        }

        applyRequest(service, request);

        return toResponse(serviceRepository.save(service));
    }

    public ServiceCatalogueResponse updateActive(
            Long garageId,
            Long serviceId,
            boolean active) {

        ServiceCatalogue service = findService(garageId, serviceId);
        service.setActive(active);

        return toResponse(serviceRepository.save(service));
    }

    private ServiceCatalogue findService(Long garageId, Long serviceId) {
        return serviceRepository.findByIdAndGarage_Id(serviceId, garageId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Service not found with id: " + serviceId
                        )
                );
    }

    private void applyRequest(
            ServiceCatalogue service,
            ServiceCatalogueRequest request) {

        service.setServiceName(request.serviceName().trim());
        service.setCategory(request.category().trim());
        service.setDescription(request.description());
        service.setVehicleType(request.vehicleType());
        service.setPrice(request.price());
        service.setDurationMinutes(request.durationMinutes());
    }

    private ServiceCatalogueResponse toResponse(ServiceCatalogue service) {
        return new ServiceCatalogueResponse(
                service.getId(),
                service.getGarage().getId(),
                service.getGarage().getName(),
                service.getServiceName(),
                service.getCategory(),
                service.getDescription(),
                service.getVehicleType(),
                service.getPrice(),
                service.getDurationMinutes(),
                service.isActive()
        );
    }
}