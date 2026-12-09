
const express = require('express');
const router = express.Router();
const Razorpay = require('razorpay');
const crypto = require('crypto');
const fs = require('fs');

const Booking = require('../models/Booking');
const User = require('../models/User');
const Event = require('../models/Event');

const { protect } = require('../middleware/auth');

const {
    sendPaymentConfirmationEmail,
    sendTicketEmail
} = require('../utils/email');

const { allocateSeats } = require('../utils/seatAllocator');
const generateTicketPDF = require('../utils/ticketGenerator');

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

if (!keyId || !keySecret) {
    throw new Error(
        'Razorpay keys missing. Check server/.env'
    );
}

const razorpay = new Razorpay({
    key_id: keyId,
    key_secret: keySecret
});

// GENERATE PDF AND SEND TICKET EMAIL
const generateAndEmailTicket = async (bookingId) => {
    try {
        const booking = await Booking.findById(bookingId)
            .populate('eventId')
            .populate('userId');

        if (!booking) {
            throw new Error('Booking not found');
        }

        if (!booking.ticketId || !booking.seatNumbers?.length) {
            throw new Error('Ticket ID or seat numbers missing');
        }

        if (booking.ticketEmailSentAt) {
            return true;
        }

        let pdfPath = booking.ticketPdfPath;

        // Generate PDF if it does not already exist.
        if (!pdfPath || !fs.existsSync(pdfPath)) {
            pdfPath = await generateTicketPDF(booking);

            booking.ticketPdfPath = pdfPath;
            booking.ticketGeneratedAt = new Date();

            await booking.save();
        }

        const user = booking.userId;
        const event = booking.eventId;

        if (!user?.email) {
            throw new Error('User email not found');
        }

        const emailSent = await sendTicketEmail(
            user.email,
            user.name,
            event?.title || 'Event',
            booking.ticketId,
            booking.seatNumbers,
            pdfPath
        );

        if (emailSent) {
            booking.ticketEmailSentAt = new Date();
            await booking.save();

            console.log('Ticket email sent:', user.email);
            return true;
        }

        console.log('Ticket email was not sent');
        return false;

    } catch (error) {
        console.error('Ticket generation/email error:', error.message);
        return false;
    }
};

// CREATE RAZORPAY ORDER
router.post('/create-order', protect, async (req, res) => {
    try {
        const { bookingId } = req.body;

        if (!bookingId) {
            return res.status(400).json({
                message: 'Booking ID is required'
            });
        }

        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return res.status(404).json({
                message: 'Booking not found'
            });
        }

        if (booking.userId.toString() !== req.user.id) {
            return res.status(403).json({
                message: 'Not authorized'
            });
        }

        if (booking.status === 'cancelled') {
            return res.status(400).json({
                message: 'Cancelled booking cannot be paid'
            });
        }

        if (booking.status !== 'awaiting_payment') {
            return res.status(400).json({
                message: 'Booking is not approved for payment'
            });
        }

        if (booking.paymentStatus === 'paid') {
            return res.status(400).json({
                message: 'Booking already paid'
            });
        }

        const amountInPaise = Math.round(
            Number(booking.amount) * 100
        );

        if (
            !Number.isSafeInteger(amountInPaise) ||
            amountInPaise <= 0
        ) {
            return res.status(400).json({
                message: 'Invalid booking amount'
            });
        }

        const order = await razorpay.orders.create({
            amount: amountInPaise,
            currency: 'INR',
            receipt: `booking_${booking._id}`
        });

        booking.razorpayOrderId = order.id;
        await booking.save();

        return res.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId,
            upiId: process.env.UPI_ID || '',
            upiName: process.env.UPI_NAME || ''
        });

    } catch (error) {
        console.error('Create order error:', error.message);

        return res.status(500).json({
            message: 'Error creating payment order'
        });
    }
});

// VERIFY PAYMENT, ALLOCATE SEATS AND SEND TICKET
router.post('/verify', protect, async (req, res) => {
    try {
        const {
            bookingId,
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        } = req.body;

        if (
            !bookingId ||
            !razorpay_order_id ||
            !razorpay_payment_id ||
            !razorpay_signature
        ) {
            return res.status(400).json({
                message: 'All payment details are required'
            });
        }

        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return res.status(404).json({
                message: 'Booking not found'
            });
        }

        if (booking.userId.toString() !== req.user.id) {
            return res.status(403).json({
                message: 'Not authorized'
            });
        }

        // Handle retry if payment was already verified.
        if (booking.paymentStatus === 'paid') {
            if (booking.txnId !== razorpay_payment_id) {
                return res.status(400).json({
                    message: 'Booking already paid with another transaction'
                });
            }

            const allocatedBooking = await allocateSeats(booking._id);

            await generateAndEmailTicket(booking._id);

            const latestBooking = await Booking.findById(
                allocatedBooking._id
            );

            return res.json({
                message: 'Payment already verified. Ticket processing checked.',
                booking: latestBooking
            });
        }

        if (booking.status === 'cancelled') {
            return res.status(400).json({
                message: 'Cancelled booking cannot be confirmed'
            });
        }

        if (booking.status !== 'awaiting_payment') {
            return res.status(400).json({
                message: 'Booking is not approved for payment'
            });
        }

        if (booking.razorpayOrderId !== razorpay_order_id) {
            return res.status(400).json({
                message: 'Payment order does not match booking'
            });
        }

        // VERIFY RAZORPAY SIGNATURE
        const expectedSignature = crypto
            .createHmac('sha256', keySecret)
            .update(
                `${razorpay_order_id}|${razorpay_payment_id}`
            )
            .digest('hex');

        const received = Buffer.from(
            razorpay_signature,
            'hex'
        );

        const expected = Buffer.from(
            expectedSignature,
            'hex'
        );

        if (
            received.length !== expected.length ||
            !crypto.timingSafeEqual(received, expected)
        ) {
            return res.status(400).json({
                message: 'Invalid payment signature'
            });
        }

        // VERIFY PAYMENT DIRECTLY WITH RAZORPAY
        let payment = await razorpay.payments.fetch(
            razorpay_payment_id
        );

        if (
            payment.order_id !== razorpay_order_id ||
            payment.currency !== 'INR' ||
            payment.amount !== Math.round(
                Number(booking.amount) * 100
            )
        ) {
            return res.status(400).json({
                message: 'Payment details do not match'
            });
        }

        // Capture authorized payment.
        if (payment.status === 'authorized') {
            payment = await razorpay.payments.capture(
                razorpay_payment_id,
                payment.amount,
                'INR'
            );
        }

        if (payment.status !== 'captured') {
            return res.status(400).json({
                message: `Payment not captured. Status: ${payment.status}`
            });
        }

        const event = await Event.findById(booking.eventId);

        if (!event) {
            return res.status(404).json({
                message: 'Event not found'
            });
        }

        // SAVE VERIFIED PAYMENT
        booking.paymentStatus = 'paid';
        booking.txnId = razorpay_payment_id;
        booking.status = 'confirmed';

        await booking.save();

        // AUTOMATIC SEAT ALLOCATION
        const allocatedBooking = await allocateSeats(
            booking._id
        );

        // SEND PAYMENT CONFIRMATION EMAIL
        const user = await User.findById(booking.userId);

        if (user?.email) {
            sendPaymentConfirmationEmail(
                user.email,
                user.name,
                event.title,
                booking.amount,
                razorpay_payment_id
            ).catch(error => {
                console.error(
                    'Payment confirmation email error:',
                    error.message
                );
            });
        }

        // GENERATE QR PDF AND EMAIL IT
        await generateAndEmailTicket(booking._id);

        const latestBooking = await Booking.findById(
            allocatedBooking._id
        );

        return res.json({
            message: 'Payment verified, seats allotted and ticket processing completed!',
            booking: latestBooking
        });

    } catch (error) {
        console.error(
            'Payment verification error:',
            error.message
        );

        return res.status(500).json({
            message: 'Payment verification failed',
            error: error.message
        });
    }
});

module.exports = router;
