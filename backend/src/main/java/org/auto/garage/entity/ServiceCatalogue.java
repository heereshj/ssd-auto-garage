package org.auto.garage.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(
        name = "service_catalogue",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_garage_service_name",
                        columnNames = {"garage_id", "service_name"}
                )
        },
        indexes = {
                @Index(name = "idx_service_garage", columnList = "garage_id"),
                @Index(name = "idx_service_active", columnList = "active")
        }
)
@Getter
@Setter
@NoArgsConstructor
public class ServiceCatalogue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "garage_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_service_catalogue_garage")
    )
    private Garage garage;

    @NotBlank(message = "Service name is required")
    @Column(name = "service_name", nullable = false, length = 150)
    private String serviceName;

    @NotBlank(message = "Service category is required")
    @Column(nullable = false, length = 100)
    private String category;

    @Column(length = 1000)
    private String description;

    @NotNull(message = "Vehicle applicability is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "vehicle_type", nullable = false, length = 30)
    private VehicleApplicability vehicleType;

    @NotNull(message = "Service price is required")
    @DecimalMin(value = "0.00", message = "Price cannot be negative")
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Positive(message = "Duration must be greater than zero")
    private Integer durationMinutes;

    @Column(nullable = false)
    private boolean active = true;
}