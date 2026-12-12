package com.railsetu.repository;

import com.railsetu.domain.DefectRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DefectRecordRepository extends JpaRepository<DefectRecord, String> {
    List<DefectRecord> findAllByOrderByDefectCodeAsc();
    List<DefectRecord> findByZoneCodeOrderByRiskScoreDesc(String zoneCode);
    long countBySourceSystem(String sourceSystem);
}
