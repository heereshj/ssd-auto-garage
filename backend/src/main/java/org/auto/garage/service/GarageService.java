
package org.auto.garage.service;

import lombok.RequiredArgsConstructor;
import org.auto.garage.dto.GarageRequest;
import org.auto.garage.dto.GarageResponse;
import org.auto.garage.entity.Garage;
import org.auto.garage.exception.ResourceNotFoundException;
import org.auto.garage.repository.GarageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class GarageService {

    private final GarageRepository garageRepository;

    public GarageResponse create(GarageRequest request) {
        Garage garage = new Garage();

        garage.setName(request.name().trim());
        garage.setPhone(request.phone());
        garage.setEmail(request.email());
        garage.setAddress(request.address());
        garage.setGstin(request.gstin());
        garage.setLogoUrl(request.logoUrl());
        garage.setInvoiceFooter(request.invoiceFooter());

        return toResponse(garageRepository.save(garage));
    }

    @Transactional(readOnly = true)
    public List<GarageResponse> getAll() {
        return garageRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }
    public GarageResponse update(Long id, GarageRequest request) {
        Garage garage = getEntityById(id);

        garage.setName(request.name().trim());
        garage.setPhone(request.phone());
        garage.setEmail(request.email());
        garage.setAddress(request.address());
        garage.setGstin(request.gstin());
        garage.setLogoUrl(request.logoUrl());
        garage.setInvoiceFooter(request.invoiceFooter());

        return toResponse(garageRepository.save(garage));
    }

    @Transactional(readOnly = true)
    public GarageResponse getGarageById(Long id) {
        Garage garage = getEntityById(id);
        return toResponse(garage);
    }
    @Transactional(readOnly = true)
    public Garage getEntityById(Long id) {
        return garageRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Garage not found with id: " + id
                        )
                );
    }

    private GarageResponse toResponse(Garage garage) {
        return new GarageResponse(
                garage.getId(),
                garage.getName(),
                garage.getPhone(),
                garage.getEmail(),
                garage.getAddress(),
                garage.getGstin(),
                garage.getLogoUrl(),
                garage.getInvoiceFooter(),
                garage.isActive()
        );
    }
}
