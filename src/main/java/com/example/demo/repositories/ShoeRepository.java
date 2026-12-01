package com.example.demo.repositories;

import com.example.demo.models.Shoe;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface ShoeRepository extends JpaRepository<Shoe, Long> {
    @Modifying
    @Query("update Shoe s set s.stock = s.stock - :amount where s.id = :id and s.stock >= :amount")
    int decreaseStockIfAvailable(Long id, int amount);
}