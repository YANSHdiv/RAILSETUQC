package com.railsetu;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:railsetutest;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class RailSetuIntegrationTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;

    private String login(String username, String password) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of("username", username, "password", password));
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    @Order(1)
    void bootstrapAndLedgerChainStartValid() throws Exception {
        MvcResult health = mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode healthJson = objectMapper.readTree(health.getResponse().getContentAsString());
        assertThat(healthJson.get("status").asText()).isEqualTo("UP");

        String adminToken = login("admin", "admin@1234");

        MvcResult boot = mockMvc.perform(get("/api/bootstrap?zone=ALL"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode bootJson = objectMapper.readTree(boot.getResponse().getContentAsString());
        assertThat(bootJson.get("crisIngest").get("TMS").asInt()).isEqualTo(180);
        assertThat(bootJson.get("crisIngest").get("SMMS").asInt()).isEqualTo(79);
        assertThat(bootJson.get("crisIngest").get("TDMS").asInt()).isEqualTo(91);
        assertThat(bootJson.get("crisIngest").get("COA").asInt()).isEqualTo(500);
        assertThat(bootJson.get("mareyStations").size()).isEqualTo(15);

        MvcResult verify = mockMvc.perform(get("/api/ledger/verify")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode verifyJson = objectMapper.readTree(verify.getResponse().getContentAsString());
        assertThat(verifyJson.get("valid").asBoolean()).isTrue();
    }

    @Test
    @Order(2)
    void departmentIsolationAndControllerEnforcement() throws Exception {
        String engToken = login("eng", "eng@1234");
        String stToken = login("st", "st@1234");
        String adminToken = login("admin", "admin@1234");

        // ENG sees only ENG requests
        MvcResult engList = mockMvc.perform(get("/api/requests")
                        .header("Authorization", "Bearer " + engToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode engRows = objectMapper.readTree(engList.getResponse().getContentAsString());
        assertThat(engRows.size()).isGreaterThanOrEqualTo(5);
        for (JsonNode row : engRows) {
            assertThat(row.get("department").asText()).isEqualTo("ENG");
        }

        // S&T sees only S&T requests
        MvcResult stList = mockMvc.perform(get("/api/requests")
                        .header("Authorization", "Bearer " + stToken))
                .andExpect(status().isOk())
                .andReturn();
        for (JsonNode row : objectMapper.readTree(stList.getResponse().getContentAsString())) {
            assertThat(row.get("department").asText()).isEqualTo("S&T");
        }

        // Officer cannot approve or run CP-SAT
        mockMvc.perform(post("/api/requests/REQ-ENG-2026-141/approve")
                        .header("Authorization", "Bearer " + engToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/cp-sat/solve")
                        .header("Authorization", "Bearer " + engToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"alpha\":0.5,\"zone\":\"ALL\"}"))
                .andExpect(status().isForbidden());

        // Controller sees all 10 initial requests & 2 conflict alerts
        MvcResult ctlList = mockMvc.perform(get("/api/requests")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode ctlRows = objectMapper.readTree(ctlList.getResponse().getContentAsString());
        assertThat(ctlRows.size()).isEqualTo(10);
        long conflictCount = 0;
        for (JsonNode r : ctlRows) {
            if (r.get("conflict").get("hasConflict").asBoolean()) conflictCount++;
        }
        assertThat(conflictCount).isEqualTo(2);
    }

    @Test
    @Order(3)
    void fullWorkflowCreateCpSatTsrSafetyCheckoutAndChat() throws Exception {
        String trdToken = login("trd", "trd@1234");
        String adminToken = login("admin", "admin@1234");

        // 1. TRD officer submits new block request
        String payload = """
                {
                  "defectCode": "DEF-2026-0021",
                  "zoneCode": "NR",
                  "sectionCode": "GZB-MTC",
                  "lineTrack": "Main Line",
                  "kmRange": "KM 70/00 - KM 80/00",
                  "blockType": "OHE Maintenance",
                  "proposedDate": "2026-09-22",
                  "startTime": "02:00",
                  "endTime": "05:00",
                  "urgency": "CRITICAL",
                  "machinery": ["Tower Wagon (8-Wheeler RU)", "OHE Ladder Gang & Earthing Rods"],
                  "justification": "25kV dropper replacement and ATD calibration"
                }
                """;
        MvcResult createdRes = mockMvc.perform(post("/api/requests")
                        .header("Authorization", "Bearer " + trdToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode created = objectMapper.readTree(createdRes.getResponse().getContentAsString());
        String newCode = created.get("requestCode").asText();
        assertThat(created.get("department").asText()).isEqualTo("TRD");
        assertThat(created.get("conflict").get("hasConflict").asBoolean()).isTrue();

        // 2. Controller runs CP-SAT optimization preview
        MvcResult solveRes = mockMvc.perform(post("/api/cp-sat/solve")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"alpha\":0.5,\"zone\":\"NR\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode solveJson = objectMapper.readTree(solveRes.getResponse().getContentAsString());
        assertThat(solveJson.get("proposals").size()).isGreaterThanOrEqualTo(1);
        assertThat(solveJson.get("bundledGroupCount").asInt()).isGreaterThanOrEqualTo(1);

        // 3. Controller publishes CP-SAT optimization
        mockMvc.perform(post("/api/cp-sat/publish")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"alpha\":0.5,\"zone\":\"NR\"}"))
                .andExpect(status().isOk());

        // 4. Controller issues Form T/409 TSR -> marks GSR audit compliant
        MvcResult tsrRes = mockMvc.perform(post("/api/requests/" + newCode + "/tsr")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tsrOrder\":\"TSR #409/NR: 30 KMPH caution adjacent track.\",\"speedLimitKmph\":30}"))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(objectMapper.readTree(tsrRes.getResponse().getContentAsString()).get("gsrAuditCompliant").asBoolean()).isTrue();

        // 5. TRD Officer closes block with 3 mandatory safety checks
        MvcResult closeRes = mockMvc.perform(post("/api/requests/" + newCode + "/close")
                        .header("Authorization", "Bearer " + trdToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lineCleared\":true,\"toolsRemoved\":true,\"powerRestored\":true,\"remarks\":\"Track fit for 110 KMPH\"}"))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(objectMapper.readTree(closeRes.getResponse().getContentAsString()).get("status").asText()).isEqualTo("CLOSED");

        // 6. Ledger remains cryptographically valid
        MvcResult verify = mockMvc.perform(get("/api/ledger/verify")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(objectMapper.readTree(verify.getResponse().getContentAsString()).get("valid").asBoolean()).isTrue();

        // 7. RailSetu-Saarthi Chat answers with live status
        MvcResult chatRes = mockMvc.perform(post("/api/gemini/chat")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"What are the current conflicts?\",\"zone\":\"ALL\"}"))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(objectMapper.readTree(chatRes.getResponse().getContentAsString()).get("reply").asText()).isNotBlank();
    }

    @Test
    @Order(4)
    void corsPreflightAllowsVercelOrigin() throws Exception {
        mockMvc.perform(options("/api/auth/login")
                        .header("Origin", "https://railsetu-demo.vercel.app")
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "Authorization, Content-Type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "https://railsetu-demo.vercel.app"));
    }
}
