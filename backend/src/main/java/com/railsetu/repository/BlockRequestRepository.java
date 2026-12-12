package com.railsetu.repository;

import com.railsetu.domain.BlockRequest;
import com.railsetu.domain.BlockStatus;
import com.railsetu.domain.Department;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface BlockRequestRepository extends JpaRepository<BlockRequest, Long> {
    Optional<BlockRequest> findByRequestCode(String requestCode);
    List<BlockRequest> findAllByOrderByFiledAtDesc();
    List<BlockRequest> findByDepartmentOrderByFiledAtDesc(Department department);
    List<BlockRequest> findByStatus(BlockStatus status);
}
