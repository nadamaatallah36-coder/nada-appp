package com.codewithme.bridgesapp1.service;

import com.codewithme.bridgesapp1.model.FraudResult;
import com.codewithme.bridgesapp1.model.Transaction;
import java.util.Map;

public interface FraudService {

    FraudResult scoreTransaction(Transaction t);

    FraudResult scoreMap(Map<String, Object> data);
}