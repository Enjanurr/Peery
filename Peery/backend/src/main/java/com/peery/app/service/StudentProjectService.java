package com.peery.app.service;

import com.peery.app.dto.StudentProjectResponse;
import com.peery.app.dto.StudentSummaryResponse;
import com.peery.app.dto.StudentTeamOverviewResponse;
import com.peery.app.dto.StudentTeamResponse;
import com.peery.app.entity.ProjectEntity;
import com.peery.app.entity.TeamEntity;
import com.peery.app.entity.TeamMemberEntity;
import com.peery.app.entity.UserEntity;
import com.peery.app.exception.ApiException;
import com.peery.app.repository.TeamMemberRepository;
import com.peery.app.repository.UserRepository;
import com.peery.app.security.UserAuthCache;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class StudentProjectService {

    private final UserRepository userRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final EvaluationWindowPolicy windowPolicy;
    private final UserAuthCache userAuthCache;

    public StudentProjectService(UserRepository userRepository,
                                 TeamMemberRepository teamMemberRepository,
                                 EvaluationWindowPolicy windowPolicy) {
        this(userRepository, teamMemberRepository, windowPolicy, new UserAuthCache());
    }

    @Autowired
    public StudentProjectService(UserRepository userRepository,
                                 TeamMemberRepository teamMemberRepository,
                                 EvaluationWindowPolicy windowPolicy,
                                 UserAuthCache userAuthCache) {
        this.userRepository = userRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.windowPolicy = windowPolicy;
        this.userAuthCache = userAuthCache;
    }

    /** All teams the signed-in student belongs to, including their own roster entry, soonest deadline first. */
    @Transactional(readOnly = true)
    public List<StudentTeamOverviewResponse> listMyTeams(String email) {
        Long studentId = currentUserId(email);

        List<TeamMemberEntity> mine =
                teamMemberRepository.findByStudentIdWithTeamAndProject(studentId);
        if (mine.isEmpty()) {
            return List.of();
        }

        Set<Long> teamIds = mine.stream().map(m -> m.getTeam().getId()).collect(Collectors.toSet());
        Map<Long, List<StudentSummaryResponse>> membersByTeam = new HashMap<>();
        for (TeamMemberEntity member : teamMemberRepository.findByTeamIdsWithStudent(teamIds)) {
            membersByTeam
                    .computeIfAbsent(member.getTeam().getId(), k -> new ArrayList<>())
                    .add(StudentSummaryResponse.from(member.getStudent()));
        }

        return mine.stream()
                .sorted(Comparator.comparing(m -> m.getTeam().getProject().getEvalEndDate()))
                .map(m -> {
                    TeamEntity team = m.getTeam();
                    ProjectEntity project = team.getProject();
                    return new StudentTeamOverviewResponse(
                            team.getId(),
                            team.getName(),
                            project.getId(),
                            project.getTitle(),
                            project.getDescription(),
                            project.getEvalStartDate(),
                            project.getEvalEndDate(),
                            windowPolicy.stateOf(project),
                            membersByTeam.getOrDefault(team.getId(), List.of()));
                })
                .toList();
    }

    /** Projects the signed-in student belongs to, soonest deadline first. */
    @Transactional(readOnly = true)
    public List<StudentProjectResponse> listMyProjects(String email) {
        Long studentId = currentUserId(email);

        List<TeamMemberEntity> mine =
                teamMemberRepository.findByStudentIdWithTeamAndProject(studentId);
        if (mine.isEmpty()) {
            return List.of();
        }

        Set<Long> teamIds = mine.stream().map(m -> m.getTeam().getId()).collect(Collectors.toSet());

        Map<Long, List<StudentSummaryResponse>> teammatesByTeam = new HashMap<>();
        for (TeamMemberEntity member : teamMemberRepository.findByTeamIdsWithStudent(teamIds)) {
            if (member.getStudent().getId().equals(studentId)) {
                continue;
            }
            teammatesByTeam
                    .computeIfAbsent(member.getTeam().getId(), k -> new ArrayList<>())
                    .add(StudentSummaryResponse.from(member.getStudent()));
        }

        return mine.stream()
                .sorted(Comparator.comparing(m -> m.getTeam().getProject().getEvalEndDate()))
                .map(m -> {
                    TeamEntity team = m.getTeam();
                    ProjectEntity project = team.getProject();
                    return new StudentProjectResponse(
                            project.getId(),
                            project.getTitle(),
                            project.getDescription(),
                            project.getEvalStartDate(),
                            project.getEvalEndDate(),
                            new StudentTeamResponse(
                                    team.getId(),
                                    team.getName(),
                                    teammatesByTeam.getOrDefault(team.getId(), List.of())));
                })
                .toList();
    }

    private Long currentUserId(String email) {
        return userAuthCache.findIdByEmail(email)
                .orElseGet(() -> {
                    UserEntity student = userRepository.findByEmail(email)
                            .orElseThrow(() -> new ApiException(
                                    HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "User no longer exists"));
                    return student.getId();
                });
    }
}
