package org.auto.garage.dto;

import org.auto.garage.entity.VehicleApplicability;

import java.math.BigDecimal;

public record ServiceCatalogueResponse(
        Long id,
        Long garageId,
        String garageName,
        String serviceName,
        String category,
        String description,
        VehicleApplicability vehicleType,
        BigDecimal price,
        Integer durationMinutes,
        boolean active
) {
}