
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

const generateTicketPDF = async (booking) => {
    try {
        if (!booking.ticketId) {
            throw new Error('Ticket ID is missing');
        }

        if (!booking.seatNumbers || booking.seatNumbers.length === 0) {
            throw new Error('Seat numbers are not allocated');
        }

        const ticketFolder = path.join(__dirname, '../private/tickets');

        await fs.promises.mkdir(ticketFolder, { recursive: true });

        const filePath = path.join(
            ticketFolder,
            `${booking.ticketId}.pdf`
        );

        const event = booking.eventId;
        const user = booking.userId;

        const qrCode = await QRCode.toDataURL(booking.ticketId, {
            errorCorrectionLevel: 'H',
            width: 250,
            margin: 2
        });

        await new Promise((resolve, reject) => {
            const doc = new PDFDocument({
                size: 'A4',
                margin: 50
            });

            const stream = fs.createWriteStream(filePath);

            stream.on('finish', resolve);
            stream.on('error', reject);
            doc.on('error', reject);

            doc.pipe(stream);

            doc.fontSize(25)
                .fillColor('#2563eb')
                .text('EVENTORA', { align: 'center' });

            doc.moveDown(0.5);

            doc.fontSize(19)
                .fillColor('#111827')
                .text('EVENT TICKET', { align: 'center' });

            doc.moveDown(2);

            doc.fontSize(13)
                .fillColor('#374151');

            doc.text(`Ticket ID: ${booking.ticketId}`);
            doc.moveDown(0.7);

            doc.text(`Event: ${event?.title || 'Event'}`);
            doc.moveDown(0.7);

            doc.text(`Name: ${user?.name || 'Guest'}`);
            doc.moveDown(0.7);

            doc.text(`Email: ${user?.email || 'N/A'}`);
            doc.moveDown(0.7);

            doc.text(
                `Date: ${
                    event?.date
                        ? new Date(event.date).toLocaleString('en-IN')
                        : 'N/A'
                }`
            );

            doc.moveDown(0.7);
            doc.text(`Location: ${event?.location || 'N/A'}`);

            doc.moveDown(0.7);
            doc.text(`Seats: ${booking.seatNumbers.join(', ')}`);

            doc.moveDown(0.7);
            doc.text(`Persons: ${booking.persons}`);

            doc.moveDown(0.7);
            doc.text(`Amount: ₹${booking.amount}`);

            doc.moveDown(2);

            doc.fontSize(14)
                .fillColor('#16a34a')
                .text('Booking Confirmed', { align: 'center' });

            doc.moveDown(1);

            doc.image(qrCode, {
                fit: [150, 150],
                align: 'center'
            });

            doc.moveDown(1);

            doc.fontSize(10)
                .fillColor('#6b7280')
                .text(
                    'Please show this QR code at the event entry.',
                    { align: 'center' }
                );

            doc.end();
        });

        return filePath;

    } catch (error) {
        console.error('Ticket PDF generation error:', error);
        throw error;
    }
};

module.exports = generateTicketPDF;
