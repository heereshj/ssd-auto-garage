package org.auto.garage.service;

import lombok.RequiredArgsConstructor;
import org.auto.garage.dto.*;
import org.auto.garage.entity.*;
import org.auto.garage.exception.ResourceNotFoundException;
import org.auto.garage.repository.InvoiceRepository;
import org.auto.garage.repository.JobCardRepository;
import org.auto.garage.repository.PaymentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.List;

@Service
@RequiredArgsConstructor
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final JobCardRepository jobCardRepository;
    private final PaymentRepository paymentRepository;

    @Transactional
    public InvoiceResponse generateInvoice(
            Long jobCardId,
            GenerateInvoiceRequest request) {

        JobCard jobCard = jobCardRepository.findById(jobCardId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Job card not found with ID: " + jobCardId
                        ));

        if (jobCard.getStatus() != JobCardStatus.COMPLETED
                && jobCard.getStatus() != JobCardStatus.DELIVERED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invoice can only be generated for completed or delivered job cards"
            );
        }

        if (invoiceRepository.existsByJobCardId(jobCardId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An invoice already exists for this job card"
            );
        }

        if (jobCard.getServiceItems() == null
                || jobCard.getServiceItems().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot generate invoice without service items"
            );
        }

        BigDecimal discount = request.getDiscountAmount() == null
                ? BigDecimal.ZERO
                : request.getDiscountAmount();

        BigDecimal taxPercentage = request.getTaxPercentage() == null
                ? BigDecimal.ZERO
                : request.getTaxPercentage();

        if (discount.compareTo(BigDecimal.ZERO) < 0
                || taxPercentage.compareTo(BigDecimal.ZERO) < 0
                || taxPercentage.compareTo(new BigDecimal("100")) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid discount or tax percentage"
            );
        }

        ServiceCatalogue firstService =
                jobCard.getServiceItems().get(0).getServiceCatalogue();

        Long garageId = firstService.getGarage().getId();
        BigDecimal subtotal = BigDecimal.ZERO;

        for (JobCardServiceItem serviceItem : jobCard.getServiceItems()) {

            if (!serviceItem.getServiceCatalogue().getGarage()
                    .getId().equals(garageId)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "All job card services must belong to the same garage"
                );
            }

            subtotal = subtotal.add(serviceItem.getLineTotal());
        }

        subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);

        if (discount.compareTo(subtotal) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Discount cannot exceed invoice subtotal"
            );
        }

        BigDecimal taxableAmount = subtotal.subtract(discount);

        BigDecimal taxAmount = taxableAmount
                .multiply(taxPercentage)
                .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);

        BigDecimal totalAmount = taxableAmount.add(taxAmount)
                .setScale(2, RoundingMode.HALF_UP);

        Invoice invoice = new Invoice();

        invoice.setInvoiceNumber(
                "INV-" + LocalDate.now().toString().replace("-", "")
                        + "-" + UUID.randomUUID().toString()
                        .substring(0, 8).toUpperCase()
        );

        invoice.setGarage(firstService.getGarage());
        invoice.setJobCard(jobCard);
        invoice.setCustomer(jobCard.getCustomer());
        invoice.setInvoiceDate(LocalDate.now());
        invoice.setDueDate(request.getDueDate());
        invoice.setSubtotal(subtotal);
        invoice.setDiscountAmount(discount);
        invoice.setTaxPercentage(taxPercentage);
        invoice.setTaxAmount(taxAmount);
        invoice.setTotalAmount(totalAmount);
        invoice.setAmountPaid(BigDecimal.ZERO);
        invoice.setBalanceAmount(totalAmount);
        invoice.setStatus(InvoiceStatus.UNPAID);
        invoice.setNotes(request.getNotes());

        for (JobCardServiceItem serviceItem : jobCard.getServiceItems()) {
            InvoiceItem invoiceItem = new InvoiceItem();
            invoiceItem.setInvoice(invoice);
            invoiceItem.setServiceName(serviceItem.getServiceName());
            invoiceItem.setUnitPrice(serviceItem.getUnitPrice());
            invoiceItem.setQuantity(serviceItem.getQuantity());
            invoiceItem.setLineTotal(serviceItem.getLineTotal());

            invoice.getItems().add(invoiceItem);
        }

        Invoice savedInvoice = invoiceRepository.save(invoice);

        return mapToResponse(savedInvoice);
    }

    @Transactional
    public InvoiceResponse recordPayment(
            Long invoiceId,
            PaymentRequest request) {

        Invoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Invoice not found with ID: " + invoiceId
                        ));

        BigDecimal paymentAmount = request.getAmount();

        if (paymentAmount == null
                || paymentAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment amount must be greater than zero"
            );
        }

        if (paymentAmount.compareTo(invoice.getBalanceAmount()) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment cannot exceed the outstanding balance"
            );
        }

        Payment payment = new Payment();
        payment.setInvoice(invoice);
        payment.setAmount(paymentAmount);
        payment.setPaymentMethod(request.getPaymentMethod());
        payment.setTransactionReference(request.getTransactionReference());
        payment.setNotes(request.getNotes());
        payment.setPaymentDate(LocalDateTime.now());

        Payment savedPayment = paymentRepository.save(payment);
        invoice.getPayments().add(savedPayment);

        BigDecimal amountPaid = invoice.getAmountPaid().add(paymentAmount);
        BigDecimal balanceAmount = invoice.getTotalAmount().subtract(amountPaid);

        invoice.setAmountPaid(amountPaid);
        invoice.setBalanceAmount(balanceAmount);

        if (balanceAmount.compareTo(BigDecimal.ZERO) == 0) {
            invoice.setStatus(InvoiceStatus.PAID);
        } else {
            invoice.setStatus(InvoiceStatus.PARTIALLY_PAID);
        }

        Invoice updatedInvoice = invoiceRepository.save(invoice);

        return mapToResponse(updatedInvoice);
    }

    @Transactional(readOnly = true)
    public InvoiceResponse getInvoiceById(Long invoiceId) {

        Invoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Invoice not found with ID: " + invoiceId
                        ));

        return mapToResponse(invoice);
    }

    private InvoiceResponse mapToResponse(Invoice invoice) {

        return InvoiceResponse.builder()
                .id(invoice.getId())
                .invoiceNumber(invoice.getInvoiceNumber())

                .garageId(invoice.getGarage().getId())
                .garageName(invoice.getGarage().getName())
                .garagePhone(invoice.getGarage().getPhone())
                .garageEmail(invoice.getGarage().getEmail())
                .garageAddress(invoice.getGarage().getAddress())
                .garageGstin(invoice.getGarage().getGstin())
                .garageLogoUrl(invoice.getGarage().getLogoUrl())
                .garageInvoiceFooter(invoice.getGarage().getInvoiceFooter())

                .jobCardId(invoice.getJobCard().getId())
                .jobCardNumber(invoice.getJobCard().getJobCardNumber())
.vehicleNumber(invoice.getJobCard().getVehicle().getVehicleNumber())
.vehicleModel(invoice.getJobCard().getVehicle().getModel())
.vehicleType(invoice.getJobCard().getVehicle().getVehicleType().name())

                .customerId(invoice.getCustomer().getId())
                .customerName(invoice.getCustomer().getName())
                .customerPhone(invoice.getCustomer().getPhone())
                .customerEmail(invoice.getCustomer().getEmail())
                .customerAddress(invoice.getCustomer().getAddress())

                .invoiceDate(invoice.getInvoiceDate())
                .dueDate(invoice.getDueDate())

                .subtotal(invoice.getSubtotal())
                .discountAmount(invoice.getDiscountAmount())
                .taxPercentage(invoice.getTaxPercentage())
                .taxAmount(invoice.getTaxAmount())
                .totalAmount(invoice.getTotalAmount())

                .amountPaid(invoice.getAmountPaid())
                .balanceAmount(invoice.getBalanceAmount())

                .status(invoice.getStatus())
                .notes(invoice.getNotes())

                .items(invoice.getItems().stream()
                        .map(item -> InvoiceItemResponse.builder()
                                .id(item.getId())
                                .serviceName(item.getServiceName())
                                .description(item.getDescription())
                                .unitPrice(item.getUnitPrice())
                                .quantity(item.getQuantity())
                                .lineTotal(item.getLineTotal())
                                .build())
                        .collect(Collectors.toList()))

                .payments(invoice.getPayments().stream()
                        .map(payment -> PaymentResponse.builder()
                                .id(payment.getId())
                                .amount(payment.getAmount())
                                .paymentMethod(payment.getPaymentMethod())
                                .transactionReference(payment.getTransactionReference())
                                .notes(payment.getNotes())
                                .paymentDate(payment.getPaymentDate())
                                .build())
                        .collect(Collectors.toList()))

                .build();
    }

@Transactional(readOnly = true)
public List<InvoiceResponse> getAllInvoices(Long garageId) {

    return invoiceRepository
            .findByGarageIdOrderByInvoiceDateDesc(garageId)
            .stream()
            .map(this::mapToResponse)
            .collect(Collectors.toList());
}
}
