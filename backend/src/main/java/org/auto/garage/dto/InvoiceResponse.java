
package org.auto.garage.dto;

import lombok.Builder;
import lombok.Getter;
import org.auto.garage.entity.InvoiceStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Getter
@Builder
public class InvoiceResponse {

    private Long id;
    private String invoiceNumber;

    private Long garageId;
    private String garageName;
    private String garagePhone;
    private String garageEmail;
    private String garageAddress;
    private String garageGstin;
    private String garageLogoUrl;
    private String garageInvoiceFooter;

    private Long jobCardId;
    private String jobCardNumber;

    private String vehicleNumber;
    private String vehicleModel;
    private String vehicleType;

    private Long customerId;
    private String customerName;
    private String customerPhone;
    private String customerEmail;
    private String customerAddress;

    private LocalDate invoiceDate;
    private LocalDate dueDate;

    private BigDecimal subtotal;
    private BigDecimal discountAmount;
    private BigDecimal taxPercentage;
    private BigDecimal taxAmount;
    private BigDecimal totalAmount;

    private BigDecimal amountPaid;
    private BigDecimal balanceAmount;

    private InvoiceStatus status;
    private String notes;

    private List<InvoiceItemResponse> items;
    private List<PaymentResponse> payments;
}
