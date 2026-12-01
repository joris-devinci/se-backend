package com.example.demo.repositories;

import com.example.demo.models.Cart;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface CartRepository extends JpaRepository<Cart, Long> {
	Cart findByUser_Id(Long userId);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select c from Cart c where c.user.id = :userId")
	Cart findForUpdateByUserId(Long userId);
}