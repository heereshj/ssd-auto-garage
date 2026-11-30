package org.auto.garage.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.auto.garage.common.ApiResponse;
import org.auto.garage.dto.GarageRequest;
import org.auto.garage.dto.GarageResponse;
import org.auto.garage.service.GarageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/garages")
@RequiredArgsConstructor
public class GarageController {

    private final GarageService garageService;

    @PostMapping
    public ResponseEntity<ApiResponse<GarageResponse>> create(
            @Valid @RequestBody GarageRequest request) {

        GarageResponse response = garageService.create(request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Garage created successfully",
                        response
                ));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<GarageResponse>>> getAll() {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Garages fetched successfully",
                        garageService.getAll()
                )
        );
    }
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<GarageResponse>> update(
            @PathVariable Long id,
            @Valid @RequestBody GarageRequest request) {

        GarageResponse response = garageService.update(id, request);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Garage profile updated successfully",
                        response
                )
        );
    }
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<GarageResponse>> getById(
            @PathVariable Long id) {

        GarageResponse response = garageService.getGarageById(id);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Garage fetched successfully",
                        response
                )
        );
    }
}