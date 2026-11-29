package org.auto.garage.repository;

import org.auto.garage.entity.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {

    Optional<Invoice> findByInvoiceNumber(String invoiceNumber);

    Optional<Invoice> findByJobCardId(Long jobCardId);

    List<Invoice> findByGarageIdOrderByInvoiceDateDesc(Long garageId);

    List<Invoice> findByCustomerIdOrderByInvoiceDateDesc(Long customerId);

    boolean existsByJobCardId(Long jobCardId);
}
