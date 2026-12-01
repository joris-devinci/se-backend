package com.example.demo.controllers;

import com.example.demo.models.Cart;
import com.example.demo.models.User;
import com.example.demo.models.dtos.LoginRequest;
import com.example.demo.models.dtos.RegistrationRequest;
import com.example.demo.repositories.CartRepository;
import com.example.demo.repositories.UserRepository;
import com.example.demo.services.PasswordService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthControllerTest {

    @Test
    void loginInvalidatesOldSessionBeforeCreatingNewSession() {
        // Arrange: valid credentials and a request with an existing session.
        UserRepository users = mock(UserRepository.class);
        CartRepository carts = mock(CartRepository.class);
        PasswordService passwords = mock(PasswordService.class);
        AuthController controller = new AuthController(users, carts, passwords);
        HttpServletRequest request = mock(HttpServletRequest.class);
        HttpSession oldSession = mock(HttpSession.class);
        HttpSession newSession = mock(HttpSession.class);

        User user = new User();
        user.setId(42L);
        user.setPassword("stored-password-hash");
        LoginRequest credentials = new LoginRequest(
                "sherbal@example.com", "test-password");

        when(users.findByEmailIgnoreCase("sherbal@example.com"))
                .thenReturn(Optional.of(user));
        when(passwords.matches("test-password", "stored-password-hash"))
                .thenReturn(true);
        when(request.getSession(false)).thenReturn(oldSession);
        when(request.getSession(true)).thenReturn(newSession);

        // Act: log in again while the old session exists.
        controller.login(credentials, request);

        // Assert: discard the old session before authenticating the new one.
        InOrder order = inOrder(oldSession, request, newSession);
        order.verify(oldSession).invalidate();
        order.verify(request).getSession(true);
        order.verify(newSession).setAttribute("userId", 42L);
        verify(oldSession, never()).setAttribute(anyString(), any());
    }

    @Test
    void currentUserRejectsRequestWithoutSession() {
        // Arrange: the request has no session.
        UserRepository users = mock(UserRepository.class);
        CartRepository carts = mock(CartRepository.class);
        PasswordService passwords = mock(PasswordService.class);
        AuthController controller = new AuthController(users, carts, passwords);
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getSession(false)).thenReturn(null);

        // Act: request the profile without being logged in.
        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> controller.me(request));

        // Assert: reject the request without creating a session or loading a user.
        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
        verify(request, never()).getSession(true);
        verifyNoInteractions(users, carts, passwords);
    }

    @Test
    void loginRejectsWrongPasswordWithoutCreatingSession() {
        // Arrange: the account exists, but the password does not match.
        UserRepository users = mock(UserRepository.class);
        CartRepository carts = mock(CartRepository.class);
        PasswordService passwords = mock(PasswordService.class);
        AuthController controller = new AuthController(users, carts, passwords);
        HttpServletRequest request = mock(HttpServletRequest.class);

        User user = new User();
        user.setId(42L);
        user.setPassword("stored-password-hash");
        LoginRequest credentials = new LoginRequest(
                "sherbal@example.com", "wrong-password");

        when(users.findByEmailIgnoreCase("sherbal@example.com"))
                .thenReturn(Optional.of(user));
        when(passwords.matches("wrong-password", "stored-password-hash"))
                .thenReturn(false);

        // Act: attempt to log in with the incorrect password.
        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> controller.login(credentials, request));

        // Assert: reject login before reading or creating a session.
        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
        verify(passwords).matches("wrong-password", "stored-password-hash");
        verifyNoInteractions(request, carts);
    }

    @Test
    void loginRejectsUnknownEmailWithoutCreatingSession() {
        // Arrange: no account exists for the submitted email.
        UserRepository users = mock(UserRepository.class);
        CartRepository carts = mock(CartRepository.class);
        PasswordService passwords = mock(PasswordService.class);
        AuthController controller = new AuthController(users, carts, passwords);
        HttpServletRequest request = mock(HttpServletRequest.class);
        LoginRequest credentials = new LoginRequest(
                "unknown@example.com", "test-password");

        when(users.findByEmailIgnoreCase("unknown@example.com"))
                .thenReturn(Optional.empty());

        // Act: attempt to log in with an email that is not registered.
        ResponseStatusException error = assertThrows(
                ResponseStatusException.class,
                () -> controller.login(credentials, request));

        // Assert: reject login without checking a password or creating a session.
        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
        verify(users).findByEmailIgnoreCase("unknown@example.com");
        verifyNoInteractions(passwords, request, carts);
    }

    @Test
    void loginWithValidCredentialsCreatesSession() {
        // Arrange: an existing user and a password that matches their hash.
        UserRepository users = mock(UserRepository.class);
        CartRepository carts = mock(CartRepository.class);
        PasswordService passwords = mock(PasswordService.class);
        AuthController controller = new AuthController(users, carts, passwords);
        HttpServletRequest request = mock(HttpServletRequest.class);
        HttpSession session = mock(HttpSession.class);

        User user = new User();
        user.setId(42L);
        user.setPassword("stored-password-hash");
        LoginRequest credentials = new LoginRequest(
                "sherbal@example.com", "test-password");

        when(users.findByEmailIgnoreCase("sherbal@example.com"))
                .thenReturn(Optional.of(user));
        when(passwords.matches("test-password", "stored-password-hash"))
                .thenReturn(true);
        when(request.getSession(false)).thenReturn(null);
        when(request.getSession(true)).thenReturn(session);

        // Act: log in with the valid credentials.
        Map<String, String> response = controller.login(credentials, request);

        // Assert: return success and store the authenticated user ID in a session.
        assertEquals("Logged in successfully.", response.get("message"));
        verify(passwords).matches("test-password", "stored-password-hash");
        verify(request).getSession(true);
        verify(session).setAttribute("userId", 42L);
        verifyNoInteractions(carts);
    }

    @Test
    void registrationSavesPasswordHashInsteadOfPlainPassword() {
        // Arrange: the password service returns a known value for this password.
        UserRepository users = mock(UserRepository.class);
        CartRepository carts = mock(CartRepository.class);
        PasswordService passwords = mock(PasswordService.class);
        AuthController controller = new AuthController(users, carts, passwords);

        RegistrationRequest request = new RegistrationRequest(
                "Sherbal", "Al Khouri", "sherbal@example.com",
                "75001", "1", "test-password");

        when(users.findByEmailIgnoreCase("sherbal@example.com"))
                .thenReturn(Optional.empty());
        when(passwords.hash("test-password")).thenReturn("test-password-hash");
        when(users.saveAndFlush(any(User.class))).thenAnswer(invocation -> {
            User savedUser = invocation.getArgument(0);
            savedUser.setId(42L);
            return savedUser;
        });

        // Act: register the user with the plain password from the request.
        controller.register(request);

        // Assert: hash the submitted password and save the returned value.
        verify(passwords).hash("test-password");
        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(users).saveAndFlush(userCaptor.capture());
        assertEquals("test-password-hash", userCaptor.getValue().getPassword());
    }

    @Test
    void registrationNormalizesEmailBeforeLookupAndSaving() {
        // Arrange: the submitted email contains spaces and uppercase letters.
        UserRepository users = mock(UserRepository.class);
        CartRepository carts = mock(CartRepository.class);
        PasswordService passwords = mock(PasswordService.class);
        AuthController controller = new AuthController(users, carts, passwords);

        RegistrationRequest request = new RegistrationRequest(
                "Sherbal", "Al Khouri", "  SHERBAL@Example.COM  ",
                "75001", "1", "test-password");

        when(users.findByEmailIgnoreCase("sherbal@example.com"))
                .thenReturn(Optional.empty());
        when(passwords.hash("test-password")).thenReturn("test-password-hash");
        when(users.saveAndFlush(any(User.class))).thenAnswer(invocation -> {
            User savedUser = invocation.getArgument(0);
            savedUser.setId(42L);
            return savedUser;
        });

        // Act: register using the unnormalized email.
        controller.register(request);

        // Assert: both the lookup and the saved user use the normalized email.
        verify(users).findByEmailIgnoreCase("sherbal@example.com");
        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(users).saveAndFlush(userCaptor.capture());
        assertEquals("sherbal@example.com", userCaptor.getValue().getEmail());
    }

    @Test
    void registrationSavesUserAndCreatesCart() {
        // Arrange: the email is available, and saving assigns a user ID.
        UserRepository users = mock(UserRepository.class);
        CartRepository carts = mock(CartRepository.class);
        PasswordService passwords = mock(PasswordService.class);
        AuthController controller = new AuthController(users, carts, passwords);

        RegistrationRequest request = new RegistrationRequest(
                "Sherbal", "Al Khouri", "sherbal@example.com",
                "75001", "1", "test-password");

        when(users.findByEmailIgnoreCase("sherbal@example.com"))
                .thenReturn(Optional.empty());
        when(passwords.hash("test-password")).thenReturn("test-password-hash");
        when(users.saveAndFlush(any(User.class))).thenAnswer(invocation -> {
            User savedUser = invocation.getArgument(0);
            savedUser.setId(42L);
            return savedUser;
        });

        // Act: register a new account.
        var response = controller.register(request);

        // Assert: return the ID assigned when the user was saved.
        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        Map<?, ?> body = assertInstanceOf(Map.class, response.getBody());
        assertEquals(42L, body.get("id"));

        // Capture the objects passed to the repositories for saving.
        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        ArgumentCaptor<Cart> cartCaptor = ArgumentCaptor.forClass(Cart.class);
        verify(users).saveAndFlush(userCaptor.capture());
        verify(carts).save(cartCaptor.capture());

        User savedUser = userCaptor.getValue();
        Cart savedCart = cartCaptor.getValue();
        assertEquals("Sherbal Al Khouri", savedUser.getName());
        assertEquals("sherbal@example.com", savedUser.getEmail());
        assertSame(savedUser, savedCart.getUser());
        assertSame(savedCart, savedUser.getCart());
        assertNotNull(savedCart.getCartItems());
        assertTrue(savedCart.getCartItems().isEmpty());
    }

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
