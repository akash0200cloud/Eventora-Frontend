
const express = require('express');
const router = express.Router();

const Booking = require('../models/Booking');
const { protect, admin } = require('../middleware/auth');

// GET /api/analytics
router.get('/', protect, admin, async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('eventId', 'title date location')
      .populate('userId', 'name email')
      .sort({ bookedAt: -1 });

    const totalBookings = bookings.length;

    const totalTickets = bookings.reduce(
      (sum, booking) => sum + Number(booking.persons || 1),
      0
    );

    const checkedInBookings = bookings.filter(
      booking => booking.ticketUsed === true
    );

    const checkedInTickets = checkedInBookings.reduce(
      (sum, booking) => sum + Number(booking.persons || 1),
      0
    );

    const pendingTickets = Math.max(
      totalTickets - checkedInTickets,
      0
    );

    const entryPercentage = totalTickets > 0
      ? Number(((checkedInTickets / totalTickets) * 100).toFixed(2))
      : 0;

    const paidBookings = bookings.filter(
      booking => booking.paymentStatus === 'paid'
    );

    const totalRevenue = paidBookings.reduce(
      (sum, booking) => sum + Number(booking.amount || 0),
      0
    );

    const eventMap = {};

    bookings.forEach(booking => {
      const event = booking.eventId;

      if (!event) return;

      const eventId = event._id.toString();

      if (!eventMap[eventId]) {
        eventMap[eventId] = {
          eventId,
          eventName: event.title || 'Untitled Event',
          totalTickets: 0,
          checkedIn: 0,
          pending: 0
        };
      }

      const persons = Number(booking.persons || 1);

      eventMap[eventId].totalTickets += persons;

      if (booking.ticketUsed === true) {
        eventMap[eventId].checkedIn += persons;
      } else {
        eventMap[eventId].pending += persons;
      }
    });

    res.status(200).json({
      success: true,
      summary: {
        totalBookings,
        totalTickets,
        checkedInTickets,
        pendingTickets,
        entryPercentage,
        totalRevenue
      },
      eventAnalytics: Object.values(eventMap),
      recentEntries: checkedInBookings.slice(0, 10).map(booking => ({
        ticketId: booking.ticketId,
        customerName: booking.userId?.name || 'Unknown',
        eventName: booking.eventId?.title || 'Unknown Event',
        checkedInAt: booking.ticketUsedAt || null
      }))
    });

  } catch (error) {
    console.error('Analytics Error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
      error: error.message
    });
  }
});

module.exports = router;
