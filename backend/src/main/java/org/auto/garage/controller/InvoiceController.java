package org.auto.garage.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.auto.garage.dto.GenerateInvoiceRequest;
import org.auto.garage.dto.InvoiceResponse;
import org.auto.garage.dto.PaymentRequest;
import org.auto.garage.service.InvoiceService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/invoices")
@RequiredArgsConstructor
public class InvoiceController {

    private final InvoiceService invoiceService;

    @PostMapping("/job-card/{jobCardId}")
    public ResponseEntity<InvoiceResponse> generateInvoice(
            @PathVariable Long jobCardId,
            @Valid @RequestBody GenerateInvoiceRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(invoiceService.generateInvoice(jobCardId, request));
    }

    @GetMapping("/{id}")
    public ResponseEntity<InvoiceResponse> getInvoiceById(
            @PathVariable Long id) {

        return ResponseEntity.ok(invoiceService.getInvoiceById(id));
    }

    @GetMapping
    public ResponseEntity<List<InvoiceResponse>> getAllInvoices(
            @RequestParam Long garageId) {

        return ResponseEntity.ok(invoiceService.getAllInvoices(garageId));
    }

    @PostMapping("/{id}/payments")
    public ResponseEntity<InvoiceResponse> recordPayment(
            @PathVariable Long id,
            @Valid @RequestBody PaymentRequest request) {

        return ResponseEntity.ok(invoiceService.recordPayment(id, request));
    }
}