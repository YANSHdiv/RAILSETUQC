package com.railsetu.web;

import com.railsetu.config.DataSeeder;
import com.railsetu.domain.CorridorSection;
import com.railsetu.domain.DefectRecord;
import com.railsetu.domain.TrainSchedule;
import com.railsetu.repository.CorridorSectionRepository;
import com.railsetu.repository.DefectRecordRepository;
import com.railsetu.repository.TrainScheduleRepository;
import com.railsetu.service.RealtimeEventService;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class BootstrapController {
    private final CorridorSectionRepository sectionRepo;
    private final DefectRecordRepository defectRepo;
    private final TrainScheduleRepository trainRepo;
    private final RealtimeEventService realtimeService;

    public BootstrapController(
            CorridorSectionRepository sectionRepo,
            DefectRecordRepository defectRepo,
            TrainScheduleRepository trainRepo,
            RealtimeEventService realtimeService) {
        this.sectionRepo = sectionRepo;
        this.defectRepo = defectRepo;
        this.trainRepo = trainRepo;
        this.realtimeService = realtimeService;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of(
                "status", "UP",
                "service", "railsetu",
                "activeSseConnections", realtimeService.activeConnectionCount(),
                "timestamp", Instant.now().toString()
        );
    }

    @GetMapping("/bootstrap")
    public Map<String, Object> bootstrap(@RequestParam(defaultValue = "ALL") String zone) {
        String z = zone == null || zone.isBlank() ? "ALL" : zone.toUpperCase();
        List<CorridorSection> sections = "ALL".equals(z)
                ? sectionRepo.findAllByOrderByZoneCodeAscKmStartAsc()
                : sectionRepo.findByZoneCodeOrderByKmStartAsc(z);
        List<DefectRecord> defects = defectRepo.findAllByOrderByDefectCodeAsc();
        List<TrainSchedule> allTrains = trainRepo.findAll();

        Map<String, Object> crisIngest = new LinkedHashMap<>();
        crisIngest.put("TMS", defectRepo.countBySourceSystem("TMS"));
        crisIngest.put("SMMS", defectRepo.countBySourceSystem("SMMS"));
        crisIngest.put("TDMS", defectRepo.countBySourceSystem("TDMS"));
        crisIngest.put("COA", allTrains.size());
        crisIngest.put("syncedAt", Instant.now().toString());

        List<Map<String, String>> zones = List.of(
                Map.of("code", "ALL", "label", "\uD83C\uDDEE\uD83C\uDDF3 All India (Pan-India Unified View)", "division", "Pan-India Control"),
                Map.of("code", "NR", "label", "Northern Railway (NR) - Delhi Division (DLI)", "division", "Delhi (DLI)"),
                Map.of("code", "WR", "label", "Western Railway (WR) - Mumbai Central (MMCT)", "division", "Mumbai Central (MMCT)"),
                Map.of("code", "CR", "label", "Central Railway (CR) - Pune Division (PA)", "division", "Pune (PA)"),
                Map.of("code", "ER", "label", "Eastern Railway (ER) - Sealdah Division (SDAH)", "division", "Sealdah (SDAH)"),
                Map.of("code", "SR", "label", "Southern Railway (SR) - Chennai Division (MAS)", "division", "Chennai (MAS)")
        );

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("zones", zones);
        resp.put("sections", sections);
        resp.put("defects", defects);
        resp.put("mareyStations", DataSeeder.MAREY_STATIONS);
        resp.put("mareyTrains", allTrains.stream().limit(250).toList());
        resp.put("totalTrainCount", allTrains.size());
        resp.put("crisIngest", crisIngest);
        return resp;
    }
}
