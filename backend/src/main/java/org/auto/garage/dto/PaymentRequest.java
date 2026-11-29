package org.auto.garage.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.auto.garage.entity.PaymentMethod;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
public class PaymentRequest {

    @NotNull(message = "Payment amount is required")
    @DecimalMin(value = "0.01", message = "Payment must be greater than zero")
    @Digits(integer = 10, fraction = 2, message = "Payment can have at most 2 decimal places")
    private BigDecimal amount;

    @NotNull(message = "Payment method is required")
    private PaymentMethod paymentMethod;

    @Size(max = 150, message = "Transaction reference cannot exceed 150 characters")
    private String transactionReference;

    @Size(max = 500, message = "Notes cannot exceed 500 characters")
    private String notes;
}
