package org.auto.garage.dto;

import lombok.Builder;
import lombok.Getter;
import org.auto.garage.entity.PaymentMethod;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Builder
public class PaymentResponse {

    private Long id;
    private BigDecimal amount;
    private PaymentMethod paymentMethod;
    private String transactionReference;
    private String notes;
    private LocalDateTime paymentDate;
}
