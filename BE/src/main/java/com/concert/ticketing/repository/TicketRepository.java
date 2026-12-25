package com.concert.ticketing.repository;

import com.concert.ticketing.entity.Ticket;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TicketRepository extends JpaRepository<Ticket, Long> {

    List<Ticket> findByEventIdAndAvailabilityStatus(Long eventId, String availabilityStatus);

    List<Ticket> findByEventIdOrderById(Long eventId);

    List<Ticket> findByEventIdAndTicketTypeOrderByRowLabelAscSeatNumberAscIdAsc(
            Long eventId, String ticketType);

    List<Ticket> findByEventIdAndTicketTypeAndAvailabilityStatusOrderByIdAsc(
            Long eventId, String ticketType, String availabilityStatus);

    List<Ticket> findByBookingId(Long bookingId);

    long countByEventIdAndAvailabilityStatus(Long eventId, String availabilityStatus);

    long countByEventIdAndTicketType(Long eventId, String ticketType);

    long countByEventIdAndTicketTypeAndAvailabilityStatus(
            Long eventId, String ticketType, String availabilityStatus);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Ticket t WHERE t.id = :id")
    Optional<Ticket> findByIdWithPessimisticLock(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Ticket t WHERE t.id IN :ids ORDER BY t.id")
    List<Ticket> findAllByIdForUpdate(@Param("ids") List<Long> ids);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Ticket t WHERE t.booking.id = :bookingId ORDER BY t.id")
    List<Ticket> findAllByBookingIdForUpdate(@Param("bookingId") Long bookingId);

    @Query("""
            SELECT MIN(t.id) AS id,
                   t.event.id AS eventId,
                   t.ticketType AS name,
                   MAX(t.ticketSubtitle) AS subtitle,
                   MIN(t.price) AS price,
                   COUNT(t.id) AS totalQuantity,
                   SUM(CASE WHEN t.availabilityStatus = 'AVAILABLE' THEN 1 ELSE 0 END) AS availableQuantity
            FROM Ticket t
            WHERE t.event.id IN :eventIds
            GROUP BY t.event.id, t.ticketType
            ORDER BY t.event.id, MIN(t.price)
            """)
    List<TicketTierSummary> findTierSummaries(@Param("eventIds") List<Long> eventIds);
}
