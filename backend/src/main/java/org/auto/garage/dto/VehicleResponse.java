
package org.auto.garage.dto;

import org.auto.garage.entity.VehicleApplicability;

import java.time.LocalDate;

public record VehicleResponse(
        Long id,
        String vehicleNumber,
        String model,
        VehicleApplicability vehicleType,
        LocalDate lastServiceDate,
        LocalDate nextServiceDate,
        Long customerId,
        String customerName
) {
}
