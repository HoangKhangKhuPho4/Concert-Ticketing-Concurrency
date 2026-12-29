package com.concert.ticketing.repository;

import com.concert.ticketing.entity.Booking;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @Query("""
            SELECT b FROM Booking b
            JOIN FETCH b.event e
            JOIN FETCH e.venue v
            WHERE b.user.id = :userId
            ORDER BY b.bookingDate DESC
            """)
    List<Booking> findByUserIdWithDetails(@Param("userId") Long userId);

    @Query("""
            SELECT b FROM Booking b
            JOIN FETCH b.event e
            JOIN FETCH e.venue v
            WHERE b.user.id = :userId
              AND b.bookingStatus IN :statuses
            ORDER BY b.bookingDate DESC
            """)
    List<Booking> findByUserIdAndStatusInWithDetails(
            @Param("userId") Long userId,
            @Param("statuses") List<String> statuses);

    @Query("""
            SELECT b.id AS bookingId,
                   b.bookingStatus AS bookingStatus,
                   b.totalAmount AS totalAmount,
                   b.numberOfTickets AS numberOfTickets,
                   b.bookingDate AS bookingDate,
                   b.expiresAt AS expiresAt,
                   e.id AS eventId,
                   e.title AS eventTitle,
                   e.imageUrl AS eventImageUrl,
                   e.startDate AS startDate,
                   v.venueName AS venueName,
                   v.city AS city
            FROM Booking b
            JOIN b.event e
            JOIN e.venue v
            WHERE b.user.id = :userId
              AND (:statuses IS NULL OR b.bookingStatus IN :statuses)
            ORDER BY b.bookingDate DESC
            """)
    List<BookingSummaryProjection> findBookingSummariesByUser(
            @Param("userId") Long userId,
            @Param("statuses") List<String> statuses);

    Optional<Booking> findByLockToken(String lockToken);

    List<Booking> findByBookingStatusAndExpiresAtBefore(String bookingStatus, LocalDateTime cutoff);

    long countByEventId(Long eventId);

    long countByEventIdAndBookingStatus(Long eventId, String bookingStatus);

    @Query("SELECT SUM(b.totalAmount) FROM Booking b WHERE b.event.id = :eventId AND b.bookingStatus = 'PAID'")
    java.math.BigDecimal sumPaidRevenueByEventId(@Param("eventId") Long eventId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Booking b WHERE b.id = :id")
    Optional<Booking> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            SELECT b.id FROM Booking b
            WHERE (b.bookingStatus = 'HOLDING' AND b.expiresAt <= :now)
               OR (b.bookingStatus = 'PENDING_PAYMENT' AND b.expiresAt <= :paymentCutoff)
            ORDER BY b.id
            """)
    List<Long> findExpiredIds(
            @Param("now") LocalDateTime now,
            @Param("paymentCutoff") LocalDateTime paymentCutoff,
            Pageable pageable);

    @Query("""
            SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END
            FROM Booking b
            WHERE b.user.id = :userId AND b.event.id = :eventId
              AND ((b.bookingStatus = 'HOLDING' AND b.expiresAt > :now)
                OR (b.bookingStatus = 'PENDING_PAYMENT' AND b.expiresAt > :paymentCutoff))
            """)
    boolean existsActiveBooking(
            @Param("userId") Long userId,
            @Param("eventId") Long eventId,
            @Param("now") LocalDateTime now,
            @Param("paymentCutoff") LocalDateTime paymentCutoff);
}
