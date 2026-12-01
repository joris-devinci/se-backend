package com.example.demo.controllers;

import com.example.demo.models.User;
import com.example.demo.models.dtos.RegistrationRequest;
import com.example.demo.repositories.CartRepository;
import com.example.demo.repositories.UserRepository;
import com.example.demo.services.PasswordService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthControllerTest {

    @Test
    void registrationRejectsDuplicateEmailWithoutSaving() {
        // Arrange: pretend that an account with this email already exists.
        UserRepository users = mock(UserRepository.class);
        CartRepository carts = mock(CartRepository.class);
        PasswordService passwords = mock(PasswordService.class);
        AuthController controller = new AuthController(users, carts, passwords);

        RegistrationRequest request = new RegistrationRequest(
                "Sherbal", "Al Khouri", "sherbal@example.com",
                "75001", "1", "test-password");

        when(users.findByEmailIgnoreCase("sherbal@example.com"))
                .thenReturn(Optional.of(new User()));

        // Act: try to register with the email that is already taken.
        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> controller.register(request));

        // Assert: reject the request and do not create any records.
        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        verify(users, never()).save(any(User.class));
        verify(users, never()).saveAndFlush(any(User.class));
        verifyNoInteractions(carts, passwords);
    }
}
