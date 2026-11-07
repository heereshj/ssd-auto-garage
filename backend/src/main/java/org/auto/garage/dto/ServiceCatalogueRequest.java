package org.auto.garage.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.auto.garage.entity.VehicleApplicability;

import java.math.BigDecimal;

public record ServiceCatalogueRequest(

        @NotBlank(message = "Service name is required")
        String serviceName,

        @NotBlank(message = "Category is required")
        String category,

        String description,

        @NotNull(message = "Vehicle type is required")
        VehicleApplicability vehicleType,

        @NotNull(message = "Price is required")
        @DecimalMin(value = "0.00", message = "Price cannot be negative")
        BigDecimal price,

        @Positive(message = "Duration must be greater than zero")
        Integer durationMinutes
) {
}