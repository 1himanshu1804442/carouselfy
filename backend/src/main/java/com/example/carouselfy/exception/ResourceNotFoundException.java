package com.example.carouselfy.exception;

/**
 * Custom runtime exception to handle resources that are not found.
 */
public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}
