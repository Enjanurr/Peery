package com.peery.app.repository;

import com.peery.app.entity.UserProfileEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

public interface UserProfileRepository extends JpaRepository<UserProfileEntity, Long> {

    /** Concurrency-safe upsert so simultaneous first-time profile saves cannot race on user_profiles_pkey. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = """
            INSERT INTO user_profiles (user_id, student_number, program, employee_code, department, updated_at)
            VALUES (:userId, :studentNumber, :program, :employeeCode, :department, :updatedAt)
            ON CONFLICT (user_id) DO UPDATE SET
                student_number = EXCLUDED.student_number,
                program = EXCLUDED.program,
                employee_code = EXCLUDED.employee_code,
                department = EXCLUDED.department,
                updated_at = EXCLUDED.updated_at
            """, nativeQuery = true)
    void upsert(@Param("userId") Long userId,
                @Param("studentNumber") String studentNumber,
                @Param("program") String program,
                @Param("employeeCode") String employeeCode,
                @Param("department") String department,
                @Param("updatedAt") Instant updatedAt);
}