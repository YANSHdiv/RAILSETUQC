package com.railsetu.config;

import com.railsetu.domain.*;
import com.railsetu.repository.*;
import com.railsetu.service.BlockRequestService;
import com.railsetu.service.IntegrityLedgerService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Random;

@Component
public class DataSeeder implements CommandLineRunner {
    public static final List<String> MAREY_STATIONS = List.of(
            "DLI", "NDLS", "DEC", "GZB", "FDB", "GGN", "PWL", "MTC",
            "ALJN", "MTJ", "VAPI", "ST", "NZM", "PNP", "UMB"
    );

    private final AppUserRepository userRepo;
    private final CorridorSectionRepository sectionRepo;
    private final DefectRecordRepository defectRepo;
    private final TrainScheduleRepository trainRepo;
    private final BlockRequestRepository requestRepo;
    private final NotificationEventRepository notificationRepo;
    private final LedgerEntryRepository ledgerRepo;
    private final IntegrityLedgerService ledgerService;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            AppUserRepository userRepo,
            CorridorSectionRepository sectionRepo,
            DefectRecordRepository defectRepo,
            TrainScheduleRepository trainRepo,
            BlockRequestRepository requestRepo,
            NotificationEventRepository notificationRepo,
            LedgerEntryRepository ledgerRepo,
            IntegrityLedgerService ledgerService,
            PasswordEncoder passwordEncoder) {
        this.userRepo = userRepo;
        this.sectionRepo = sectionRepo;
        this.defectRepo = defectRepo;
        this.trainRepo = trainRepo;
        this.requestRepo = requestRepo;
        this.notificationRepo = notificationRepo;
        this.ledgerRepo = ledgerRepo;
        this.ledgerService = ledgerService;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepo.count() == 0) {
            seedUsers();
        }
        if (sectionRepo.count() == 0) {
            seedSections();
        }
        if (defectRepo.count() == 0) {
            seedDefects();
        }
        if (trainRepo.count() == 0) {
            seedTrains();
        }
        if (requestRepo.count() == 0 && ledgerRepo.count() == 0) {
            seedInitialDemoOperationalData();
        }
    }

    public void seedUsers() {
        userRepo.saveAll(List.of(
                new AppUser("eng", passwordEncoder.encode("eng@1234"), Role.ENG,
                        "Sh. Harsh Savalia", "Sr. Section Engineer (P-Way)", "NR/ENG/PW-4482", "NR"),
                new AppUser("st", passwordEncoder.encode("st@1234"), Role.ST,
                        "Smt. Khush Patel", "Sr. Section Engineer (Signal & Telecom)", "NR/S&T/SIG-8921", "NR"),
                new AppUser("trd", passwordEncoder.encode("trd@1234"), Role.TRD,
                        "Er. Mann Butani", "Sr. Section Engineer (TRD / OHE)", "NR/TRD/OHE-3310", "NR"),
                new AppUser("admin", passwordEncoder.encode("admin@1234"), Role.CTL,
                        "Sh. Niyati Joshi", "Chief Controller / Section Controller (DOM Office)", "NR/CTL/DOM-0001", "NR")
        ));
    }

    private void seedSections() {
        record ZoneDef(String code, String name, String div, List<String> codes) {}
        List<ZoneDef> zones = List.of(
                new ZoneDef("NR", "Northern Railway (NR)", "Delhi Division (DLI)",
                        List.of("NDLS-GZB", "GZB-ALJN", "NDLS-PWL", "PWL-MTJ", "DLI-DEC", "DEC-GGN", "NZM-FDB", "GZB-MTC", "PNP-UMB", "ROK-PNP")),
                new ZoneDef("WR", "Western Railway (WR)", "Mumbai Central (MMCT)",
                        List.of("MMCT-BVI", "BVI-BOR", "BOR-VAPI", "VAPI-ST", "ST-BRC", "BRC-ADI", "ADI-MAN", "RTM-KOTA", "BRC-GDA", "BVI-SUR")),
                new ZoneDef("CR", "Central Railway (CR)", "Pune Division (PA)",
                        List.of("CSMT-KYN", "KYN-LNL", "LNL-PUNE", "PUNE-STR", "KYN-IGP", "BPL-ET", "ET-NGP", "NGP-BSL", "BSL-BD", "KYN-DR")),
                new ZoneDef("ER", "Eastern Railway (ER)", "Sealdah Division (SDAH)",
                        List.of("SDAH-BWN", "BWN-ASN", "HWH-BWN", "HWH-KGP", "KGP-TATA", "ASN-DGR", "BWN-BHP", "MLDT-NFK", "HWH-LLH", "SDAH-NH")),
                new ZoneDef("SR", "Southern Railway (SR)", "Chennai Division (MAS)",
                        List.of("MAS-TRL", "TRL-AJJ", "AJJ-KPD", "KPD-CBE", "MAS-VM", "VM-TPJ", "TPJ-MDU", "MDU-TEN", "SBC-MYS", "MAS-GDR"))
        );
        List<CorridorSection> list = new java.util.ArrayList<>();
        for (ZoneDef z : zones) {
            for (int i = 0; i < z.codes().size(); i++) {
                String c = z.codes().get(i);
                String[] parts = c.split("-");
                int kmStart = i * 10;
                int kmEnd = kmStart + 10;
                String lineType = i % 3 == 0 ? "Quadruple Electrified Trunk" : "Double Line 25kV AC";
                int tracks = i % 3 == 0 ? 4 : 2;
                int cap = tracks == 4 ? 18 : 12;
                String crit = i < 4 ? "High Density Trunk" : "Main Corridor";
                list.add(new CorridorSection(
                        c, z.code(), z.name(), z.div(),
                        c + " Demonstration Corridor",
                        parts[0], parts[1], kmStart, kmEnd,
                        lineType, tracks, cap, crit
                ));
            }
        }
        sectionRepo.saveAll(list);
    }

    private void seedDefects() {
        List<CorridorSection> sections = sectionRepo.findAllByOrderByZoneCodeAscKmStartAsc();
        Random rnd = new Random(42);
        String[] engTitles = {"Rail fracture", "Ballast fouling", "Weld fatigue", "Sleeper crack", "Track geometry twist"};
        String[] stTitles = {"Interlocking failure", "Axle counter drift", "Point machine current spike", "Track circuit drop"};
        String[] trdTitles = {"OHE cable sagging", "25kV insulator flash", "Pantograph contact wear", "ATD tension drop"};

        // 180 TMS + 79 SMMS + 91 TDMS = 350 defects matching CRIS Live Ingest counters
        List<DefectRecord> list = new java.util.ArrayList<>(350);
        int tmsCount = 0;
        int smmsCount = 0;
        for (int i = 1; i <= 350; i++) {
            String src;
            Department dept;
            String title;
            CorridorSection sec = sections.get(i % sections.size());
            double risk = Math.round((48.0 + rnd.nextDouble() * 41.4) * 10.0) / 10.0;
            int sev = risk >= 75 ? 1 : (risk >= 60 ? 2 : 3);
            int overdue = 10 + rnd.nextInt(90);
            String code = String.format("DEF-2026-%04d", i);

            if (i == 162) {
                sec = sectionRepo.findById("NDLS-GZB").orElse(sec);
                dept = Department.ENG;
                src = "TMS";
                title = "Rail fracture";
                risk = 72.6;
                sev = 1;
                overdue = 40;
                tmsCount++;
            } else if (i == 21) {
                sec = sectionRepo.findById("NZM-FDB").orElse(sec);
                dept = Department.TRD;
                src = "TDMS";
                title = "OHE cable sagging";
                risk = 82.9;
                sev = 3;
                overdue = 93;
            } else if (i == 16) {
                sec = sectionRepo.findById("NDLS-PWL").orElse(sec);
                dept = Department.ST;
                src = "SMMS";
                title = "Interlocking failure";
                risk = 49.6;
                sev = 3;
                overdue = 24;
                smmsCount++;
            } else if ((i < 162 && tmsCount < 179) || (i > 162 && tmsCount < 180)) {
                src = "TMS";
                dept = Department.ENG;
                title = engTitles[i % engTitles.length];
                tmsCount++;
            } else if (smmsCount < 79) {
                src = "SMMS";
                dept = Department.ST;
                title = stTitles[i % stTitles.length];
                smmsCount++;
            } else {
                src = "TDMS";
                dept = Department.TRD;
                title = trdTitles[i % trdTitles.length];
            }
            String desc = String.format("%s at %s corridor - %s. Defect %s from %s; severity %d, risk score %.1f, overdue %d days.",
                    title, sec.getCode(), title, code, src, sev, risk, overdue);
            list.add(new DefectRecord(code, src, dept, sec.getCode(), sec.getZoneCode(), sev, risk, overdue, title, desc));
        }
        defectRepo.saveAll(list);
    }

    private void seedTrains() {
        List<CorridorSection> sections = sectionRepo.findAllByOrderByZoneCodeAscKmStartAsc();
        Random rnd = new Random(202609);

        List<TrainSchedule> list = new java.util.ArrayList<>(500);
        // Seed explicit signature trains referenced in Affected Train Movements
        list.addAll(List.of(
                new TrainSchedule("22826", "Goods Freight 002", "Freight rake", "RTM-KOTA", "WR", "GZB", "ALJN", 3, 8, 95, 220),
                new TrainSchedule("22591", "Goods Freight 003", "Freight rake", "RTM-KOTA", "WR", "VAPI", "ST", 10, 11, 120, 260),
                new TrainSchedule("22284", "Rajdhani Express 004", "Express / Rajdhani", "RTM-KOTA", "WR", "DLI", "GGN", 0, 5, 110, 195),
                new TrainSchedule("04650", "Rajdhani Express 005", "Express / Rajdhani", "RTM-KOTA", "WR", "DLI", "GGN", 0, 5, 150, 235)
        ));

        String[] cats = {"Passenger", "Express / Rajdhani", "Freight rake"};
        for (int i = 5; i <= 500; i++) {
            CorridorSection sec = sections.get((i - 1) % sections.size());
            String cat = cats[i % cats.length];
            int stIdx = rnd.nextInt(MAREY_STATIONS.size() - 2);
            int enIdx = Math.min(MAREY_STATIONS.size() - 1, stIdx + 2 + rnd.nextInt(6));
            if (i % 2 == 0) {
                int tmp = stIdx;
                stIdx = enIdx;
                enIdx = tmp;
            }
            int dep = 15 + rnd.nextInt(1260);
            int runMins = cat.contains("Express") ? 45 + rnd.nextInt(90)
                    : (cat.contains("Passenger") ? 65 + rnd.nextInt(110) : 95 + rnd.nextInt(140));
            int arr = Math.min(1435, dep + runMins);
            String num = String.format("%05d", 12000 + i);
            String name = switch (cat) {
                case "Express / Rajdhani" -> "Rajdhani / SF Express " + String.format("%03d", i);
                case "Freight rake" -> "Goods Freight " + String.format("%03d", i);
                default -> "MEMU Passenger " + String.format("%03d", i);
            };
            list.add(new TrainSchedule(
                    num, name, cat, sec.getCode(), sec.getZoneCode(),
                    MAREY_STATIONS.get(stIdx), MAREY_STATIONS.get(enIdx),
                    stIdx, enIdx, dep, arr
            ));
        }
        trainRepo.saveAll(list);
    }

    public void seedInitialDemoOperationalData() {
        Instant base = Instant.now().minus(12, ChronoUnit.HOURS).truncatedTo(ChronoUnit.MILLIS);

        ledgerService.append("GENESIS", "SYSTEM-GENESIS", "SYS", "RAILSETU", base, "protocol=RAILSETU-SHA256-V1");

        List<BlockRequest> initial = List.of(
                makeSeedReq("REQ-ENG-2026-141", Department.ENG, "Sh. Harsh Savalia", "Sh. Harsh (Sr. Section Engineer )", "NR/ENG/PW-4482",
                        "WR", "Mumbai Central (MMCT)", "RTM-KOTA", "RTM-KOTA Demonstration Corridor", "Station A \u2794 Station B",
                        "Main Line", "KM 00/00 - KM 00/00", "Bridge Repair", LocalDate.of(2026, 10, 7),
                        90, 275, null, null, Urgency.ROUTINE, "[\"CSM\",\"DGS\"]", null,
                        "Scheduled bridge & sleeper maintenance requisition", BlockStatus.PENDING, null, "[\"ENG\"]",
                        31.6, null, false, null, 37, 77, base.plus(10, ChronoUnit.MINUTES)),

                makeSeedReq("REQ-ENG-2026-115", Department.ENG, "Sh. Harsh Savalia", "Sh. Harsh (Sr. Section Engineer )", "NR/ENG/PW-4482",
                        "NR", "Delhi (DLI)", "PWL-MTJ", "PWL-MTJ Demonstration Corridor", "Station A \u2794 Station B",
                        "Main Line", "KM 00/00 - KM 00/00", "Track Maintenance", LocalDate.of(2026, 9, 23),
                        90, 274, 60, 240, Urgency.CRITICAL, "[\"BCM\",\"Tower Wagon\"]", null,
                        "this i s a demo request", BlockStatus.APPROVED, "BUNDLE-ENGINEERING-ST-4557", "[\"ENG\",\"S&T\"]",
                        71.5, null, false, "Coordinated under BUNDLE-ENGINEERING-ST-4557", 37, 77, base.plus(20, ChronoUnit.MINUTES)),

                makeSeedReq("REQ-ENG-2026-817", Department.ENG, "Sh. Harsh Savalia", "Sh. Harsh (Sr. Section Engineer )", "NR/ENG/PW-4482",
                        "NR", "Delhi (DLI)", "NDLS-GZB", "NDLS-GZB Section, KM 00/00 - KM 00/00", "NDLS \u2794 GZB",
                        "Main Line", "KM 00/00 - KM 00/00", "Track Maintenance", LocalDate.of(2026, 9, 22),
                        90, 270, 90, 270, Urgency.PRIORITY, "[\"BCM\",\"Tower Wagon\"]", "DEF-2026-0162",
                        "Rail fracture at NDLS-GZB corridor - Rail fracture. Defect DEF-2026-0162 from TMS; severity 1, risk score 72.6, overdue 40 days.",
                        BlockStatus.APPROVED, "BUNDLE-ENGINEERING-ST-0598", "[\"ENG\",\"S&T\"]",
                        58.2, null, false, "Sanctioned with BUNDLE-ENGINEERING-ST-0598", 36, 75, base.plus(30, ChronoUnit.MINUTES)),

                makeSeedReq("REQ-S&T-2026-826", Department.ST, "Smt. Khush Patel", "Smt. Khush (Sr. Section Engineer )", "NR/S&T/SIG-8921",
                        "CR", "Pune (PA)", "PUNE-STR", "PUNE-STR Demonstration Corridor", "Station A \u2794 Station B",
                        "Main Line", "KM 00/00 - KM 00/00", "Bridge Repair", LocalDate.of(2026, 9, 24),
                        390, 455, 60, 240, Urgency.PRIORITY, "[\"Unimat\",\"Tower Wagon\"]", null,
                        "High maintenance", BlockStatus.MODIFIED_APPROVED, "BUNDLE-ST-TRD-2519", "[\"S&T\",\"TRD\"]",
                        58.2, null, false, "Shifted to night shadow corridor 01:00-04:00 under BUNDLE-ST-TRD-2519", 36, 75, base.plus(40, ChronoUnit.MINUTES)),

                makeSeedReq("REQ-TRD-2026-594", Department.TRD, "Er. Mann Butani", "Er. Mann (Sr. Section Engineer )", "NR/TRD/OHE-3310",
                        "SR", "Chennai (MAS)", "MAS-VM", "MAS-VM Demonstration Corridor", "Station A \u2794 Station B",
                        "Main Line", "KM 00/00 - KM 00/00", "Bridge Repair", LocalDate.of(2026, 9, 25),
                        90, 270, 90, 270, Urgency.CRITICAL, "[\"CSM\",\"Rail Crane\"]", "DEF-2026-0021",
                        "OHE cable sagging at NZM-FDB corridor - OHE cable sagging. Defect DEF-2026-0021 from TDMS; severity 3, risk score 82.9, overdue 93 days.",
                        BlockStatus.APPROVED, "BUNDLE-TRD-ENGINEERING-4112", "[\"TRD\",\"ENG\"]",
                        71.5, null, false, "Sanctioned under BUNDLE-TRD-ENGINEERING-4112", 36, 75, base.plus(50, ChronoUnit.MINUTES)),

                makeSeedReq("REQ-ENG-2026-871", Department.ENG, "Sh. Harsh Savalia", "Sh. Harsh (Sr. Section Engineer )", "NR/ENG/PW-4482",
                        "SR", "Chennai (MAS)", "TRL-AJJ", "TRL-AJJ Demonstration Corridor", "Station A \u2794 Station B",
                        "Main Line", "KM 00/00 - KM 00/00", "OHE Maintenance", LocalDate.of(2026, 9, 25),
                        30, 120, null, null, Urgency.ROUTINE, "[\"BCM\",\"OHE Ladder Gang & Earthing Rods\"]", null,
                        "OHE Ladder", BlockStatus.PENDING, null, "[\"ENG\"]",
                        31.6, null, false, null, 18, 38, base.plus(60, ChronoUnit.MINUTES)),

                makeSeedReq("REQ-TRD-2026-534", Department.TRD, "Er. Mann Butani", "Er. Mann (Sr. Section Engineer )", "NR/TRD/OHE-3310",
                        "NR", "Delhi (DLI)", "ROK-PNP", "ROK-PNP Demonstration Corridor", "Station A \u2794 Station B",
                        "Main Line", "KM 00/00 - KM 00/00", "OHE Maintenance", LocalDate.of(2026, 9, 22),
                        480, 540, null, null, Urgency.ROUTINE, "[\"Unimat\",\"Rail Crane\"]", null,
                        "Traction maintenance", BlockStatus.PENDING, null, "[\"TRD\"]",
                        31.6, null, false, null, 12, 25, base.plus(70, ChronoUnit.MINUTES)),

                makeSeedReq("REQ-S&T-2026-323", Department.ST, "Smt. Khush Patel", "Smt. Khush (Sr. Section Engineer )", "NR/S&T/SIG-8921",
                        "NR", "Delhi (DLI)", "PWL-MTJ", "PWL-MTJ Demonstration Corridor", "Station A \u2794 Station B",
                        "Main Line", "KM 00/00 - KM 00/00", "Bridge Repair", LocalDate.of(2026, 9, 22),
                        60, 120, null, null, Urgency.ROUTINE, "[\"Unimat\",\"Tower Wagon\"]", null,
                        "Cable management", BlockStatus.PENDING, null, "[\"S&T\"]",
                        31.6, null, false, null, 12, 25, base.plus(80, ChronoUnit.MINUTES)),

                makeSeedReq("REQ-ENG-2026-119", Department.ENG, "Sh. Harsh Savalia", "Sh. Harsh (Sr. Section Engineer )", "NR/ENG/PW-4482",
                        "NR", "Delhi (DLI)", "GZB-MTC", "GZB-MTC Demonstration Corridor", "Station A \u2794 Station B",
                        "Main Line", "KM 00/00 - KM 00/00", "Level Crossing Gate Interlocking", LocalDate.of(2026, 9, 22),
                        90, 270, null, null, Urgency.ROUTINE, "[\"RGM\",\"DGS\",\"Point Motor Test Console\"]", null,
                        "Train maintenance", BlockStatus.PENDING, null, "[\"ENG\"]",
                        31.6, null, false, null, 36, 75, base.plus(90, ChronoUnit.MINUTES)),

                makeSeedReq("REQ-S&T-2026-301", Department.ST, "Smt. Khush Patel", "Smt. Khush (Sr. Section Engineer )", "NR/S&T/SIG-8921",
                        "NR", "Delhi (DLI)", "NDLS-PWL", "NDLS-PWL Section, KM 00/00 - KM 00/00", "NDLS \u2794 PWL",
                        "Main Line", "KM 00/00 - KM 00/00", "Signal Interlocking", LocalDate.of(2026, 9, 22),
                        90, 270, 60, 240, Urgency.PRIORITY, "[\"BCM\",\"Tower Wagon\"]", "DEF-2026-0016",
                        "Interlocking failure at NDLS-PWL corridor - Interlocking failure. Defect DEF-2026-0016 from SMMS; severity 3, risk score 49.6, overdue 24 days.",
                        BlockStatus.MODIFIED_APPROVED, null, "[\"S&T\"]",
                        58.2, null, false, "Adjusted to 01:00-04:00 night corridor to protect morning commuter path.", 36, 75, base.plus(100, ChronoUnit.MINUTES))
        );

        requestRepo.saveAll(initial);

        // Append valid SHA-256 ledger lifecycle records
        for (int i = 0; i < initial.size(); i++) {
            BlockRequest r = initial.get(i);
            Instant ts = r.getFiledAt();
            ledgerService.append("BLOCK_REQUEST", r.getRequestCode(), r.getDepartment().uiCode(),
                    r.getOfficerName(), ts, "section=" + r.getSectionCode() + ",date=" + r.getProposedDate());
            if (r.getStatus().isSanctioned()) {
                ledgerService.append(r.getStatus() == BlockStatus.APPROVED ? "BLOCK_APPROVED" : "APPROVAL",
                        r.getRequestCode(), r.getDepartment().uiCode(), "Sh. Niyati Joshi",
                        ts.plus(5, ChronoUnit.MINUTES), "status=" + r.getStatus() + ",window="
                                + BlockRequestService.formatMinute(r.effectiveStartMinute()) + "-" + BlockRequestService.formatMinute(r.effectiveEndMinute()));
            }
        }

        // Seed initial notifications matching prototype Notification Center
        notificationRepo.saveAll(List.of(
                new NotificationEvent("CTL", "REQ-S&T-2026-323", "CORRIDOR_BUNDLING",
                        "Corridor Bundling Window Available",
                        "REQ-S&T-2026-323 (PWL-MTJ) and REQ-ENG-2026-119 (GZB-MTC) overlap on 2026-09-22 (01:00-04:30). Eligible for CP-SAT corridor bundling.",
                        base.plus(110, ChronoUnit.MINUTES)),
                new NotificationEvent("ENG", "REQ-ENG-2026-115", "BLOCK_APPROVED",
                        "Requisition Sanctioned",
                        "REQ-ENG-2026-115 approved under BUNDLE-ENGINEERING-ST-4557 for 01:00 - 04:00.",
                        base.plus(115, ChronoUnit.MINUTES)),
                new NotificationEvent("ST", "REQ-S&T-2026-826", "AI_SCHEDULE_PUBLISHED",
                        "AI Master Schedule Published",
                        "REQ-S&T-2026-826 shifted to 01:00 - 04:00 under BUNDLE-ST-TRD-2519.",
                        base.plus(120, ChronoUnit.MINUTES)),
                new NotificationEvent("TRD", "REQ-TRD-2026-594", "BLOCK_APPROVED",
                        "Requisition Sanctioned",
                        "REQ-TRD-2026-594 sanctioned under BUNDLE-TRD-ENGINEERING-4112 (MAS-VM).",
                        base.plus(125, ChronoUnit.MINUTES))
        ));
    }

    private BlockRequest makeSeedReq(
            String code, Department dept, String officerName, String officerShort, String officerCode,
            String zone, String division, String sectionCode, String sectionLabel, String stretch,
            String lineTrack, String kmRange, String blockType, LocalDate date,
            int startMin, int endMin, Integer gStart, Integer gEnd, Urgency urgency,
            String machineryJson, String defectCode, String justification, BlockStatus status,
            String bundleId, String collabJson, double mlRisk, String tsrOrder, boolean gsrCompliant,
            String modReason, int paxDelay, int frtDelay, Instant filedAt) {
        BlockRequest r = new BlockRequest();
        r.setRequestCode(code);
        r.setDepartment(dept);
        r.setOfficerName(officerName);
        r.setOfficerShortName(officerShort);
        r.setOfficerCode(officerCode);
        r.setZoneCode(zone);
        r.setDivisionName(division);
        r.setSectionCode(sectionCode);
        r.setSectionLabel(sectionLabel);
        r.setStationStretch(stretch);
        r.setLineTrack(lineTrack);
        r.setKmRange(kmRange);
        r.setBlockType(blockType);
        r.setProposedDate(date);
        r.setStartMinute(startMin);
        r.setEndMinute(endMin);
        r.setGrantedStartMinute(gStart);
        r.setGrantedEndMinute(gEnd);
        r.setUrgency(urgency);
        r.setMachineryJson(machineryJson);
        r.setDefectCode(defectCode);
        r.setJustification(justification);
        r.setStatus(status);
        r.setBundleId(bundleId);
        r.setCollabDepartmentsJson(collabJson);
        r.setMlRiskScore(mlRisk);
        r.setTsrOrder(tsrOrder);
        r.setGsrAuditCompliant(gsrCompliant);
        r.setModificationReason(modReason);
        r.setPassengerDelayMins(paxDelay);
        r.setFreightDelayMins(frtDelay);
        r.setFiledAt(filedAt);
        r.setUpdatedAt(filedAt);
        return r;
    }
}
