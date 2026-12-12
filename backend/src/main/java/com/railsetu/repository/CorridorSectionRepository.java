package com.railsetu.repository;

import com.railsetu.domain.CorridorSection;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CorridorSectionRepository extends JpaRepository<CorridorSection, String> {
    List<CorridorSection> findByZoneCodeOrderByKmStartAsc(String zoneCode);
    List<CorridorSection> findAllByOrderByZoneCodeAscKmStartAsc();
}
