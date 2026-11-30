
package org.auto.garage.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record GarageRequest(

        @NotBlank(message = "Garage name is required")
        String name,

        String phone,

        @Email(message = "Email must be valid")
        String email,

        String address,

        String gstin,

        String logoUrl,

        String invoiceFooter

) {
}
