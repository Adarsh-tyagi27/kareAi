import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useAuth } from '../context/AuthContext';
import { DOCTOR_LIST } from '../data/doctors';

// Fix the default icon issue with webpack/vite bundling
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const hospitalIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const clinicIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const TIME_SLOTS = ['09:00 AM', '10:00 AM', '11:30 AM', '02:00 PM', '04:00 PM', '06:30 PM'];
const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const formatDateInput = (date) => {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const buildCalendarDays = (monthDate) => {
  const startOfMonth = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const endOfMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
  const calStart = new Date(startOfMonth);
  calStart.setDate(startOfMonth.getDate() - startOfMonth.getDay());
  const calEnd = new Date(endOfMonth);
  calEnd.setDate(endOfMonth.getDate() + (6 - endOfMonth.getDay()));
  const days = [];
  const cursor = new Date(calStart);
  while (cursor <= calEnd) {
    days.push({
      iso: formatDateInput(cursor),
      dayOfMonth: cursor.getDate(),
      inCurrentMonth: cursor.getMonth() === monthDate.getMonth()
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
};

const haversineDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Assign doctors round-robin to each facility
const assignDoctorsToFacilities = (facilities) => {
  return facilities.map((f, idx) => {
    const assigned = [];
    for (let i = 0; i < 3; i++) {
      assigned.push(DOCTOR_LIST[(idx * 3 + i) % DOCTOR_LIST.length]);
    }
    return { ...f, doctors: assigned };
  });
};

// Component to pan map when a facility is selected
function MapPanner({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, 16, { duration: 1.2 });
    }
  }, [center, map]);
  return null;
}

export default function NearbyFacilities() {
  const { currentUser, apiFetch } = useAuth();

  // Location + facilities
  const [userLocation, setUserLocation] = useState(null);
  const [facilities, setFacilities] = useState([]);
  const [isLocating, setIsLocating] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [locationError, setLocationError] = useState('');

  // Filter
  const [activeFilter, setActiveFilter] = useState('all'); // all | hospital | clinic
  const [searchQuery, setSearchQuery] = useState('');

  // Selected facility
  const [selectedFacility, setSelectedFacility] = useState(null);
  const [mapCenter, setMapCenter] = useState(null);

  // Booking modal
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedFacilityForBooking, setSelectedFacilityForBooking] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [bookingForm, setBookingForm] = useState({ date: '', time: '', patientName: '', reason: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [isBookingSuccess, setIsBookingSuccess] = useState(false);

  const calendarDays = useMemo(() => buildCalendarDays(selectedMonth), [selectedMonth]);

  // Get user location on mount
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      setIsLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(loc);
        setIsLocating(false);
        fetchNearbyFacilities(loc.lat, loc.lng);
      },
      () => {
        // Fallback to a default location (AIIMS New Delhi)
        const fallback = { lat: 28.5672, lng: 77.2100 };
        setUserLocation(fallback);
        setIsLocating(false);
        setLocationError('Could not get your location. Showing facilities near a default area.');
        fetchNearbyFacilities(fallback.lat, fallback.lng);
      }
    );
    if (currentUser?.name) {
      setBookingForm(prev => ({ ...prev, patientName: currentUser.name }));
    }
  }, [currentUser?.name]);

  const fetchNearbyFacilities = async (lat, lng) => {
    setIsSearching(true);
    try {
      const radius = 5000; // 5km radius
      const query = `
        [out:json][timeout:25];
        (
          node["amenity"="hospital"](around:${radius},${lat},${lng});
          way["amenity"="hospital"](around:${radius},${lat},${lng});
          node["amenity"="clinic"](around:${radius},${lat},${lng});
          way["amenity"="clinic"](around:${radius},${lat},${lng});
          node["amenity"="doctors"](around:${radius},${lat},${lng});
          node["healthcare"="hospital"](around:${radius},${lat},${lng});
          node["healthcare"="clinic"](around:${radius},${lat},${lng});
        );
        out center;
      `;
      const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
      const data = await res.json();

      const parsed = (data.elements || [])
        .filter(el => {
          const clat = el.lat ?? el.center?.lat;
          const clng = el.lon ?? el.center?.lon;
          return clat && clng && el.tags?.name;
        })
        .map((el) => {
          const elat = el.lat ?? el.center.lat;
          const elng = el.lon ?? el.center.lon;
          const type = el.tags?.amenity === 'hospital' || el.tags?.healthcare === 'hospital'
            ? 'hospital'
            : 'clinic';
          return {
            id: el.id,
            name: el.tags.name,
            type,
            lat: elat,
            lng: elng,
            phone: el.tags?.phone || el.tags?.['contact:phone'] || null,
            address: el.tags?.['addr:street']
              ? `${el.tags['addr:street']}${el.tags['addr:city'] ? ', ' + el.tags['addr:city'] : ''}`
              : el.tags?.['addr:full'] || null,
            distance: haversineDistance(lat, lng, elat, elng)
          };
        })
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 20);

      setFacilities(assignDoctorsToFacilities(parsed));
    } catch (err) {
      console.error('Failed to fetch nearby facilities:', err);
      // If Overpass fails, show demo data nearby user location
      const demo = generateDemoFacilities(lat, lng);
      setFacilities(assignDoctorsToFacilities(demo));
    } finally {
      setIsSearching(false);
    }
  };

  const generateDemoFacilities = (lat, lng) => {
    const offsets = [
      { name: 'City General Hospital', type: 'hospital', dlat: 0.005, dlng: 0.007 },
      { name: 'Apollo Medical Centre', type: 'hospital', dlat: -0.008, dlng: 0.003 },
      { name: 'LifeCare Clinic', type: 'clinic', dlat: 0.002, dlng: -0.006 },
      { name: 'Green Valley Clinic', type: 'clinic', dlat: -0.004, dlng: -0.008 },
      { name: 'Sunrise Hospital', type: 'hospital', dlat: 0.010, dlng: 0.001 },
      { name: 'MedPoint Clinic', type: 'clinic', dlat: -0.006, dlng: 0.010 },
    ];
    return offsets.map((o, idx) => ({
      id: `demo_${idx}`,
      name: o.name,
      type: o.type,
      lat: lat + o.dlat,
      lng: lng + o.dlng,
      phone: '+91 98000 00000',
      address: 'Sample Street, Near You',
      distance: haversineDistance(lat, lng, lat + o.dlat, lng + o.dlng)
    }));
  };

  const filteredFacilities = useMemo(() => {
    return facilities
      .filter(f => activeFilter === 'all' || f.type === activeFilter)
      .filter(f => !searchQuery.trim() || f.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [facilities, activeFilter, searchQuery]);

  const openBookingModal = (doctor, facility) => {
    setSelectedDoctor(doctor);
    setSelectedFacilityForBooking(facility);
    setBookingForm(prev => ({ ...prev, date: '', time: '', reason: '' }));
    setBookingError('');
    setIsBookingSuccess(false);
    setSelectedMonth(new Date());
  };

  const closeBookingModal = () => {
    setSelectedDoctor(null);
    setSelectedFacilityForBooking(null);
    setIsBookingSuccess(false);
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!bookingForm.date) return setBookingError('Please select a date.');
    if (!bookingForm.time) return setBookingError('Please select a time slot.');
    if (!bookingForm.patientName || !bookingForm.reason) return setBookingError('Please fill out all details.');

    setIsSubmitting(true);
    setBookingError('');
    try {
      const response = await apiFetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: bookingForm.patientName,
          doctorName: selectedDoctor.name,
          date: bookingForm.date,
          time: bookingForm.time,
          reason: bookingForm.reason,
          status: 'Scheduled'
        })
      });
      if (!response.ok) throw new Error('Unable to save appointment.');
      setIsBookingSuccess(true);
    } catch (err) {
      setBookingError(err.message || 'Unable to save appointment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const defaultCenter = userLocation ? [userLocation.lat, userLocation.lng] : [28.5672, 77.2100];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-4xl">location_on</span>
            Nearby Facilities
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Find hospitals, clinics, and doctors near you</p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 flex-wrap">
          {['all', 'hospital', 'clinic'].map(f => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all capitalize ${
                activeFilter === f
                  ? 'bg-primary text-white shadow-lg shadow-primary/30'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-primary'
              }`}
            >
              {f === 'all' ? 'All' : f === 'hospital' ? '🏥 Hospitals' : '🏨 Clinics'}
            </button>
          ))}
        </div>
      </div>

      {/* Location error banner */}
      {locationError && (
        <div className="flex items-center gap-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 rounded-2xl px-5 py-4 text-sm">
          <span className="material-symbols-outlined shrink-0">warning</span>
          {locationError}
        </div>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6" style={{ minHeight: '75vh' }}>
        
        {/* Left: Facility List */}
        <div className="lg:col-span-2 flex flex-col gap-4 overflow-y-auto max-h-[75vh] pr-1">
          
          {/* Search */}
          <div className="relative">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">search</span>
            <input
              type="text"
              placeholder="Search facilities..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="field-input pl-11 h-12"
            />
          </div>

          {isLocating || isSearching ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 py-16 text-center">
              <span className="material-symbols-outlined text-primary text-5xl animate-spin">my_location</span>
              <p className="text-slate-500 font-medium">{isLocating ? 'Getting your location...' : 'Searching nearby facilities...'}</p>
            </div>
          ) : filteredFacilities.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 py-16 text-center">
              <span className="material-symbols-outlined text-slate-300 text-5xl">location_off</span>
              <p className="text-slate-500">No facilities found. Try adjusting your filters.</p>
            </div>
          ) : (
            filteredFacilities.map((facility) => (
              <FacilityCard
                key={facility.id}
                facility={facility}
                isSelected={selectedFacility?.id === facility.id}
                onSelect={() => {
                  setSelectedFacility(prev => prev?.id === facility.id ? null : facility);
                  setMapCenter([facility.lat, facility.lng]);
                }}
                onBook={openBookingModal}
              />
            ))
          )}
        </div>

        {/* Right: Map */}
        <div className="lg:col-span-3 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-xl" style={{ minHeight: '500px' }}>
          {!isLocating ? (
            <MapContainer
              center={defaultCenter}
              zoom={14}
              style={{ height: '100%', width: '100%', minHeight: '500px' }}
              className="z-0"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {mapCenter && <MapPanner center={mapCenter} />}

              {/* User marker */}
              {userLocation && (
                <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
                  <Popup>
                    <strong>📍 You are here</strong>
                  </Popup>
                </Marker>
              )}

              {/* Facility markers */}
              {filteredFacilities.map(f => (
                <Marker
                  key={f.id}
                  position={[f.lat, f.lng]}
                  icon={f.type === 'hospital' ? hospitalIcon : clinicIcon}
                  eventHandlers={{
                    click: () => {
                      setSelectedFacility(f);
                    }
                  }}
                >
                  <Popup>
                    <div className="text-sm">
                      <strong>{f.name}</strong>
                      <br />
                      <span className="capitalize text-slate-500">{f.type}</span>
                      <br />
                      <span className="text-slate-500">{f.distance.toFixed(1)} km away</span>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          ) : (
            <div className="flex items-center justify-center h-full bg-slate-50 dark:bg-slate-900">
              <div className="text-center">
                <span className="material-symbols-outlined text-primary text-6xl animate-pulse">map</span>
                <p className="text-slate-500 mt-3">Loading Map...</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-green-500"></div>
          <span>Your Location</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <span>Hospital</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-500"></div>
          <span>Clinic / Doctor</span>
        </div>
      </div>

      {/* Booking Modal */}
      {selectedDoctor && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div className="flex items-center gap-4">
                <img src={selectedDoctor.image} alt={selectedDoctor.name} className="w-14 h-14 rounded-2xl bg-primary/10" />
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">{selectedDoctor.name}</h2>
                  <p className="text-primary font-semibold text-sm">{selectedDoctor.speciality}</p>
                  {selectedFacilityForBooking && (
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <span className="material-symbols-outlined text-xs">location_on</span>
                      {selectedFacilityForBooking.name}
                    </p>
                  )}
                </div>
              </div>
              <button onClick={closeBookingModal} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {isBookingSuccess ? (
                <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
                  <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center animate-in zoom-in duration-300">
                    <span className="material-symbols-outlined text-5xl text-emerald-500">check_circle</span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Appointment Booked!</h3>
                  <p className="text-slate-500 max-w-xs">
                    Your appointment with <strong>{selectedDoctor.name}</strong> on <strong>{bookingForm.date}</strong> at <strong>{bookingForm.time}</strong> has been confirmed.
                  </p>
                  <button
                    onClick={closeBookingModal}
                    className="mt-4 px-8 py-3 bg-primary text-white rounded-2xl font-bold hover:bg-primary/90 transition-colors"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleBookSubmit} className="space-y-6">
                  {/* Calendar */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-slate-700 dark:text-slate-300">Select Date</h3>
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => setSelectedMonth(m => { const n = new Date(m); n.setMonth(n.getMonth() - 1); return n; })} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                          <span className="material-symbols-outlined text-sm">chevron_left</span>
                        </button>
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                          {selectedMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
                        </span>
                        <button type="button" onClick={() => setSelectedMonth(m => { const n = new Date(m); n.setMonth(n.getMonth() + 1); return n; })} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                          <span className="material-symbols-outlined text-sm">chevron_right</span>
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-7 gap-1 mb-2">
                      {WEEKDAY_LABELS.map((d, i) => <div key={i} className="text-center text-[10px] font-bold text-slate-400 uppercase">{d}</div>)}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {calendarDays.map((day) => {
                        const isPast = new Date(day.iso + 'T00:00:00') < new Date(new Date().setHours(0,0,0,0));
                        const isSelected = bookingForm.date === day.iso;
                        return (
                          <button
                            type="button"
                            key={day.iso}
                            disabled={isPast || !day.inCurrentMonth}
                            onClick={() => setBookingForm(f => ({ ...f, date: day.iso }))}
                            className={`aspect-square flex items-center justify-center rounded-xl text-sm font-medium transition-all ${
                              !day.inCurrentMonth ? 'opacity-20 cursor-not-allowed' :
                              isPast ? 'opacity-30 cursor-not-allowed' :
                              isSelected ? 'bg-primary text-white shadow-lg shadow-primary/30 scale-105' :
                              'hover:bg-primary/10 hover:text-primary'
                            }`}
                          >
                            {day.dayOfMonth}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Time Slots */}
                  <div>
                    <h3 className="font-bold text-slate-700 dark:text-slate-300 mb-3">Select Time</h3>
                    <div className="grid grid-cols-3 gap-2">
                      {TIME_SLOTS.map(slot => (
                        <button
                          type="button"
                          key={slot}
                          onClick={() => setBookingForm(f => ({ ...f, time: slot }))}
                          className={`py-2.5 px-3 rounded-xl text-sm font-bold transition-all ${
                            bookingForm.time === slot
                              ? 'bg-primary text-white shadow-lg shadow-primary/30'
                              : 'bg-slate-100 dark:bg-slate-800 hover:bg-primary/10 hover:text-primary'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Patient Details */}
                  <div className="space-y-4">
                    <h3 className="font-bold text-slate-700 dark:text-slate-300">Patient Details</h3>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Patient Name</label>
                      <input
                        type="text"
                        value={bookingForm.patientName}
                        onChange={e => setBookingForm(f => ({ ...f, patientName: e.target.value }))}
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        placeholder="Your full name"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Reason for Visit</label>
                      <textarea
                        value={bookingForm.reason}
                        onChange={e => setBookingForm(f => ({ ...f, reason: e.target.value }))}
                        className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
                        rows={3}
                        placeholder="Brief description of your concern"
                        required
                      />
                    </div>
                  </div>

                  {bookingError && (
                    <div className="flex items-center gap-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-4 py-3 rounded-2xl text-sm">
                      <span className="material-symbols-outlined text-sm">error</span>
                      {bookingError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-4 px-6 bg-primary text-white font-bold rounded-2xl shadow-lg shadow-primary/30 hover:bg-primary/90 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <><span className="material-symbols-outlined animate-spin">refresh</span> Booking...</>
                    ) : (
                      <><span className="material-symbols-outlined">event_available</span> Confirm Appointment</>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// === Facility Card Component ===
function FacilityCard({ facility, isSelected, onSelect, onBook }) {
  return (
    <div className={`surface-card overflow-hidden transition-all cursor-pointer border-2 ${
      isSelected ? 'border-primary ring-4 ring-primary/5 shadow-lg' : 'border-transparent hover:border-primary/20'
    }`}>
      {/* Card Header */}
      <div className="p-4" onClick={onSelect}>
        <div className="flex items-start gap-3">
          <div className={`p-2.5 rounded-xl shrink-0 ${facility.type === 'hospital' ? 'bg-red-50 dark:bg-red-900/20 text-red-500' : 'bg-blue-50 dark:bg-blue-900/20 text-blue-500'}`}>
            <span className="material-symbols-outlined text-xl">{facility.type === 'hospital' ? 'local_hospital' : 'medical_services'}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-slate-900 dark:text-white text-[15px] leading-tight truncate">{facility.name}</h4>
            <div className="flex items-center gap-2 mt-1">
               <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-md ${facility.type === 'hospital' ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400' : 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'}`}>
                 {facility.type}
               </span>
               <span className="text-xs font-bold text-primary">{facility.distance < 1 ? `${(facility.distance * 1000).toFixed(0)}m` : `${facility.distance.toFixed(1)}km`}</span>
            </div>
          </div>
          <div className="shrink-0 pt-1">
            <span className={`material-symbols-outlined text-sm transition-transform duration-300 ${isSelected ? 'rotate-180 text-primary' : 'text-slate-400'}`}>expand_more</span>
          </div>
        </div>

        {facility.phone && (
          <div className="flex items-center gap-2 mt-3 text-xs text-slate-500 font-medium">
            <span className="material-symbols-outlined text-[14px]">phone</span>
            {facility.phone}
          </div>
        )}
      </div>

      {/* Expanded: Doctor list */}
      {isSelected && facility.doctors && (
        <div className="bg-slate-50/50 dark:bg-slate-900/30 border-t border-slate-100 dark:border-slate-800 px-4 pb-4 pt-3 space-y-2">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Available Specialists</p>
          {facility.doctors.map((doc, idx) => (
            <div key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50 hover:border-primary/30 transition-all group hover:scale-[1.01]">
              <img src={doc.image} alt={doc.name} className="w-10 h-10 rounded-xl bg-primary/10 shrink-0 object-cover" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{doc.name}</p>
                <p className="text-[11px] font-semibold text-primary">{doc.speciality}</p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onBook(doc, facility);
                }}
                className="shrink-0 px-4 py-2 bg-primary text-white text-xs font-bold rounded-lg hover:brightness-110 active:scale-95 transition-all shadow-md shadow-primary/20"
              >
                Book
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
