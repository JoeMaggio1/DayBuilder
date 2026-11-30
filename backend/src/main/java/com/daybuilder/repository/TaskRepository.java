package com.daybuilder.repository;

import com.daybuilder.model.Task;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TaskRepository extends JpaRepository<Task, Long> {

    // Get only the tasks belonging to the signed-in user
    List<Task> findByOwnerIdOrderByIdAsc(Long ownerId);

    // Find a task only if it belongs to the signed-in user
    Optional<Task> findByIdAndOwnerId(Long id, Long ownerId);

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
