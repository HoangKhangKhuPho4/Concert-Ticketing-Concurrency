package com.concert.ticketing.dto;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UpdateProfileRequestTest {

    private static Validator validator;
    private static AutoCloseable validatorFactory;

    @BeforeAll
    static void setUpValidator() {
        var factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();
        validatorFactory = factory::close;
    }

    @AfterAll
    static void closeValidatorFactory() throws Exception {
        validatorFactory.close();
    }

    @Test
    void acceptsValidProfileAndOptionalFields() {
        var request = new UpdateProfileRequest(
                "Khang Nguyen",
                "+84",
                "0912345678",
                LocalDate.of(1998, 1, 1),
                "male",
                null);

        assertTrue(validator.validate(request).isEmpty());
        assertTrue(validator.validate(new UpdateProfileRequest("Khang", "+84", null, null, null, null)).isEmpty());
    }

    @Test
    void rejectsInvalidNamePhoneDateAndGender() {
        var request = new UpdateProfileRequest(
                " ",
                "84",
                "phone",
                LocalDate.now().plusDays(1),
                "unknown",
                null);

        assertFalse(validator.validate(request).isEmpty());
    }
}
