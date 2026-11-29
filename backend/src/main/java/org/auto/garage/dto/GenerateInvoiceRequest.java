package org.auto.garage.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
public class GenerateInvoiceRequest {

    private LocalDate dueDate;

    @DecimalMin(value = "0.00", message = "Discount cannot be negative")
    @Digits(integer = 10, fraction = 2, message = "Discount can have at most 2 decimal places")
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @DecimalMin(value = "0.00", message = "Tax percentage cannot be negative")
    @DecimalMax(value = "100.00", message = "Tax percentage cannot exceed 100")
    @Digits(integer = 3, fraction = 2, message = "Tax percentage can have at most 2 decimal places")
    private BigDecimal taxPercentage = BigDecimal.ZERO;

    private String notes;
}
