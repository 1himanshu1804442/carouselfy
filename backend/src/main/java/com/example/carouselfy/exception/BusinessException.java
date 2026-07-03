package com.example.carouselfy.exception;

/**
 * Custom runtime exception to handle business logic violations.
 */
public class BusinessException extends RuntimeException {
    public BusinessException(String message) {
        super(message);
    }
}
