
import React, { useMemo } from 'react';

const money = (value) =>
  `₹${Number(value || 0).toLocaleString('en-IN')}`;

const Metric = ({ title, value, note, icon, color }) => (
  <div className="relative overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 p-5">
    <div className={`absolute right-0 top-0 h-24 w-24 rounded-full blur-3xl opacity-20 ${color}`} />
    <div className="relative flex items-center justify-between">
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
        {title}
      </p>
      <span className="text-2xl">{icon}</span>
    </div>
    <p className="relative mt-4 text-3xl font-black text-white">
      {value}
    </p>
    <p className="relative mt-2 text-xs text-slate-500">{note}</p>
  </div>
);

const Progress = ({ label, value, total, color }) => {
  const percentage = total > 0
    ? Math.min(100, (value / total) * 100)
    : 0;

  return (
    <div className="space-y-2">
      <div className="flex justify-between gap-3 text-sm">
        <span className="text-slate-300">{label}</span>
        <span className="font-bold text-white">
          {value} / {total}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <p className="text-right text-xs text-slate-500">
        {percentage.toFixed(1)}%
      </p>
    </div>
  );
};

const EntryAnalytics = ({ bookings = [], events = [] }) => {
  const data = useMemo(() => {
    const safeBookings = Array.isArray(bookings) ? bookings : [];
    const safeEvents = Array.isArray(events) ? events : [];

    const confirmed = safeBookings.filter(
      b => b.status === 'confirmed' && b.paymentStatus === 'paid'
    );

    const pending = safeBookings.filter(
      b => ['pending', 'awaiting_payment'].includes(b.status)
    );

    const cancelled = safeBookings.filter(
      b => b.status === 'cancelled'
    );

    const paid = safeBookings.filter(
      b => b.paymentStatus === 'paid'
    );

    const refunded = safeBookings.filter(
      b => b.paymentStatus === 'refunded'
    );

    const revenue = confirmed.reduce(
      (sum, b) => sum + Number(b.amount || 0), 0
    );

    const collectedAmount = paid
      .filter(b => b.status === 'confirmed')
      .reduce((sum, b) => sum + Number(b.amount || 0), 0);

    const ticketsSold = confirmed.reduce(
      (sum, b) => sum + Number(b.persons || 1), 0
    );

    const checkedIn = confirmed
      .filter(b => b.ticketUsed === true)
      .reduce((sum, b) => sum + Number(b.persons || 1), 0);

    const totalSeats = safeEvents.reduce(
      (sum, e) => sum + Number(e.totalSeats || 0), 0
    );

    const availableSeats = safeEvents.reduce(
      (sum, e) => sum + Number(e.availableSeats || 0), 0
    );

    const monthly = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setDate(1);
      date.setMonth(date.getMonth() - (5 - index));

      const month = date.getMonth();
      const year = date.getFullYear();

      const monthBookings = confirmed.filter(b => {
        const bookingDate = new Date(b.bookedAt || b.createdAt);
        return (
          !Number.isNaN(bookingDate.getTime()) &&
          bookingDate.getMonth() === month &&
          bookingDate.getFullYear() === year
        );
      });

      return {
        label: date.toLocaleString('en-IN', { month: 'short' }),
        revenue: monthBookings.reduce(
          (sum, b) => sum + Number(b.amount || 0), 0
        ),
        bookings: monthBookings.length
      };
    });

    const eventPerformance = safeEvents.map(event => {
      const eventBookings = confirmed.filter(
        b => String(b.eventId?._id || b.eventId) === String(event._id)
      );

      return {
        id: event._id,
        title: event.title,
        bookings: eventBookings.length,
        persons: eventBookings.reduce(
          (sum, b) => sum + Number(b.persons || 1), 0
        ),
        revenue: eventBookings.reduce(
          (sum, b) => sum + Number(b.amount || 0), 0
        )
      };
    }).sort((a, b) => b.revenue - a.revenue);

    return {
      totalBookings: safeBookings.length,
      totalEvents: safeEvents.length,
      confirmed: confirmed.length,
      pending: pending.length,
      cancelled: cancelled.length,
      paid: paid.length,
      refunded: refunded.length,
      revenue,
      collectedAmount,
      ticketsSold,
      checkedIn,
      totalSeats,
      availableSeats,
      monthly,
      eventPerformance
    };
  }, [bookings, events]);

  const maxRevenue = Math.max(
    ...data.monthly.map(m => m.revenue),
    1
  );

  const maxEventRevenue = Math.max(
    ...data.eventPerformance.map(e => e.revenue),
    1
  );

  return (
    <div className="min-h-screen space-y-6 rounded-3xl bg-slate-950 p-4 sm:p-6 text-white">

      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/40 p-6 sm:p-8">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.3em] text-cyan-400">
              EVENTORA / INTELLIGENCE
            </p>
            <h2 className="mt-3 text-2xl font-black sm:text-3xl">
              Business Analytics
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Booking performance, revenue and event insights.
            </p>
          </div>

          <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/10 px-5 py-3">
            <p className="text-xs text-cyan-300">REPORT STATUS</p>
            <p className="mt-1 font-bold text-white">Live Data</p>
          </div>
        </div>
      </div>

      {/* Main metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          title="Total Revenue"
          value={money(data.revenue)}
          note="Confirmed and paid bookings"
          icon="₹"
          color="bg-emerald-400"
        />
        <Metric
          title="Total Bookings"
          value={data.totalBookings}
          note="All booking records"
          icon="🎟️"
          color="bg-blue-400"
        />
        <Metric
          title="Tickets Sold"
          value={data.ticketsSold}
          note="Persons in confirmed bookings"
          icon="🎫"
          color="bg-violet-400"
        />
        <Metric
          title="Events Published"
          value={data.totalEvents}
          note="Available event records"
          icon="📅"
          color="bg-orange-400"
        />
      </div>

      {/* Revenue chart */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 xl:col-span-2">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-black">Revenue Overview</h3>
              <p className="mt-1 text-xs text-slate-500">
                Last six calendar months
              </p>
            </div>
            <span className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-400">
              {money(data.revenue)} Total
            </span>
          </div>

          <div className="flex h-56 items-end justify-around gap-3 border-b border-slate-800 pb-2">
            {data.monthly.map((month, index) => {
              const height = month.revenue > 0
                ? Math.max(5, (month.revenue / maxRevenue) * 100)
                : 2;

              return (
                <div
                  key={`${month.label}-${index}`}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <span className="text-[10px] font-bold text-slate-400">
                    {month.revenue > 0 ? money(month.revenue) : '—'}
                  </span>
                  <div className="flex h-full w-full items-end justify-center">
                    <div
                      title={`${month.label}: ${money(month.revenue)}`}
                      className="w-full max-w-12 rounded-t-lg bg-gradient-to-t from-cyan-700 to-cyan-400 transition-all"
                      style={{ height: `${height}%` }}
                    />
                  </div>
                  <span className="text-xs text-slate-500">
                    {month.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Booking status */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h3 className="text-lg font-black">Booking Status</h3>
          <p className="mb-6 mt-1 text-xs text-slate-500">
            Current booking distribution
          </p>

          <div className="space-y-6">
            <Progress
              label="Confirmed & Paid"
              value={data.confirmed}
              total={data.totalBookings}
              color="bg-emerald-400"
            />
            <Progress
              label="Pending"
              value={data.pending}
              total={data.totalBookings}
              color="bg-amber-400"
            />
            <Progress
              label="Cancelled"
              value={data.cancelled}
              total={data.totalBookings}
              color="bg-rose-400"
            />
            <Progress
              label="Refunded"
              value={data.refunded}
              total={data.totalBookings}
              color="bg-violet-400"
            />
          </div>
        </div>
      </div>

      {/* Seat and check-in analytics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h3 className="text-lg font-black">Seat Utilization</h3>
          <p className="mb-6 mt-1 text-xs text-slate-500">
            Across all published events
          </p>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-slate-800/70 p-4">
              <p className="text-xs text-slate-400">Total Seats</p>
              <p className="mt-2 text-2xl font-black">
                {data.totalSeats}
              </p>
            </div>
            <div className="rounded-xl bg-slate-800/70 p-4">
              <p className="text-xs text-slate-400">Available Seats</p>
              <p className="mt-2 text-2xl font-black text-cyan-400">
                {data.availableSeats}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <Progress
              label="Seats Allocated"
              value={Math.max(0, data.totalSeats - data.availableSeats)}
              total={data.totalSeats}
              color="bg-cyan-400"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h3 className="text-lg font-black">Event Check-in</h3>
          <p className="mb-6 mt-1 text-xs text-slate-500">
            QR ticket usage overview
          </p>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-slate-800/70 p-4">
              <p className="text-xs text-slate-400">Checked-in Persons</p>
              <p className="mt-2 text-2xl font-black text-emerald-400">
                {data.checkedIn}
              </p>
            </div>
            <div className="rounded-xl bg-slate-800/70 p-4">
              <p className="text-xs text-slate-400">Tickets Sold</p>
              <p className="mt-2 text-2xl font-black">
                {data.ticketsSold}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <Progress
              label="Entry Completion"
              value={data.checkedIn}
              total={data.ticketsSold}
              color="bg-emerald-400"
            />
          </div>
        </div>
      </div>

      {/* Event performance */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div className="mb-6">
          <h3 className="text-lg font-black">Event Performance</h3>
          <p className="mt-1 text-xs text-slate-500">
            Revenue generated by each event
          </p>
        </div>

        {data.eventPerformance.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center">
            <p className="text-3xl">📊</p>
            <p className="mt-3 font-bold text-slate-300">
              No event data available
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Create events and receive confirmed bookings to see analytics.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {data.eventPerformance.map(event => (
              <div key={event.id}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-white">{event.title}</p>
                    <p className="text-xs text-slate-500">
                      {event.bookings} bookings · {event.persons} persons
                    </p>
                  </div>
                  <p className="font-black text-cyan-400">
                    {money(event.revenue)}
                  </p>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-600 to-blue-400"
                    style={{
                      width: `${event.revenue > 0
                        ? Math.max(2, (event.revenue / maxEventRevenue) * 100)
                        : 0}%`
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-center text-xs text-slate-600">
        Eventora Analytics · Figures calculated from currently loaded database records
      </p>
    </div>
  );
};

export default EntryAnalytics;
