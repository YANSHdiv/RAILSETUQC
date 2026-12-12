package com.railsetu.repository;

import com.railsetu.domain.NotificationEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationEventRepository extends JpaRepository<NotificationEvent, Long> {
    List<NotificationEvent> findAllByOrderByCreatedAtDesc();
}
