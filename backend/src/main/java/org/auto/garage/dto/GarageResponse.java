
package org.auto.garage.dto;

public record GarageResponse(
        Long id,
        String name,
        String phone,
        String email,
        String address,
        String gstin,
        String logoUrl,
        String invoiceFooter,
        boolean active
) {
}
