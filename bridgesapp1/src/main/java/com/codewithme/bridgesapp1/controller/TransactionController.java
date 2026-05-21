package com.codewithme.bridgesapp1.controller;

import com.codewithme.bridgesapp1.model.Transaction;
import com.codewithme.bridgesapp1.repository.TransactionRepository;
import com.codewithme.bridgesapp1.service.TransactionService;
import org.springframework.security.core.context.SecurityContextHolder;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
public class TransactionController {
    private final TransactionService transactionService;

    // GET ALL

   @GetMapping
   public ResponseEntity<?> getAll() {
      var auth     = SecurityContextHolder.getContext().getAuthentication();
      String username = auth.getName();

      boolean isAdmin     = auth.getAuthorities().stream()
          .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
      boolean isRespAudit = auth.getAuthorities().stream()
         .anyMatch(a -> a.getAuthority().equals("ROLE_RESP_AUDIT"));
 
      if (isAdmin || isRespAudit) {
         return ResponseEntity.ok(transactionService.getAll());
      } else {
         return ResponseEntity.ok(transactionService.getByCreatedBy(username));
     }
   }
    // GET ONE
    @GetMapping("/{id}")
    public Transaction getById(@PathVariable Long id) {
        return transactionService.getById(id);
    }

    // CREATE
    @PostMapping
    public Transaction create(@RequestBody Transaction transaction) {
        return transactionService.save(transaction);
    }
    @PostMapping("/{id}/analyze")
    public ResponseEntity<?> analyzeById(@PathVariable Long id) {
        return ResponseEntity.ok(transactionService.rescore(id));
    }   

    // UPDATE STATUS
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@PathVariable Long id, @RequestBody String status) {
       var auth = SecurityContextHolder.getContext().getAuthentication();
       boolean isRespAudit = auth.getAuthorities().stream()
          .anyMatch(a -> a.getAuthority().equals("ROLE_RESP_AUDIT"));

       if (isRespAudit) {
          return ResponseEntity.status(403).body("Accès refusé — lecture seule");
       }
       return ResponseEntity.ok(transactionService.updateStatus(id, status));
    }

    // DELETE
    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        transactionService.delete(id);
    }
    // STATS FOR DASHBOARD
    @GetMapping("/stats")
    public ResponseEntity<?> getStats() {
        return ResponseEntity.ok(transactionService.getStats());
   }

   // FLASK HEALTH CHECK
    @GetMapping("/flask-health")
    public ResponseEntity<?> flaskHealth() {
        try {
            org.springframework.web.client.RestTemplate rest =
               new org.springframework.web.client.RestTemplate();
            return ResponseEntity.ok(
               rest.getForObject("http://localhost:5000/health", Map.class)
           );
        } catch (Exception e) {
            return ResponseEntity.ok(Map.of(
            "status", "Flask not running",
            "error", e.getMessage()
          ));
       }
   }
    // REAL-TIME ANALYSIS
    @PostMapping("/analyze")
    public ResponseEntity<?> analyzeRealTime(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(transactionService.scoreFormData(payload)); 
    }

    // STATS
   
}