package com.codewithme.bridgesapp1.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "transaction")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Transaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String createdBy;
    // Patient
    private String    numBs;
    private Double    ageMalade;
    private String    sexeMalade;

    // Médical
    private String    nomPrestataire;
    private String    diagnosis;
    private String    severity;
    private String    typeHonoraire;
    private String    medicines;
    private String    tests;
    private String    procedures;

    // Dates
    private LocalDate datePrestation;
    private LocalDate dateSortie;
    private Integer   durationDays;

    // Date d'enregistrement — remplie automatiquement à la création
    private LocalDate dateEnregistrement;

    // Financier
    private Double    medicinesCost;
    private Double    testsCost;
    private Double    proceduresCost;
    private Double    consultationCharges;
    private Double    roomCharges;
    private Double    otherCharges;
    private Double    sousTotal;

    // Résultat ML
    private Double    fraudScore;
    private String    riskLevel;
    private String    status;

    // Détails ML — règles et explications Flask
    @Column(columnDefinition = "TEXT")
    private String    triggeredRules;   // JSON array string ex: ["S2_cost_3x_diag","M1_diagnosis_mismatch"]

    @Column(columnDefinition = "TEXT")
    private String    fraudReasons;     // JSON array string ex: ["Surfacturation","Fraude medicaments"]

    @Column(columnDefinition = "TEXT")
    private String    explanations;     // JSON object string ex: {"S2_cost_3x_diag":"Coût 3x..."}
}