package com.railsetu.repository;

import com.railsetu.domain.TrainSchedule;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TrainScheduleRepository extends JpaRepository<TrainSchedule, Long> {
    List<TrainSchedule> findBySectionCodeOrderByDepartureMinuteAsc(String sectionCode);
    List<TrainSchedule> findByZoneCodeOrderByDepartureMinuteAsc(String zoneCode);
}
