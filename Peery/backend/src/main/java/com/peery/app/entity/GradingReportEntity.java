package com.peery.app.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "grading_reports")
public class GradingReportEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false, updatable = false)
    private ProjectEntity project;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "team_id", updatable = false)
    private TeamEntity team;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reporter_id", nullable = false, updatable = false)
    private UserEntity reporter;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reported_student_id", updatable = false)
    private UserEntity reportedStudent;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40, updatable = false)
    private ReportCategory category;

    @Column(nullable = false, length = 2000, updatable = false)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReportStatus status;

    @Column(name = "resolution_note", length = 1000)
    private String resolutionNote;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resolved_by_id")
    private UserEntity resolvedBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at")
    private Instant updatedAt;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    protected GradingReportEntity() {
        // required by JPA
    }

    public GradingReportEntity(ProjectEntity project,
                               TeamEntity team,
                               UserEntity reporter,
                               UserEntity reportedStudent,
                               ReportCategory category,
                               String description,
                               Instant createdAt) {
        this.project = project;
        this.team = team;
        this.reporter = reporter;
        this.reportedStudent = reportedStudent;
        this.category = category;
        this.description = description;
        this.status = ReportStatus.OPEN;
        this.createdAt = createdAt;
    }

    public void updateReview(ReportStatus status, String resolutionNote, UserEntity reviewer, Instant now) {
        this.status = status;
        this.resolutionNote = resolutionNote;
        this.updatedAt = now;
        if (status == ReportStatus.RESOLVED || status == ReportStatus.DISMISSED) {
            this.resolvedBy = reviewer;
            this.resolvedAt = now;
        } else {
            this.resolvedBy = null;
            this.resolvedAt = null;
        }
    }

    public Long getId() { return id; }
    public ProjectEntity getProject() { return project; }
    public TeamEntity getTeam() { return team; }
    public UserEntity getReporter() { return reporter; }
    public UserEntity getReportedStudent() { return reportedStudent; }
    public ReportCategory getCategory() { return category; }
    public String getDescription() { return description; }
    public ReportStatus getStatus() { return status; }
    public String getResolutionNote() { return resolutionNote; }
    public UserEntity getResolvedBy() { return resolvedBy; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public Instant getResolvedAt() { return resolvedAt; }
}
