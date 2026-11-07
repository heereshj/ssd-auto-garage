package org.auto.garage.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.auto.garage.common.ApiResponse;
import org.auto.garage.dto.ServiceCatalogueRequest;
import org.auto.garage.dto.ServiceCatalogueResponse;
import org.auto.garage.service.ServiceCatalogueService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/garages/{garageId}/services")
@RequiredArgsConstructor
public class ServiceCatalogueController {

    private final ServiceCatalogueService serviceCatalogueService;

    @PostMapping
    public ResponseEntity<ApiResponse<ServiceCatalogueResponse>> create(
            @PathVariable Long garageId,
            @Valid @RequestBody ServiceCatalogueRequest request) {

        ServiceCatalogueResponse response =
                serviceCatalogueService.create(garageId, request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Service created successfully",
                        response
                ));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ServiceCatalogueResponse>>> getAll(
            @PathVariable Long garageId) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Services fetched successfully",
                        serviceCatalogueService.getAll(garageId)
                )
        );
    }

    @GetMapping("/active")
    public ResponseEntity<ApiResponse<List<ServiceCatalogueResponse>>> getActive(
            @PathVariable Long garageId) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Active services fetched successfully",
                        serviceCatalogueService.getActive(garageId)
                )
        );
    }

    @PutMapping("/{serviceId}")
    public ResponseEntity<ApiResponse<ServiceCatalogueResponse>> update(
            @PathVariable Long garageId,
            @PathVariable Long serviceId,
            @Valid @RequestBody ServiceCatalogueRequest request) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Service updated successfully",
                        serviceCatalogueService.update(
                                garageId, serviceId, request
                        )
                )
        );
    }

    @PatchMapping("/{serviceId}/active")
    public ResponseEntity<ApiResponse<ServiceCatalogueResponse>> updateActive(
            @PathVariable Long garageId,
            @PathVariable Long serviceId,
            @RequestParam boolean active) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Service status updated successfully",
                        serviceCatalogueService.updateActive(
                                garageId, serviceId, active
                        )
                )
        );
    }
}