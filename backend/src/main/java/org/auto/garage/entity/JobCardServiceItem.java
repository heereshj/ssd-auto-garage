
package org.auto.garage.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(
        name = "job_card_service_items",
        indexes = {
                @Index(name = "idx_job_card_item_job", columnList = "job_card_id"),
                @Index(name = "idx_job_card_item_catalogue", columnList = "service_catalogue_id")
        }
)
@Getter
@Setter
@NoArgsConstructor
public class JobCardServiceItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "job_card_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_job_card_service_item_job")
    )
    private JobCard jobCard;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "service_catalogue_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_job_card_service_item_catalogue")
    )
    private ServiceCatalogue serviceCatalogue;

    @Column(nullable = false, length = 150)
    private String serviceName;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice;

    @Column(nullable = false)
    private Integer quantity;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal lineTotal;
}
