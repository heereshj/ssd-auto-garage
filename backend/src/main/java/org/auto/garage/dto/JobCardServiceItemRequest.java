
package org.auto.garage.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record JobCardServiceItemRequest(

        @NotNull(message = "Service catalogue ID is required")
        @Positive(message = "Service catalogue ID must be positive")
        Long serviceCatalogueId,

        @NotNull(message = "Quantity is required")
        @Positive(message = "Quantity must be greater than zero")
        Integer quantity

) {
}
