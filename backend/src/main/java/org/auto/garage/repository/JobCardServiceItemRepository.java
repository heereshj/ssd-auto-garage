
package org.auto.garage.repository;

import org.auto.garage.entity.JobCardServiceItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JobCardServiceItemRepository
        extends JpaRepository<JobCardServiceItem, Long> {

    List<JobCardServiceItem> findByJobCard_IdOrderByIdAsc(Long jobCardId);
}
