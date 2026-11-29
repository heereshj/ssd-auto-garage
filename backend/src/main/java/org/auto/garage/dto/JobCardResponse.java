
package org.auto.garage.dto;

import org.auto.garage.entity.JobCardStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record JobCardResponse(
        Long id,
        String jobCardNumber,
        CustomerResponse customer,
        VehicleResponse vehicle,
        LocalDate serviceDate,
        LocalDate expectedDeliveryDate,
        Integer odometerReading,
        String complaint,
        String mechanicNotes,
        String serviceType,
        JobCardStatus status,
        List<JobCardServiceItemResponse> serviceItems,
        BigDecimal totalAmount
) {
}
