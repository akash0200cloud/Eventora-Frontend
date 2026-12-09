
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    eventId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },

    persons: {
        type: Number,
        default: 1,
        min: 1
    },

    amount: {
        type: Number,
        default: 0
    },

    status: {
        type: String,
        enum: [
            'pending',
            'confirmed',
            'cancelled',
            'awaiting_payment'
        ],
        default: 'pending'
    },

    paymentStatus: {
        type: String,
        enum: [
            'not_paid',
            'paid',
            'refund_pending',
            'refunded'
        ],
        default: 'not_paid'
    },

    razorpayOrderId: {
        type: String,
        default: ''
    },

    txnId: {
        type: String,
        default: ''
    },

    seatNumbers: {
        type: [Number],
        default: []
    },

    ticketId: {
        type: String,
        unique: true,
        sparse: true
    },

    ticketPdfPath: {
        type: String,
        default: ''
    },

    ticketGeneratedAt: {
        type: Date,
        default: null
    },

    ticketEmailSentAt: {
        type: Date,
        default: null
    },

    // Ticket check-in tracking
    ticketUsed: {
        type: Boolean,
        default: false
    },

    ticketUsedAt: {
        type: Date,
        default: null
    },

    bookedAt: {
        type: Date,
        default: Date.now
    },

    cancelledAt: {
        type: Date,
        default: null
    },

    refundStatus: {
        type: String,
        enum: ['none', 'pending', 'processed'],
        default: 'none'
    },

    cancellationNote: {
        type: String,
        default: ''
    }

}, {
    timestamps: true
});

module.exports = mongoose.model('Booking', bookingSchema);
