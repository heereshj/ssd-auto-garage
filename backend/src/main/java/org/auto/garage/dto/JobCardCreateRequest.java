
package org.auto.garage.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Positive;

import java.time.LocalDate;
import java.util.List;

public record JobCardCreateRequest(

        @NotNull(message = "Customer ID is required")
        @Positive(message = "Customer ID must be positive")
        Long customerId,

        @NotNull(message = "Vehicle ID is required")
        @Positive(message = "Vehicle ID must be positive")
        Long vehicleId,

        LocalDate serviceDate,

        LocalDate expectedDeliveryDate,

        @Positive(message = "Odometer reading must be positive")
        Integer odometerReading,

        String complaint,

        String mechanicNotes,

        @NotEmpty(message = "At least one service must be selected")
        List<@Valid JobCardServiceItemRequest> serviceItems

) {
}
