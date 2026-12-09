
import React, { useState, useRef, useEffect } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import api from '../utils/axios';

const QRScanner = () => {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanKey, setScanKey] = useState(0);

  const scannerRef = useRef(null);
  const processingRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    let scanner;

    const startScanner = async () => {
      try {
        scanner = new Html5Qrcode('eventora-qr-reader');
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: 250 },
          async (decodedText) => {
            if (processingRef.current) return;

            processingRef.current = true;
            setScanning(false);

            try {
              await scanner.stop();

              const { data } = await api.post(
                `/bookings/check-in/${encodeURIComponent(decodedText.trim())}`
              );

              if (mounted) {
                setResult(data);
                setError('');
              }
            } catch (err) {
              if (mounted) {
                setError(
                  err?.response?.data?.message ||
                  'Ticket verification failed.'
                );
              }
            }
          },
          () => {}
        );

        if (mounted) setScanning(true);
      } catch (err) {
        if (mounted) {
          setError(
            'Camera start nahi ho paya. Camera permission allow karo.'
          );
        }
      }
    };

    setResult(null);
    setError('');
    processingRef.current = false;
    startScanner();

    return () => {
      mounted = false;

      if (scanner?.isScanning) {
        scanner.stop()
          .then(() => scanner.clear())
          .catch(() => {});
      }
    };
  }, [scanKey]);

  const scanAgain = () => {
    setResult(null);
    setError('');
    processingRef.current = false;
    setScanKey(prev => prev + 1);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
        <h2 className="text-xl font-black text-white mb-2">
          📷 QR Ticket Scanner
        </h2>

        <p className="text-sm text-gray-400 mb-5">
          Scan the customer's Eventora ticket QR code to verify entry.
        </p>

        {!result && (
          <div
            id="eventora-qr-reader"
            className="overflow-hidden rounded-xl bg-white"
          />
        )}

        {scanning && !result && (
          <p className="text-center text-emerald-400 text-sm mt-4">
            Camera is active. Scan a ticket QR code.
          </p>
        )}

        {error && (
          <div className="mt-4 p-4 rounded-xl bg-red-500/10 border border-red-500/30">
            <p className="text-red-400 text-sm">{error}</p>
            <button
              onClick={scanAgain}
              className="mt-3 px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-bold"
            >
              Try Again
            </button>
          </div>
        )}

        {result && (
          <div className="mt-5 p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
            <h3 className="text-lg font-black text-emerald-400 mb-3">
              ✅ {result.message || 'Check-in successful'}
            </h3>

            <div className="space-y-2 text-sm text-gray-300">
              <p>Ticket ID: {result.ticket?.ticketId || '—'}</p>
              <p>Name: {result.ticket?.name || '—'}</p>
              <p>Email: {result.ticket?.email || '—'}</p>
              <p>Event: {result.ticket?.event || '—'}</p>
              <p>Persons: {result.ticket?.persons || '—'}</p>
              <p>
                Seats:{' '}
                {Array.isArray(result.ticket?.seats)
                  ? result.ticket.seats.join(', ')
                  : '—'}
              </p>
            </div>

            <button
              onClick={scanAgain}
              className="w-full mt-5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl"
            >
              📷 Scan Another Ticket
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default QRScanner;
