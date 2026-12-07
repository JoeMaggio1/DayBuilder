package com.daybuilder.repository;

import com.daybuilder.model.Task;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TaskRepository extends JpaRepository<Task, Long> {

    long countByCompletedTrue();

    // Get only the tasks belonging to the signed-in user
    // Load each task's category in the same query (used in the JSON)
    @EntityGraph(attributePaths = "category")
    List<Task> findByOwnerIdOrderByIdAsc(Long ownerId);

    // Find a task only if it belongs to the signed-in user
    @EntityGraph(attributePaths = "category")
    Optional<Task> findByIdAndOwnerId(Long id, Long ownerId);

    // Per-category task totals for one user:
    // each row is [categoryId, taskCount, completedCount]
    @Query("""
        SELECT t.category.id,
               COUNT(t),
               SUM(CASE WHEN t.completed = true THEN 1 ELSE 0 END)
        FROM Task t
        WHERE t.owner.id = :userId AND t.category IS NOT NULL
        GROUP BY t.category.id
    """)
    List<Object[]> countTasksByCategory(@Param("userId") Long userId);

    // Remove category assignments when a category is deleted
    @Modifying
    @Query("""
        UPDATE Task t
        SET t.category = null
        WHERE t.category.id = :categoryId
    """)
    int clearCategoryAssignments(
        @Param("categoryId") Long categoryId
    );

    // DAYB-93: Delete completed tasks owned by the current user.
    // flush/clear keep the persistence context in sync with the bulk delete.
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM Task t WHERE t.completed = true AND t.owner.id = :userId")
    int deleteCompletedTasks(@Param("userId") Long userId);
}
