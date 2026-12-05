
package org.auto.garage.service;

import lombok.RequiredArgsConstructor;
import org.auto.garage.dto.*;
import org.auto.garage.entity.*;
import org.auto.garage.repository.CustomerRepository;
import org.auto.garage.repository.JobCardRepository;
import org.auto.garage.repository.ServiceCatalogueRepository;
import org.auto.garage.repository.VehicleRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class JobCardService {

    // Temporary default garage for the SSD Auto MVP.
    // This will become the authenticated garage context in the multi-tenant version.
    private static final Long GARAGE_ID = 1L;

    private final JobCardRepository jobCardRepository;
    private final CustomerRepository customerRepository;
    private final VehicleRepository vehicleRepository;
    private final ServiceCatalogueRepository serviceCatalogueRepository;
    private final InvoiceService invoiceService;

    @Transactional(readOnly = true)
    public List<JobCardResponse> getAllJobCards() {

        return jobCardRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public JobCardResponse getJobCardById(Long id) {

        return convertToResponse(findJobCard(id));
    }

    @Transactional
    public JobCardResponse createJobCard(
            JobCardCreateRequest request) {

        Customer customer = customerRepository.findById(
                request.customerId()
        ).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Customer not found"
        ));

        Vehicle vehicle = vehicleRepository.findById(
                request.vehicleId()
        ).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Vehicle not found"
        ));

        if (!vehicle.getCustomer().getId().equals(customer.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected vehicle does not belong to the selected customer"
            );
        }

        if (request.expectedDeliveryDate() != null
                && request.serviceDate() != null
                && request.expectedDeliveryDate().isBefore(request.serviceDate())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expected delivery date cannot be before service date"
            );
        }

        JobCard jobCard = new JobCard();

        jobCard.setCustomer(customer);
        jobCard.setVehicle(vehicle);
        jobCard.setServiceDate(
                request.serviceDate() != null
                        ? request.serviceDate()
                        : LocalDate.now()
        );
        jobCard.setExpectedDeliveryDate(request.expectedDeliveryDate());
        jobCard.setOdometerReading(request.odometerReading());
        jobCard.setComplaint(request.complaint());
        jobCard.setMechanicNotes(request.mechanicNotes());
        jobCard.setStatus(JobCardStatus.OPEN);
        jobCard.setJobCardNumber(
                "JC-" + System.currentTimeMillis()
        );

        List<JobCardServiceItem> items = new ArrayList<>();

        for (JobCardServiceItemRequest itemRequest : request.serviceItems()) {

            ServiceCatalogue catalogueService =
                    serviceCatalogueRepository.findByIdAndGarage_Id(
                            itemRequest.serviceCatalogueId(),
                            GARAGE_ID
                    ).orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Service not found in this garage: "
                                    + itemRequest.serviceCatalogueId()
                    ));

            if (!catalogueService.isActive()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Inactive service cannot be added: "
                                + catalogueService.getServiceName()
                );
            }

            VehicleApplicability serviceVehicleType =
                    catalogueService.getVehicleType();

            VehicleApplicability actualVehicleType =
                    vehicle.getVehicleType();

            if (serviceVehicleType != VehicleApplicability.BOTH
                    && serviceVehicleType != actualVehicleType) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Service " + catalogueService.getServiceName()
                                + " is not applicable to vehicle type "
                                + actualVehicleType
                );
            }

            int quantity = itemRequest.quantity();

            BigDecimal unitPrice = catalogueService.getPrice()
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal lineTotal = unitPrice
                    .multiply(BigDecimal.valueOf(quantity))
                    .setScale(2, RoundingMode.HALF_UP);

            JobCardServiceItem item = new JobCardServiceItem();

            item.setJobCard(jobCard);
            item.setServiceCatalogue(catalogueService);
            item.setServiceName(catalogueService.getServiceName());
            item.setUnitPrice(unitPrice);
            item.setQuantity(quantity);
            item.setLineTotal(lineTotal);

            items.add(item);
        }

        jobCard.setServiceItems(items);

        // Legacy field retained temporarily for older frontend consumers.
        jobCard.setServiceType("CATALOGUE_SERVICES");

        JobCard savedJobCard = jobCardRepository.save(jobCard);

        return convertToResponse(savedJobCard);
    }


    @Transactional
    public JobCardResponse updateStatus(
            Long id,
            JobCardStatus newStatus) {

        JobCard jobCard = findJobCard(id);
        JobCardStatus currentStatus = jobCard.getStatus();

        if (currentStatus == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Current job card status is missing"
            );
        }

        if (newStatus == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "New job card status is required"
            );
        }

        boolean allowed = switch (currentStatus) {
            case OPEN ->
                    newStatus == JobCardStatus.IN_PROGRESS
                            || newStatus == JobCardStatus.CANCELLED;

            case IN_PROGRESS ->
                    newStatus == JobCardStatus.COMPLETED
                            || newStatus == JobCardStatus.CANCELLED;

            case COMPLETED ->
                    newStatus == JobCardStatus.DELIVERED;

            case DELIVERED, CANCELLED -> false;
        };

        if (!allowed) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid job card status transition: "
                            + currentStatus + " -> " + newStatus
            );
        }

        jobCard.setStatus(newStatus);

        return convertToResponse(jobCardRepository.save(jobCard));
    }

    @Transactional
    public void deleteJobCard(Long id) {

        if (!jobCardRepository.existsById(id)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Job card not found"
            );
        }

        jobCardRepository.deleteById(id);
    }

    private JobCard findJobCard(Long id) {

        return jobCardRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Job card not found"
                ));
    }

    private JobCardResponse convertToResponse(JobCard jobCard) {

        Customer customer = jobCard.getCustomer();
        Vehicle vehicle = jobCard.getVehicle();

        CustomerResponse customerResponse = new CustomerResponse(
                customer.getId(),
                customer.getName(),
                customer.getPhone(),
                customer.getEmail(),
                customer.getAddress()
        );

        VehicleResponse vehicleResponse = new VehicleResponse(
                vehicle.getId(),
                vehicle.getVehicleNumber(),
                vehicle.getModel(),
                vehicle.getVehicleType(),
                vehicle.getLastServiceDate(),
                vehicle.getNextServiceDate(),
                customer.getId(),
                customer.getName()
        );

        List<JobCardServiceItemResponse> itemResponses =
                jobCard.getServiceItems()
                        .stream()
                        .map(item -> new JobCardServiceItemResponse(
                                item.getId(),
                                item.getServiceCatalogue().getId(),
                                item.getServiceName(),
                                item.getServiceCatalogue().getCategory(),
                                item.getServiceCatalogue().getVehicleType(),
                                item.getQuantity(),
                                item.getUnitPrice(),
                                item.getLineTotal()
                        ))
                        .toList();

        BigDecimal totalAmount = itemResponses.stream()
                .map(JobCardServiceItemResponse::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        return new JobCardResponse(
                jobCard.getId(),
                jobCard.getJobCardNumber(),
                customerResponse,
                vehicleResponse,
                jobCard.getServiceDate(),
                jobCard.getExpectedDeliveryDate(),
                jobCard.getOdometerReading(),
                jobCard.getComplaint(),
                jobCard.getMechanicNotes(),
                jobCard.getServiceType(),
                jobCard.getStatus(),
                itemResponses,
                totalAmount
        );
    }
}
