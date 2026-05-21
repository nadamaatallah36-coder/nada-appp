package com.codewithme.bridgesapp1.service.ServiceImpl;

import com.codewithme.bridgesapp1.model.FraudResult;
import com.codewithme.bridgesapp1.model.Transaction;
import com.codewithme.bridgesapp1.repository.TransactionRepository;
import com.codewithme.bridgesapp1.service.TransactionService;
import com.codewithme.bridgesapp1.service.FraudService;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.security.core.context.SecurityContextHolder;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class TransactionServiceImpl implements TransactionService {

    private final TransactionRepository transactionRepository;
    private final FraudService          fraudService;
    private final ObjectMapper          objectMapper = new ObjectMapper();

    @Override
    public List<Transaction> getAll() {
        return transactionRepository.findAll();
    }

    @Override
    public Transaction getById(Long id) {
        return transactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Dossier not found: " + id));
    }
    @Override
    public List<Transaction> getByCreatedBy(String username) {
        return transactionRepository.findByCreatedBy(username);
   }
    @Override
    public Transaction save(Transaction t) {
        t.setStatus("PENDING");
        t.setCreatedBy(SecurityContextHolder.getContext().getAuthentication().getName());
        if (t.getDateEnregistrement() == null) {
            t.setDateEnregistrement(java.time.LocalDate.now());
        }
        Transaction saved = transactionRepository.save(t);
        try {
            FraudResult result = fraudService.scoreTransaction(saved);
            applyFraudResult(saved, result);
            transactionRepository.save(saved);
        } catch (Exception e) {
            System.err.println("[TransactionService] Auto-scoring failed: " + e.getMessage());
        }
        return saved;
    }

    @Override
    public void delete(Long id) {
        transactionRepository.deleteById(id);
    }

    @Override
    public Transaction rescore(Long id) {
        Transaction t = getById(id);
        FraudResult result = fraudService.scoreTransaction(t);
        applyFraudResult(t, result);
        return transactionRepository.save(t);
    }
    @Override
    public Transaction updateStatus(Long id, String status) {
       Transaction t = getById(id);
       t.setStatus(status);
    return transactionRepository.save(t);
   }
    @Override
    public FraudResult scoreFormData(Map<String, Object> data) {
        return fraudService.scoreMap(data);
    }

    @Override
    public Map<String, Object> getStats() {
        List<Transaction> all = transactionRepository.findAll();
        long total     = all.size();
        long fraud     = all.stream().filter(t -> "CRITICAL".equals(t.getRiskLevel()) || "HIGH".equals(t.getRiskLevel())).count();
        long pending   = all.stream().filter(t -> "PENDING".equals(t.getStatus())).count();
        long suspect   = all.stream().filter(t -> "SUSPECT".equals(t.getStatus())).count();
        long validated = all.stream().filter(t -> "VALIDATED".equals(t.getStatus())).count();
        long rejected  = all.stream().filter(t -> "REJECTED".equals(t.getStatus())).count();

        Map<String, Object> stats = new HashMap<>();
        stats.put("total",     total);
        stats.put("fraud",     fraud);
        stats.put("pending",   pending);
        stats.put("suspect",   suspect);
        stats.put("validated", validated);
        stats.put("rejected",  rejected);
        return stats;
    }

    private void applyFraudResult(Transaction t, FraudResult r) {
        if (r == null) return;

        t.setFraudScore(r.getFraudProbability());
        t.setRiskLevel(r.getRiskLevel());

        if ("CRITICAL".equals(r.getRiskLevel()) || "HIGH".equals(r.getRiskLevel())) {
            t.setStatus("SUSPECT");
        }

        // Sauvegarder les règles, raisons et explications en JSON
        try {
            if (r.getTriggeredRules() != null)
                t.setTriggeredRules(objectMapper.writeValueAsString(r.getTriggeredRules()));
            if (r.getFraudReasons() != null)
                t.setFraudReasons(objectMapper.writeValueAsString(r.getFraudReasons()));
            if (r.getExplanations() != null)
                t.setExplanations(objectMapper.writeValueAsString(r.getExplanations()));
        } catch (Exception e) {
            System.err.println("[TransactionService] Failed to serialize ML details: " + e.getMessage());
        }
    }
}