package com.concert.ticketing.exception;

public class WebhookNotConfiguredException extends RuntimeException {

    public WebhookNotConfiguredException(String message) {
        super(message);
    }
}
