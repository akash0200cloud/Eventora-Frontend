// import React from 'react';
// import { Link } from 'react-router-dom';
// import { FaCheckCircle } from 'react-icons/fa';

// const PaymentSuccess = () => {
//     return (
//         <div className="min-h-[70vh] flex flex-col items-center justify-center p-4">
//             <div className="bg-white p-10 rounded-3xl shadow-2xl max-w-md w-full text-center border-t-8 border-green-500 transform transition-all hover:-translate-y-1">
//                 <FaCheckCircle className="text-green-500 text-7xl mx-auto mb-6 drop-shadow-sm" />
//                 <h1 className="text-4xl font-black text-gray-900 mb-4">Booking Confirmed!</h1>
//                 <p className="text-gray-500 mb-8 text-lg">Your ticket has been booked successfully. A confirmation email has been sent to your registered email address.</p>
//                 <div className="space-y-4">
//                     <Link to="/dashboard" className="block w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 px-6 rounded-xl transition shadow-lg hover:shadow-xl">
//                         View My Tickets
//                     </Link>
//                     <Link to="/" className="block w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-4 px-6 rounded-xl transition">
//                         Discover More Events
//                     </Link>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default PaymentSuccess;


import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
    FaCheckCircle,
    FaTicketAlt,
    FaCalendarAlt,
    FaMapMarkerAlt,
    FaChair,
    FaDownload,
    FaQrcode,
    FaArrowRight
} from 'react-icons/fa';

const PaymentSuccess = () => {
    const location = useLocation();

    // Booking details can be passed from the payment page
    const booking = location.state?.booking || null;

    const bookingId = booking?.bookingId || booking?._id || 'Will be generated';
    const eventName = booking?.eventName || booking?.event?.title || 'Your Event';
    const eventDate = booking?.eventDate || booking?.event?.date || 'To be confirmed';
    const venue = booking?.venue || booking?.event?.location || 'To be confirmed';

    const seats = booking?.seatNumbers || [];
    const ticketCount = booking?.quantity || seats.length || 1;

    const downloadTicket = () => {
        // PDF download will be connected with backend later.
        alert('Your E-Ticket download will be available after backend integration.');
    };

    return (
        <div className="min-h-[80vh] bg-gray-50 py-12 px-4">

            <div className="max-w-2xl mx-auto">

                {/* Success Header */}
                <div className="text-center mb-8">
                    <FaCheckCircle className="text-green-500 text-7xl mx-auto mb-4" />

                    <h1 className="text-3xl md:text-4xl font-black text-gray-900 mb-3">
                        Payment Successful!
                    </h1>

                    <p className="text-gray-500 text-base md:text-lg">
                        Your event booking has been successfully processed.
                    </p>
                </div>

                {/* Ticket Card */}
                <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">

                    {/* Ticket Header */}
                    <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white">

                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-indigo-100 text-sm font-medium">
                                    EVENTORA E-TICKET
                                </p>

                                <h2 className="text-2xl font-bold mt-2">
                                    Booking Confirmation
                                </h2>
                            </div>

                            <FaTicketAlt className="text-4xl opacity-90" />
                        </div>

                        <div className="mt-6">
                            <p className="text-indigo-100 text-sm">
                                Booking ID
                            </p>

                            <p className="text-xl font-bold tracking-wider break-all">
                                {bookingId}
                            </p>
                        </div>
                    </div>

                    {/* Ticket Details */}
                    <div className="p-6 md:p-8">

                        <h3 className="text-xl font-bold text-gray-800 mb-6">
                            Your Booking Details
                        </h3>

                        <div className="space-y-6">

                            <div className="flex items-center gap-4">
                                <div className="bg-indigo-100 p-3 rounded-xl">
                                    <FaTicketAlt className="text-indigo-600 text-xl" />
                                </div>

                                <div>
                                    <p className="text-sm text-gray-400">
                                        Event Name
                                    </p>
                                    <p className="font-bold text-gray-800">
                                        {eventName}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className="bg-green-100 p-3 rounded-xl">
                                    <FaCalendarAlt className="text-green-600 text-xl" />
                                </div>

                                <div>
                                    <p className="text-sm text-gray-400">
                                        Event Date
                                    </p>
                                    <p className="font-bold text-gray-800">
                                        {eventDate}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className="bg-orange-100 p-3 rounded-xl">
                                    <FaMapMarkerAlt className="text-orange-600 text-xl" />
                                </div>

                                <div>
                                    <p className="text-sm text-gray-400">
                                        Venue
                                    </p>
                                    <p className="font-bold text-gray-800">
                                        {venue}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className="bg-purple-100 p-3 rounded-xl">
                                    <FaChair className="text-purple-600 text-xl" />
                                </div>

                                <div>
                                    <p className="text-sm text-gray-400">
                                        Seat Number
                                    </p>

                                    <p className="font-bold text-gray-800">
                                        {seats.length > 0
                                            ? seats.join(', ')
                                            : 'Seat allotment pending'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className="bg-blue-100 p-3 rounded-xl">
                                    <FaTicketAlt className="text-blue-600 text-xl" />
                                </div>

                                <div>
                                    <p className="text-sm text-gray-400">
                                        Total Tickets
                                    </p>
                                    <p className="font-bold text-gray-800">
                                        {ticketCount}
                                    </p>
                                </div>
                            </div>

                        </div>

                        {/* QR Code Section */}
                        <div className="border-t border-dashed border-gray-300 my-8 pt-8 text-center">

                            <div className="bg-gray-100 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-3">
                                <FaQrcode className="text-5xl text-gray-500" />
                            </div>

                            <h3 className="font-bold text-gray-800">
                                Digital Ticket QR Code
                            </h3>

                            <p className="text-sm text-gray-500 mt-2">
                                Your unique QR code will be available after ticket generation.
                            </p>

                        </div>

                        {/* Download Button */}
                        <button
                            onClick={downloadTicket}
                            disabled={!booking?.ticketUrl}
                            className={`w-full flex items-center justify-center gap-3 font-bold py-4 rounded-xl transition ${
                                booking?.ticketUrl
                                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                    : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                            }`}
                        >
                            <FaDownload />
                            Download E-Ticket
                        </button>

                        <p className="text-center text-xs text-gray-400 mt-3">
                            PDF ticket download will be enabled after backend integration.
                        </p>

                    </div>
                </div>

                {/* Navigation Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">

                    <Link
                        to="/dashboard"
                        className="flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold py-4 px-5 rounded-xl transition"
                    >
                        <FaTicketAlt />
                        View My Tickets
                        <FaArrowRight />
                    </Link>

                    <Link
                        to="/"
                        className="flex items-center justify-center bg-white hover:bg-gray-100 text-gray-700 font-bold py-4 px-5 rounded-xl border border-gray-200 transition"
                    >
                        Discover More Events
                    </Link>

                </div>

            </div>
        </div>
    );
};

export default PaymentSuccess;

