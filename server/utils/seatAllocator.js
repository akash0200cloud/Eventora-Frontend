
const mongoose = require('mongoose');
const crypto = require('crypto');

const Booking = require('../models/Booking');
const Event = require('../models/Event');

const allocateSeats = async (bookingId) => {
    const session = await mongoose.startSession();

    let result;

    try {
        await session.withTransaction(async () => {
            const booking = await Booking.findById(bookingId).session(session);

            if (!booking) {
                throw new Error('Booking not found');
            }

            // Prevent duplicate allocation if called again.
            if (
                booking.seatNumbers &&
                booking.seatNumbers.length === booking.persons
            ) {
                result = booking;
                return;
            }

            const event = await Event.findById(booking.eventId).session(session);

            if (!event) {
                throw new Error('Event not found');
            }

            const count = Number(booking.persons || 1);
            const allocated = new Set(event.allocatedSeatNumbers || []);

            const availableNumbers = [];

            for (let seat = 1; seat <= event.totalSeats; seat++) {
                if (!allocated.has(seat)) {
                    availableNumbers.push(seat);
                }

                if (availableNumbers.length === count) break;
            }

            if (availableNumbers.length < count) {
                throw new Error('Not enough seats available');
            }

            // Atomic event update inside the transaction.
            const updatedEvent = await Event.findOneAndUpdate(
                {
                    _id: event._id,
                    availableSeats: { $gte: count },
                    allocatedSeatNumbers: { $nin: availableNumbers }
                },
                {
                    $addToSet: {
                        allocatedSeatNumbers: { $each: availableNumbers }
                    },
                    $inc: {
                        availableSeats: -count
                    }
                },
                {
                    new: true,
                    session
                }
            );

            if (!updatedEvent) {
                throw new Error('Seats changed. Please try again.');
            }

            booking.seatNumbers = availableNumbers;

            if (!booking.ticketId) {
                booking.ticketId = `EVT-${crypto.randomUUID()}`;
            }

            await booking.save({ session });

            result = booking;
        });

        return result;

    } finally {
        await session.endSession();
    }
};

const releaseSeats = async (bookingId) => {
    const session = await mongoose.startSession();

    try {
        await session.withTransaction(async () => {
            const booking = await Booking.findById(bookingId).session(session);

            if (!booking || !booking.seatNumbers?.length) return;

            const event = await Event.findById(booking.eventId).session(session);

            if (!event) return;

            const seatsToRelease = booking.seatNumbers;

            await Event.updateOne(
                { _id: event._id },
                {
                    $pull: {
                        allocatedSeatNumbers: { $in: seatsToRelease }
                    },
                    $inc: {
                        availableSeats: seatsToRelease.length
                    }
                },
                { session }
            );

            booking.seatNumbers = [];
            await booking.save({ session });
        });

    } finally {
        await session.endSession();
    }
};

module.exports = {
    allocateSeats,
    releaseSeats
};
