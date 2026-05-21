package com.codewithme.bridgesapp1.service.ServiceImpl;

import com.codewithme.bridgesapp1.service.FraudService;
import com.codewithme.bridgesapp1.model.FraudResult;
import com.codewithme.bridgesapp1.model.Transaction;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import java.util.HashMap;
import java.util.Map;

@Service
public class FraudServiceImpl implements FraudService {

    private static final String FLASK_URL = "http://localhost:5000/predict";

    @Override
    public FraudResult scoreTransaction(Transaction t) {
        Map<String, Object> payload = new HashMap<>();

        // Financial — mapped to Flask field names
        payload.put("total_amount",         nvl(t.getSousTotal()));
        payload.put("medicines_cost",       nvl(t.getMedicinesCost()));
        payload.put("tests_cost",           nvl(t.getTestsCost()));
        payload.put("procedures_cost",      nvl(t.getProceduresCost()));
        payload.put("consultation_charges", nvl(t.getConsultationCharges()));
        payload.put("room_charges",         nvl(t.getRoomCharges()));
        payload.put("other_charges",        nvl(t.getOtherCharges()));

        // Duration
        payload.put("duration_days",
            t.getDurationDays() != null ? t.getDurationDays() : 0);

        // Patient
        payload.put("patient_id",  nvlStr(t.getNumBs()));
        payload.put("gender",      nvlStr(t.getSexeMalade(), "Male"));

        // Medical
        payload.put("diagnosis",   nvlStr(t.getDiagnosis()));
        payload.put("severity",    nvlStr(t.getSeverity(), "medium"));
        payload.put("medicines",   nvlStr(t.getMedicines()));
        payload.put("tests",       nvlStr(t.getTests()));
        payload.put("procedures",  nvlStr(t.getProcedures()));

        return callFlask(payload);
    }

    @Override
    public FraudResult scoreMap(Map<String, Object> data) {
        return callFlask(data);
    }

    private FraudResult callFlask(Map<String, Object> payload) {
        try {
            RestTemplate rest = new RestTemplate();
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            ResponseEntity<FraudResult> response = rest.postForEntity(
                FLASK_URL,
                new HttpEntity<>(payload, headers),
                FraudResult.class
            );

            return response.getBody() != null ? response.getBody() : fallback();
        } catch (Exception e) {
            System.err.println("[FraudServiceImpl] Flask unreachable: " + e.getMessage());
            return fallback();
        }
    }

    private FraudResult fallback() {
        FraudResult r = new FraudResult();
        r.setFraudProbability(0.0);
        r.setRiskLevel("UNKNOWN");
        r.setIsFraud(false);
        r.setFraudFlag("NOT_FRAUD");
        r.setError("ML service unavailable");
        return r;
    }

    private double nvl(Double val)                { return val != null ? val : 0.0; }
    private double nvl(Double val, double def)    { return val != null ? val : def; }
    private String nvlStr(String val)             { return val != null ? val : ""; }
    private String nvlStr(String val, String def) { return val != null ? val : def; }
}