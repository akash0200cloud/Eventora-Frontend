
const express = require('express');
const fs = require('fs');

const Booking = require('../models/Booking');
const Event = require('../models/Event');
const User = require('../models/User');

const { protect, admin } = require('../middleware/auth');

const {
  sendBookingEmail,
  sendOTPEmail,
  sendPaymentInstructionsEmail,
  sendCancellationEmail,
  sendTicketEmail
} = require('../utils/email');

const generateTicketPDF = require('../utils/ticketGenerator');

const {
  allocateSeats,
  releaseSeats
} = require('../utils/seatAllocator');

const router = express.Router();


// Generate OTP
const generateOTP = () =>
  String(Math.floor(100000 + Math.random() * 900000));


// Generate PDF and send ticket email
const generateAndEmailTicket = async (bookingId) => {
  const booking = await Booking.findById(bookingId)
    .populate('eventId')
    .populate('userId', 'name email');

  if (!booking) {
    throw new Error('Booking not found');
  }

  if (!booking.eventId || !booking.userId) {
    throw new Error('Event or user information missing');
  }

  if (
    booking.status !== 'confirmed' ||
    booking.paymentStatus !== 'paid' ||
    !booking.seatNumbers ||
    booking.seatNumbers.length !== booking.persons
  ) {
    throw new Error('Booking is not ready for ticket generation');
  }

  if (!booking.ticketId) {
    throw new Error('Ticket ID is missing');
  }

  let pdfPath = booking.ticketPdfPath;

  // Generate PDF if it does not exist
  if (!pdfPath || !fs.existsSync(pdfPath)) {
    pdfPath = await generateTicketPDF(booking);

    booking.ticketPdfPath = pdfPath;
    booking.ticketGeneratedAt = new Date();

    await booking.save();
  }

  // Send ticket email only once
  if (!booking.ticketEmailSentAt) {
    const emailSent = await sendTicketEmail(
      booking.userId.email,
      booking.userId.name,
      booking.eventId.title,
      booking.ticketId,
      booking.seatNumbers,
      pdfPath
    );

    if (emailSent) {
      booking.ticketEmailSentAt = new Date();
      await booking.save();
    } else {
      console.error('Ticket email failed:', booking.ticketId);
    }
  }

  return booking;
};


// ========================================
// SEND BOOKING OTP
// POST /api/bookings/send-otp
// ========================================
router.post('/send-otp', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    const otp = generateOTP();

    user.bookingOtpCode = otp;
    user.bookingOtpExpires = Date.now() + 10 * 60 * 1000;

    await user.save();

    const emailSent = await sendOTPEmail(
      user.email,
      user.name,
      otp,
      'booking_verification'
    );

    if (!emailSent) {
      return res.status(500).json({
        message: 'Unable to send OTP email'
      });
    }

    return res.json({
      message: 'Booking OTP sent successfully.'
    });

  } catch (error) {
    console.error('OTP error:', error.message);

    return res.status(500).json({
      message: 'Failed to send booking OTP'
    });
  }
});


// ========================================
// CREATE BOOKING
// POST /api/bookings
// ========================================
router.post('/', protect, async (req, res) => {
  try {
    const { eventId, otp, persons = 1 } = req.body;

    if (!eventId) {
      return res.status(400).json({
        message: 'Event is required'
      });
    }

    const count = Number(persons);

    if (!Number.isInteger(count) || count < 1) {
      return res.status(400).json({
        message: 'Persons must be at least 1'
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    if (!otp) {
      return res.status(400).json({
        message: 'OTP is required'
      });
    }

    if (
      !user.bookingOtpCode ||
      !user.bookingOtpExpires ||
      user.bookingOtpExpires < Date.now()
    ) {
      return res.status(400).json({
        message: 'Booking OTP expired or missing.'
      });
    }

    if (user.bookingOtpCode !== String(otp).trim()) {
      return res.status(400).json({
        message: 'Invalid booking OTP'
      });
    }

    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        message: 'Event not found'
      });
    }

    if (event.availableSeats < count) {
      return res.status(400).json({
        message: 'Not enough seats available'
      });
    }

    const existing = await Booking.findOne({
      userId: req.user._id,
      eventId,
      status: {
        $in: ['pending', 'confirmed', 'awaiting_payment']
      }
    });

    if (existing) {
      return res.status(400).json({
        message: 'You already have an active booking for this event.'
      });
    }

    const amount = event.ticketPrice * count;

    const booking = await Booking.create({
      userId: req.user._id,
      eventId: event._id,
      persons: count,
      amount,

      status: event.ticketPrice === 0
        ? 'confirmed'
        : 'pending',

      paymentStatus: event.ticketPrice === 0
        ? 'paid'
        : 'not_paid'
    });

    // Clear OTP after successful booking creation
    user.bookingOtpCode = '';
    user.bookingOtpExpires = null;

    await user.save();

    if (event.ticketPrice === 0) {
      // Allocate seats
      await allocateSeats(booking._id);

      // Generate PDF and send ticket
      const ticketBooking = await generateAndEmailTicket(
        booking._id
      );

      await sendBookingEmail(
        user.email,
        user.name,
        event.title,
        event.date,
        event.location,
        0,
        'paid'
      );

      return res.status(201).json({
        message: 'Free booking confirmed. Ticket generated.',
        booking: ticketBooking
      });
    }

    return res.status(201).json({
      message: 'Booking requested! Awaiting admin confirmation.',
      booking
    });

  } catch (error) {
    console.error('Create booking error:', error.message);

    return res.status(500).json({
      message: 'Failed to create booking',
      error: error.message
    });
  }
});


// ========================================
// GET MY BOOKINGS
// GET /api/bookings/my
// ========================================
router.get('/my', protect, async (req, res) => {
  try {
    const query =
      req.user.role === 'admin'
        ? {}
        : { userId: req.user._id };

    const bookings = await Booking.find(query)
      .populate('userId', 'name email')
      .populate('eventId')
      .sort({ bookedAt: -1 });

    return res.json(bookings);

  } catch (error) {
    console.error('Fetch bookings error:', error.message);

    return res.status(500).json({
      message: 'Failed to fetch bookings'
    });
  }
});


// ========================================
// ADMIN CONFIRM BOOKING
// PUT /api/bookings/:id/confirm
// ========================================
router.put('/:id/confirm', protect, admin, async (req, res) => {
  try {
    const { paymentStatus } = req.body;

    const booking = await Booking.findById(req.params.id)
      .populate('eventId');

    if (!booking) {
      return res.status(404).json({
        message: 'Booking not found'
      });
    }

    const event = booking.eventId;

    if (!event) {
      return res.status(404).json({
        message: 'Event not found'
      });
    }

    const user = await User.findById(booking.userId);

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        message: 'Cancelled booking cannot be confirmed'
      });
    }

    if (paymentStatus === 'paid') {
      if (booking.paymentStatus === 'paid') {
        return res.status(400).json({
          message: 'Booking is already paid'
        });
      }

      // Admin must independently verify payment
      // before selecting paid.
      booking.paymentStatus = 'paid';
      booking.status = 'confirmed';

      booking.txnId =
        booking.txnId || `TXN-${Date.now()}`;

      await booking.save();

      // Allocate seats
      await allocateSeats(booking._id);

      // Generate PDF and email ticket
      const ticketBooking = await generateAndEmailTicket(
        booking._id
      );

      if (user) {
        await sendBookingEmail(
          user.email,
          user.name,
          event.title,
          event.date,
          event.location,
          booking.amount,
          'paid'
        );
      }

      return res.json({
        message: 'Booking confirmed. Seats allocated and ticket generated.',
        booking: ticketBooking
      });
    }

    if (paymentStatus === 'not_paid') {
      booking.paymentStatus = 'not_paid';
      booking.status = 'awaiting_payment';

      await booking.save();

      if (user) {
        await sendPaymentInstructionsEmail(
          user.email,
          user.name,
          event.title,
          event.date,
          event.location,
          booking.amount,
          {
            upiId: process.env.UPI_ID,
            upiName: process.env.UPI_NAME
          }
        );
      }

      return res.json({
        message: 'Payment instructions sent.',
        booking
      });
    }

    return res.status(400).json({
      message: 'Invalid payment status'
    });

  } catch (error) {
    console.error('Confirm booking error:', error.message);

    return res.status(500).json({
      message: 'Failed to confirm booking',
      error: error.message
    });
  }
});


// ========================================
// ADMIN REFUND PROCESSING
// PUT /api/bookings/:id/refund
// ========================================
router.put('/:id/refund', protect, admin, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('eventId');

    if (!booking) {
      return res.status(404).json({
        message: 'Booking not found'
      });
    }

    if (booking.refundStatus !== 'pending') {
      return res.status(400).json({
        message: 'No pending refund for this booking'
      });
    }

    booking.refundStatus = 'processed';
    booking.paymentStatus = 'refunded';

    await booking.save();

    const user = await User.findById(booking.userId);

    if (user && booking.eventId) {
      sendCancellationEmail(
        user.email,
        user.name,
        booking.eventId.title,
        booking.amount,
        true
      ).catch(error =>
        console.error('Refund email error:', error.message)
      );
    }

    return res.json({
      message: 'Refund marked as processed',
      booking
    });

  } catch (error) {
    console.error('Refund error:', error.message);

    return res.status(500).json({
      message: 'Failed to process refund'
    });
  }
});


// ========================================
// CANCEL BOOKING
// DELETE /api/bookings/:id
// ========================================
router.delete('/:id', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('eventId');

    if (!booking) {
      return res.status(404).json({
        message: 'Booking not found'
      });
    }

    const isOwner =
      booking.userId.toString() === req.user._id.toString();

    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'Not authorized'
      });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        message: 'Booking is already cancelled'
      });
    }

    const now = new Date();
    const bookedAt = new Date(booking.bookedAt);

    const hoursSinceBooking =
      (now - bookedAt) / (1000 * 60 * 60);

    const isRefundEligible =
      booking.paymentStatus === 'paid' &&
      hoursSinceBooking >= 0 &&
      hoursSinceBooking <= 24;

    // Release allocated seats
    if (booking.seatNumbers?.length > 0) {
      await releaseSeats(booking._id);
    }

    booking.status = 'cancelled';
    booking.cancelledAt = now;

    if (isRefundEligible) {
      booking.refundStatus = 'pending';
      booking.paymentStatus = 'refund_pending';

      booking.cancellationNote =
        'Cancelled within 24 hours — refund pending admin processing.';

    } else if (booking.paymentStatus === 'paid') {
      booking.refundStatus = 'none';

      booking.cancellationNote =
        'Cancelled after 24 hours — non-refundable.';
    }

    await booking.save();

    const user = await User.findById(booking.userId);

    if (user && booking.eventId) {
      sendCancellationEmail(
        user.email,
        user.name,
        booking.eventId.title,
        booking.amount,
        isRefundEligible
      ).catch(error =>
        console.error('Cancellation email error:', error.message)
      );
    }

    return res.json({
      message: isRefundEligible
        ? 'Booking cancelled. Refund is pending admin processing.'
        : 'Booking cancelled. No refund applicable.',

      refundEligible: isRefundEligible,
      booking
    });

  } catch (error) {
    console.error('Cancel booking error:', error.message);

    return res.status(500).json({
      message: 'Failed to cancel booking'
    });
  }
});


// ========================================
// DOWNLOAD TICKET PDF
// GET /api/bookings/ticket/:bookingId
// ========================================
router.get('/ticket/:bookingId', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        message: 'Booking not found'
      });
    }

    const isOwner =
      booking.userId.toString() === req.user._id.toString();

    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'Not authorized'
      });
    }

    if (
      booking.status !== 'confirmed' ||
      booking.paymentStatus !== 'paid' ||
      booking.refundStatus === 'processed'
    ) {
      return res.status(400).json({
        message: 'This ticket is not valid'
      });
    }

    if (
      !booking.ticketPdfPath ||
      !fs.existsSync(booking.ticketPdfPath)
    ) {
      return res.status(404).json({
        message: 'Ticket PDF not found'
      });
    }

    return res.download(
      booking.ticketPdfPath,
      `Eventora-Ticket-${booking.ticketId}.pdf`
    );

  } catch (error) {
    console.error('Ticket download error:', error.message);

    return res.status(500).json({
      message: 'Unable to download ticket'
    });
  }
});


// ========================================
// QR TICKET VERIFICATION (READ ONLY)
// GET /api/bookings/verify-ticket/:ticketId
// ========================================
router.get(
  '/verify-ticket/:ticketId',
  protect,
  admin,
  async (req, res) => {
    try {
      const booking = await Booking.findOne({
        ticketId: req.params.ticketId
      })
        .populate('userId', 'name email')
        .populate('eventId', 'title date location');

      if (!booking) {
        return res.status(404).json({
          valid: false,
          status: 'INVALID',
          message: 'Invalid ticket'
        });
      }

      if (
        booking.status !== 'confirmed' ||
        booking.paymentStatus !== 'paid' ||
        booking.refundStatus === 'processed'
      ) {
        return res.status(400).json({
          valid: false,
          status: 'INVALID',
          message: 'Ticket is cancelled, refunded or invalid'
        });
      }

      if (booking.ticketUsed) {
        return res.status(409).json({
          valid: false,
          status: 'ALREADY_USED',
          message: 'This ticket has already been scanned.',
          ticketUsedAt: booking.ticketUsedAt
        });
      }

      return res.json({
        valid: true,
        status: 'NOT_USED',
        message: 'Ticket is valid. Check-in is still required.',
        ticket: {
          ticketId: booking.ticketId,
          name: booking.userId?.name,
          email: booking.userId?.email,
          event: booking.eventId?.title,
          date: booking.eventId?.date,
          location: booking.eventId?.location,
          seats: booking.seatNumbers,
          persons: booking.persons
        }
      });

    } catch (error) {
      console.error('QR verification error:', error.message);

      return res.status(500).json({
        valid: false,
        status: 'ERROR',
        message: 'Ticket verification failed'
      });
    }
  }
);


// ========================================
// QR TICKET CHECK-IN (ONE-TIME ENTRY)
// POST /api/bookings/check-in/:ticketId
// ========================================
router.post(
  '/check-in/:ticketId',
  protect,
  admin,
  async (req, res) => {
    try {
      const booking = await Booking.findOne({
        ticketId: req.params.ticketId
      });

      if (!booking) {
        return res.status(404).json({
          valid: false,
          status: 'INVALID',
          message: 'Ticket not found'
        });
      }

      if (
        booking.status !== 'confirmed' ||
        booking.paymentStatus !== 'paid' ||
        booking.refundStatus === 'processed'
      ) {
        return res.status(400).json({
          valid: false,
          status: 'INVALID',
          message: 'Cancelled, refunded or unpaid ticket.'
        });
      }

      // Atomic update prevents two simultaneous scans
      // from accepting the same ticket.
      const updatedBooking = await Booking.findOneAndUpdate(
        {
          _id: booking._id,
          ticketUsed: { $ne: true },
          status: 'confirmed',
          paymentStatus: 'paid',
          refundStatus: { $ne: 'processed' }
        },
        {
          $set: {
            ticketUsed: true,
            ticketUsedAt: new Date()
          }
        },
        {
          new: true
        }
      )
        .populate('userId', 'name email')
        .populate('eventId', 'title date location');

      if (!updatedBooking) {
        return res.status(409).json({
          valid: false,
          status: 'ALREADY_USED',
          message: 'Ticket was already used or booking status changed.'
        });
      }

      return res.json({
        valid: true,
        status: 'VALID',
        message: 'Ticket verified. Entry allowed!',

        ticket: {
          ticketId: updatedBooking.ticketId,
          name: updatedBooking.userId?.name,
          email: updatedBooking.userId?.email,
          event: updatedBooking.eventId?.title,
          date: updatedBooking.eventId?.date,
          location: updatedBooking.eventId?.location,
          seats: updatedBooking.seatNumbers,
          persons: updatedBooking.persons,
          ticketUsed: updatedBooking.ticketUsed,
          ticketUsedAt: updatedBooking.ticketUsedAt
        }
      });

    } catch (error) {
      console.error('Ticket check-in error:', error.message);

      return res.status(500).json({
        valid: false,
        status: 'ERROR',
        message: 'Ticket check-in failed'
      });
    }
  }
);


module.exports = router;
