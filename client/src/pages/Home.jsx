
import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import api from "../utils/axios";
import { useTheme } from "../context/ThemeContext";

import {
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaSearch,
  FaRegClock,
  FaTicketAlt,
  FaShieldAlt,
  FaArrowRight,
  FaFire,
} from "react-icons/fa";

// Google Maps
const openMap = (location, e) => {
  e.preventDefault();
  e.stopPropagation();

  if (!location) return;

  window.open(
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`,
    "_blank",
    "noopener,noreferrer"
  );
};

// Independent scroll observer for every card
const useInView = (threshold = 0.15) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [animationKey, setAnimationKey] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          setAnimationKey((prev) => prev + 1);
        } else {
          setVisible(false);
        }
      },
      {
        threshold,
        rootMargin: "0px 0px -35px 0px",
      }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [threshold]);

  return { ref, visible, animationKey };
};

// Reusable scroll reveal wrapper
const RevealCard = ({ children, className = "", threshold = 0.15 }) => {
  const { ref, visible, animationKey } = useInView(threshold);

  return (
    <div
      ref={ref}
      key={animationKey}
      className={`reveal-wrapper ${visible ? "reveal-active" : ""} ${className}`}
    >
      {children}
    </div>
  );
};

// Feature data
const features = [
  {
    icon: <FaRegClock />,
    title: "Instant Booking",
    desc: "Reserve your seat in under 60 seconds with OTP verification.",
  },
  {
    icon: <FaTicketAlt />,
    title: "Easy Management",
    desc: "Track all your bookings from one clean personal dashboard.",
  },
  {
    icon: <FaShieldAlt />,
    title: "Secure Booking",
    desc: "Your bookings are protected with email OTP verification.",
  },
];

// Main Home Component
const Home = () => {
  const { dark } = useTheme();

  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch events from existing backend
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents();
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError("");

      const { data } = await api.get("/events", {
        params: { search },
      });

      // Supports both array response and { events: [] }
      const eventList = Array.isArray(data)
        ? data
        : Array.isArray(data.events)
          ? data.events
          : [];

      setEvents(eventList);
    } catch (err) {
      console.error("Error fetching events:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load events. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Categories
  const categories = [
    "All",
    ...new Set(events.map((event) => event.category).filter(Boolean)),
  ];

  // Category filtering
  const filtered =
    activeCategory === "All"
      ? events
      : events.filter((event) => event.category === activeCategory);

  return (
    <div
      className={`home-page ${
        dark ? "home-dark" : "home-light"
      } flex flex-col min-h-screen`}
    >
      {/* ================= HERO SECTION ================= */}

      <section className="home-hero relative bg-gray-950 text-white rounded-3xl overflow-hidden mb-14 shadow-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=3000&auto=format&fit=crop')",
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-br from-gray-950 via-gray-950/80 to-transparent" />

        <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-transparent to-transparent" />

        <div className="hero-light hero-light-one" />
        <div className="hero-light hero-light-two" />

        <div className="relative z-10 px-8 md:px-20 py-20 md:py-28 flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 text-white/80 text-xs font-bold px-4 py-1.5 rounded-full uppercase tracking-widest mb-7">
            <FaFire className="text-orange-400 animate-pulse" />
            Live Events Near You
          </span>

          <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight tracking-tight">
            Find Your Next
            <br />
            <span className="text-shimmer">Unforgettable</span>{" "}
            Experience
          </h1>

          <p className="text-gray-400 text-lg md:text-xl mb-10 max-w-xl leading-relaxed">
            Discover tech conferences, music festivals and workshops.
            Secure your spot in seconds.
          </p>

          {/* Search */}
          <div className="w-full max-w-2xl relative group">
            <FaSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 z-10" />

            <input
              type="text"
              placeholder="Search events, categories, locations..."
              className="w-full pl-14 pr-6 py-4 rounded-2xl text-base text-gray-900 bg-white shadow-2xl border-2 border-transparent focus:border-indigo-400 focus:outline-none transition-all placeholder-gray-400 font-medium"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-8 mt-10 text-sm text-gray-400">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {events.length} Events
            </div>

            <div className="hidden sm:flex items-center gap-2">
              <FaShieldAlt />
              Secure Bookings
            </div>
          </div>
        </div>
      </section>

      {/* ================= FEATURES ================= */}

      <section className="mb-14">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {features.map((feature) => (
            <RevealCard key={feature.title}>
              <div className="rainbow-card ripple-card feature-card group relative rounded-2xl p-6 flex items-start gap-4 shadow-sm h-full">
                <div className="feature-icon w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0">
                  {feature.icon}
                </div>

                <div className="relative z-10">
                  <h3 className="font-bold mb-2 feature-title">
                    {feature.title}
                  </h3>

                  <p className="text-sm leading-relaxed feature-description">
                    {feature.desc}
                  </p>
                </div>
              </div>
            </RevealCard>
          ))}
        </div>
      </section>

      {/* ================= EVENTS SECTION ================= */}

      <section>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-black home-heading">
              Upcoming Events
            </h2>

            <p className="text-sm mt-1 home-muted">
              {filtered.length} event{filtered.length !== 1 ? "s" : ""} found
            </p>
          </div>
        </div>

        {/* Category Filters */}
        {categories.length > 1 && (
          <div className="flex gap-3 flex-wrap mb-8">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`category-pill px-4 py-2 rounded-full text-sm font-bold border transition-all ${
                  activeCategory === category
                    ? "category-active"
                    : "category-inactive"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />

            <p className="home-muted font-medium">
              Loading events...
            </p>
          </div>
        ) : error ? (
          /* Error */
          <div className="text-center py-20">
            <p className="text-red-500 font-semibold mb-4">{error}</p>

            <button
              onClick={fetchEvents}
              className="bg-indigo-600 text-white px-6 py-2 rounded-xl"
            >
              Try Again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          /* Empty */
          <div className="text-center py-24">
            <div className="text-5xl mb-4">🔍</div>

            <h3 className="home-heading font-bold text-xl">
              No Events Found
            </h3>

            <p className="home-muted text-sm mt-2">
              Try a different search or category.
            </p>
          </div>
        ) : (
          /* Event Cards */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filtered.map((event) => {
              const seatsLeft = Number(event.availableSeats ?? 0);
              const totalSeats = Number(event.totalSeats ?? 0);

              const seatsPercent =
                totalSeats > 0
                  ? Math.max(
                      0,
                      Math.min(
                        100,
                        Math.round((seatsLeft / totalSeats) * 100)
                      )
                    )
                  : 0;

              const isSoldOut = seatsLeft <= 0;
              const isLow = seatsPercent <= 20 && !isSoldOut;

              return (
                <RevealCard key={event._id} threshold={0.12}>
                  <article className="rainbow-card ripple-card event-card group relative rounded-2xl overflow-hidden flex flex-col h-full">
                    {/* Event Image */}
                    <div className="relative h-48 overflow-hidden bg-gray-900">
                      {event.image ? (
                        <img
                          src={event.image}
                          alt={event.title || "Event"}
                          loading="lazy"
                          className="w-full h-full object-cover event-image"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-indigo-900 to-gray-900 flex items-center justify-center">
                          <span className="text-white/40 text-3xl font-black uppercase">
                            {event.category || "EVENT"}
                          </span>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

                      {/* Price */}
                      <div className="absolute top-3 right-3">
                        <span
                          className={`text-xs font-black px-3 py-2 rounded-full shadow-lg ${
                            Number(event.ticketPrice) === 0
                              ? "bg-emerald-500 text-white"
                              : "bg-white/95 text-gray-900"
                          }`}
                        >
                          {Number(event.ticketPrice) === 0
                            ? "🎉 FREE"
                            : `₹${event.ticketPrice}`}
                        </span>
                      </div>

                      {/* Sold Out */}
                      {isSoldOut && (
                        <div className="absolute inset-0 bg-black/65 flex items-center justify-center">
                          <span className="bg-red-500 text-white font-black text-sm px-5 py-2 rounded-full">
                            SOLD OUT
                          </span>
                        </div>
                      )}

                      {/* Low seats */}
                      {isLow && (
                        <div className="absolute bottom-3 left-3">
                          <span className="bg-amber-500 text-white text-xs font-black px-3 py-1 rounded-full">
                            🔥 Only {seatsLeft} left
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Event Content */}
                    <div className="p-5 flex flex-col flex-grow relative z-10">
                      <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2">
                        {event.category || "Event"}
                      </span>

                      <h2 className="text-base font-bold mb-4 leading-snug line-clamp-2 home-heading event-title">
                        {event.title}
                      </h2>

                      {/* Date */}
                      <div className="space-y-3 mb-5">
                        <div className="flex items-center gap-2 text-xs home-muted">
                          <FaCalendarAlt className="text-indigo-400 shrink-0" />

                          <span>
                            {event.date
                              ? new Date(event.date).toLocaleDateString(
                                  undefined,
                                  {
                                    weekday: "short",
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  }
                                )
                              : "Date not available"}
                          </span>
                        </div>

                        {/* Location */}
                        <button
                          onClick={(e) => openMap(event.location, e)}
                          disabled={!event.location}
                          className="flex items-center gap-2 text-xs home-muted hover:text-rose-500 transition-colors w-full text-left disabled:opacity-50"
                        >
                          <FaMapMarkerAlt className="text-rose-400 shrink-0" />

                          <span className="truncate underline-offset-2 hover:underline">
                            {event.location || "Location not available"}
                          </span>
                        </button>
                      </div>

                      {/* Seats */}
                      <div className="mt-auto">
                        <div className="flex justify-between text-[10px] font-semibold mb-2 home-muted">
                          <span>
                            {isSoldOut
                              ? "No seats left"
                              : `${seatsLeft} seats left`}
                          </span>

                          <span>{totalSeats} total</span>
                        </div>

                        <div className="w-full rounded-full h-1.5 mb-5 overflow-hidden seats-track">
                          <div
                            className={`h-1.5 rounded-full transition-all duration-700 ${
                              isSoldOut
                                ? "bg-red-400"
                                : isLow
                                  ? "bg-amber-400"
                                  : "bg-emerald-500"
                            }`}
                            style={{ width: `${seatsPercent}%` }}
                          />
                        </div>

                        {/* Details */}
                        <Link
                          to={`/events/${event._id}`}
                          className={`flex items-center justify-center gap-2 w-full text-white text-sm font-bold py-3 rounded-xl transition-all duration-300 ${
                            isSoldOut
                              ? "bg-gray-500 hover:bg-gray-600"
                              : "bg-indigo-600 hover:bg-indigo-500 hover:shadow-lg hover:shadow-indigo-500/30"
                          }`}
                        >
                          View Details

                          <FaArrowRight className="text-xs transition-transform duration-200 group-hover:translate-x-1" />
                        </Link>
                      </div>
                    </div>
                  </article>
                </RevealCard>
              );
            })}
          </div>
        )}
      </section>

      {/* ================= FOOTER ================= */}

      <footer className="mt-auto pt-16 pb-8 border-t home-footer text-center">
        <div className="flex justify-center items-center gap-3 mb-3">
          <div className="w-9 h-9 bg-gray-900 rounded-lg flex items-center justify-center">
            <FaTicketAlt className="text-white text-sm" />
          </div>

          <span className="text-xl font-black home-heading">
            Event Booking System
          </span>
        </div>

        <p className="home-muted text-sm mb-5 max-w-sm mx-auto leading-relaxed">
          The simplest way to discover and book world-class events in your city.
        </p>

        <p className="text-xs home-muted font-medium uppercase tracking-wider">
          © {new Date().getFullYear()} Eventora Platform · All rights reserved
        </p>
      </footer>
    </div>
  );
};

export default Home;
