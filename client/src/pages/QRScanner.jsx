
import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import api from '../utils/axios';

const QRScanner = () => {
  const scannerRef = useRef(null);
  const processingRef = useRef(false);

  const [result, setResult] = useState(null);
  const [message, setMessage] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanKey, setScanKey] = useState(0);

  useEffect(() => {
    let mounted = true;
    let scanner;

    const startScanner = async () => {
      try {
        scanner = new Html5Qrcode('eventora-qr-reader');
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 }
          },
          async (decodedText) => {
            if (processingRef.current) return;

            processingRef.current = true;

            if (mounted) {
              setMessage('Verifying ticket...');
              setResult(null);
            }

            try {
              if (scanner.isScanning) {
                await scanner.stop();
              }

              const { data } = await api.post(
                `/bookings/check-in/${encodeURIComponent(
                  decodedText.trim()
                )}`
              );

              if (mounted) {
                setResult({
                  success: true,
                  data
                });

                setMessage(
                  data.message || 'Check-in successful!'
                );

                setScanning(false);
              }

            } catch (error) {
              if (mounted) {
                setResult({
                  success: false,
                  data: error.response?.data || {}
                });

                setMessage(
                  error.response?.data?.message ||
                  'Ticket verification failed.'
                );

                setScanning(false);
              }
            }
          },
          () => {
            // Ignore normal QR scanning errors.
          }
        );

        if (mounted) {
          setScanning(true);
        }

      } catch (error) {
        console.error('QR Scanner Error:', error);

        if (mounted) {
          setScanning(false);
          setMessage(
            'Camera could not start. Please allow camera permission.'
          );
        }
      }
    };

    startScanner();

    return () => {
      mounted = false;

      if (scanner) {
        if (scanner.isScanning) {
          scanner.stop()
            .then(() => scanner.clear())
            .catch(() => {});
        } else {
          try {
            scanner.clear();
          } catch (error) {
            console.error('Scanner cleanup error:', error);
          }
        }
      }
    };
  }, [scanKey]);

  const scanAgain = () => {
    processingRef.current = false;
    setResult(null);
    setMessage('');
    setScanning(false);
    setScanKey(prev => prev + 1);
  };

  const ticket = result?.data?.ticket;

  return (
    <div className="max-w-3xl mx-auto space-y-6">

      {/* Header */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-center">

        <div className="text-5xl mb-3">
          📷
        </div>

        <h2 className="text-2xl font-black text-white">
          Eventora QR Scanner
        </h2>

        <p className="text-gray-500 text-sm mt-2">
          Scan the customer's event ticket QR code.
        </p>

      </div>

      {/* Camera Scanner */}
      {!result && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">

          <div
            id="eventora-qr-reader"
            className="overflow-hidden rounded-xl"
          />

          <p className="text-center text-sm text-gray-400 mt-4">
            {scanning
              ? 'Camera is active. Place QR code inside the box.'
              : message || 'Starting camera...'}
          </p>

        </div>
      )}

      {/* Scan Result */}
      {result && (
        <div
          className={`border rounded-2xl p-6 ${
            result.success
              ? 'bg-emerald-500/10 border-emerald-500/30'
              : 'bg-red-500/10 border-red-500/30'
          }`}
        >

          <div className="text-center mb-5">

            <div className="text-5xl mb-3">
              {result.success ? '✅' : '❌'}
            </div>

            <h3
              className={`text-2xl font-black ${
                result.success
                  ? 'text-emerald-400'
                  : 'text-red-400'
              }`}
            >
              {result.data?.status === 'ALREADY_USED'
                ? 'Already Used'
                : result.success
                  ? 'Entry Allowed'
                  : result.data?.status === 'INVALID'
                    ? 'Invalid Ticket'
                    : 'Verification Failed'}
            </h3>

            <p className="text-gray-400 text-sm mt-2">
              {message}
            </p>

          </div>

          {/* Ticket Details */}
          {ticket && (
            <div className="bg-black/20 rounded-xl p-4 space-y-3 text-sm">

              <p className="text-gray-300">
                <strong className="text-gray-500">
                  Ticket ID:
                </strong>{' '}
                {ticket.ticketId}
              </p>

              <p className="text-gray-300">
                <strong className="text-gray-500">
                  Name:
                </strong>{' '}
                {ticket.name}
              </p>

              <p className="text-gray-300">
                <strong className="text-gray-500">
                  Email:
                </strong>{' '}
                {ticket.email}
              </p>

              <p className="text-gray-300">
                <strong className="text-gray-500">
                  Event:
                </strong>{' '}
                {ticket.event}
              </p>

              <p className="text-gray-300">
                <strong className="text-gray-500">
                  Seats:
                </strong>{' '}
                {ticket.seats?.join(', ')}
              </p>

              <p className="text-gray-300">
                <strong className="text-gray-500">
                  Persons:
                </strong>{' '}
                {ticket.persons}
              </p>

            </div>
          )}

        </div>
      )}

      {/* Scan Again Button */}
      <button
        type="button"
        onClick={scanAgain}
        className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold py-3 rounded-xl transition"
      >
        📷 Scan Another Ticket
      </button>

    </div>
  );
};

export default QRScanner;
