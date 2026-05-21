package com.codewithme.bridgesapp1.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import java.util.List;
import java.util.Map;

@Data
public class FraudResult {

    @JsonProperty("fraud_probability")
    private Double fraudProbability;

    @JsonProperty("clf_probability")
    private Double clfProbability;

    @JsonProperty("risk_level")
    private String riskLevel;

    @JsonProperty("is_fraud")
    private Boolean isFraud;

    @JsonProperty("fraud_flag")
    private String fraudFlag;

    @JsonProperty("rule_score")
    private Double ruleScore;

    @JsonProperty("anomaly_score")
    private Double anomalyScore;

    @JsonProperty("triggered_rules")
    private List<String> triggeredRules;

    @JsonProperty("rules_count")
    private Integer rulesCount;

    @JsonProperty("fraud_reasons")
    private List<String> fraudReasons;

    @JsonProperty("explanations")
    private Map<String, String> explanations;

    @JsonProperty("error")
    private String error;
}