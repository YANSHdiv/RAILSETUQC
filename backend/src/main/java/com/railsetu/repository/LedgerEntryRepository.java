package com.railsetu.repository;

import com.railsetu.domain.LedgerEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, Long> {
    List<LedgerEntry> findAllByOrderBySequenceNoAsc();
    Optional<LedgerEntry> findTopByOrderBySequenceNoDesc();
}
