package com.codewithme.bridgesapp1.repository;

import com.codewithme.bridgesapp1.model.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    List<Transaction> findByNumBs(String numBs);
    List<Transaction> findByRiskLevel(String riskLevel);
    List<Transaction> findByStatus(String status);
    List<Transaction> findByDiagnosis(String diagnosis);
    List<Transaction> findByCreatedBy(String createdBy);
}