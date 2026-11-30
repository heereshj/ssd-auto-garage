
package org.auto.garage.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "garages")
@Getter
@Setter
@NoArgsConstructor
public class Garage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Garage name is required")
    @Column(nullable = false, length = 150)
    private String name;

    @Column(length = 20)
    private String phone;

    @Column(length = 150)
    private String email;

    @Column(length = 500)
    private String address;

    @Column(length = 20)
    private String gstin;

    @Column(length = 500)
    private String logoUrl;

    @Column(length = 500)
    private String invoiceFooter;

    @Column(nullable = false)
    private boolean active = true;
}
