package com.peery.app.repository;

import com.peery.app.dto.ProjectCountRow;
import com.peery.app.entity.GradingReportEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface GradingReportRepository extends JpaRepository<GradingReportEntity, Long> {

    @Query("select r from GradingReportEntity r "
            + "left join fetch r.reportedStudent "
            + "left join fetch r.team "
            + "where r.project.id = :projectId and r.reporter.id = :reporterId "
            + "order by r.createdAt desc, r.id desc")
    List<GradingReportEntity> findMineWithDetails(@Param("projectId") Long projectId,
                                                  @Param("reporterId") Long reporterId);

    @Query("select r from GradingReportEntity r "
            + "join fetch r.reporter "
            + "left join fetch r.reportedStudent "
            + "left join fetch r.team "
            + "left join fetch r.resolvedBy "
            + "where r.project.id = :projectId "
            + "order by r.createdAt desc, r.id desc")
    List<GradingReportEntity> findByProjectIdWithDetails(@Param("projectId") Long projectId);

    @Query("select r from GradingReportEntity r "
            + "join fetch r.reporter "
            + "left join fetch r.reportedStudent "
            + "left join fetch r.team "
            + "left join fetch r.resolvedBy "
            + "where r.id = :id and r.project.id = :projectId")
    Optional<GradingReportEntity> findByIdAndProjectIdWithDetails(@Param("id") Long id,
                                                                  @Param("projectId") Long projectId);

    @Query("select new com.peery.app.dto.ProjectCountRow(r.project.id, count(r)) "
            + "from GradingReportEntity r "
            + "where r.project.id in :projectIds "
            + "and r.status in (com.peery.app.entity.ReportStatus.OPEN, com.peery.app.entity.ReportStatus.UNDER_REVIEW) "
            + "group by r.project.id")
    List<ProjectCountRow> countOpenByProjectIds(@Param("projectIds") Collection<Long> projectIds);

    @Query("select count(r) from GradingReportEntity r "
            + "where r.project.id = :projectId "
            + "and r.status in (com.peery.app.entity.ReportStatus.OPEN, com.peery.app.entity.ReportStatus.UNDER_REVIEW)")
    long countOpenByProjectId(@Param("projectId") Long projectId);
}
