package com.concert.ticketing.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class KafkaTopicConfig {

    public static final String ORDER_CREATED_TOPIC = "ticketflow.order.created";
    public static final String ORDER_CREATED_DLQ = "ticketflow.order.created.dlq";
    public static final String PAYMENT_SUCCEEDED_TOPIC = "ticketflow.payment.succeeded";
    public static final String PAYMENT_SUCCEEDED_DLQ = "ticketflow.payment.succeeded.dlq";

    @Bean
    public NewTopic orderCreatedTopic() {
        return TopicBuilder.name(ORDER_CREATED_TOPIC)
                .partitions(3)
                .replicas(1)
                .build();
    }

    @Bean
    public NewTopic orderCreatedDlq() {
        return TopicBuilder.name(ORDER_CREATED_DLQ)
                .partitions(1)
                .replicas(1)
                .build();
    }

    @Bean
    public NewTopic paymentSucceededTopic() {
        return TopicBuilder.name(PAYMENT_SUCCEEDED_TOPIC)
                .partitions(3)
                .replicas(1)
                .build();
    }

    @Bean
    public NewTopic paymentSucceededDlq() {
        return TopicBuilder.name(PAYMENT_SUCCEEDED_DLQ)
                .partitions(1)
                .replicas(1)
                .build();
    }
}

