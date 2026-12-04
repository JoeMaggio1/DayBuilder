package com.daybuilder.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "tasks")
// categoryName/categoryColor are output-only; ignore them if a client
// echoes them back in a PUT.
@JsonIgnoreProperties(value = {"categoryName", "categoryColor"}, allowGetters = true)
public class Task {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column
    private String description;

    @Column(nullable = false)
    private boolean completed;

    @Column(name = "scheduled_date")
    private LocalDate scheduledDate;

    @Column(name = "scheduled_time")
    private LocalTime scheduledTime;

    // DAYB-88: Each task belongs to one user (foreign key column "user_id").
    // @JsonIgnore keeps the owner (and their password hash) out of task JSON.
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User owner;


    // DAYB: Optional category for each task
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = true)
    private Category category;

    // Category id sent by the client on create/update. Not stored on its
    // own: TaskService checks the user owns that category and sets
    // "category" from it.
    @Transient
    private Long requestedCategoryId;


    protected Task() {
        // Required by JPA
    }

    public Task(Long id, String title,
                String description, boolean completed) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.completed = completed;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public boolean isCompleted() {
        return completed;
    }

    public void setCompleted(boolean completed) {
        this.completed = completed;
    }

    // DAYB-88
    public User getOwner() {
        return owner;
    }

    // DAYB-88
    public void setOwner(User owner) {
        this.owner = owner;
    }

    public Category getCategory() {
        return category;
    }

    public void setCategory(Category category) {
        this.category = category;
    }

    // JSON: the task's category id (null when uncategorized).
    @JsonProperty("categoryId")
    public Long getCategoryId() {
        return category != null ? category.getId() : requestedCategoryId;
    }

    @JsonProperty("categoryId")
    public void setCategoryId(Long categoryId) {
        this.requestedCategoryId = categoryId;
    }

    // JSON: the task's category name, so the UI does not need a lookup.
    @JsonProperty("categoryName")
    public String getCategoryName() {
        return category != null ? category.getName() : null;
    }

    // JSON: the category's color, used by the calendar and task cards.
    @JsonProperty("categoryColor")
    public String getCategoryColor() {
        return category != null ? category.getColor() : null;
    }


    public LocalDate getScheduledDate() {
        return scheduledDate;
    }

    public void setScheduledDate(LocalDate scheduledDate) {
        this.scheduledDate = scheduledDate;
    }

    public LocalTime getScheduledTime() {
        return scheduledTime;
    }

    public void setScheduledTime(LocalTime scheduledTime) {
        this.scheduledTime = scheduledTime;
    }

}
