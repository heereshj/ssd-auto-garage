
package org.auto.garage.dto;

import org.auto.garage.entity.VehicleApplicability;

import java.math.BigDecimal;

public record JobCardServiceItemResponse(

        Long id,

        Long serviceCatalogueId,

        String serviceName,

        String category,

        VehicleApplicability vehicleType,

        Integer quantity,

        BigDecimal unitPrice,

        BigDecimal lineTotal

) {
}
