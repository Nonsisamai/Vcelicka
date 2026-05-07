// ============================================================
// VČELIČKA – Maps & Places Service
// Google Maps + Places API pre lokálnych poskytovateľov
// ============================================================

let mapInstance = null;
let markers = [];
let userMarker = null;
let infoWindow = null;

// ---- Načítaj Google Maps skript dynamicky ----
export function loadGoogleMaps() {
  return new Promise((resolve, reject) => {
    if (window.google?.maps) { resolve(); return; }
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${window.GOOGLE_MAPS_API_KEY}&libraries=places&language=sk&region=SK`;
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

// ---- Získaj polohu používateľa ----
export function getUserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      // Default: Žilina centrum
      resolve({ lat: 49.2237, lng: 18.7394 });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      ()  => resolve({ lat: 49.2237, lng: 18.7394 }),
      { timeout: 8000 }
    );
  });
}

// ---- Inicializuj mapu ----
export async function initMap(containerId, center) {
  const { Map } = await google.maps.importLibrary('maps');
  const { AdvancedMarkerElement } = await google.maps.importLibrary('marker').catch(() => ({ AdvancedMarkerElement: null }));

  mapInstance = new Map(document.getElementById(containerId), {
    center,
    zoom: 13,
    mapId: 'DEMO_MAP_ID',
    disableDefaultUI: false,
    zoomControl: true,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false,
    styles: DARK_MAP_STYLE,
  });

  infoWindow = new google.maps.InfoWindow();

  // Marker pre používateľa
  userMarker = new google.maps.Marker({
    position: center,
    map: mapInstance,
    title: 'Tvoja poloha',
    icon: {
      path: google.maps.SymbolPath.CIRCLE,
      scale: 10,
      fillColor: '#3b82f6',
      fillOpacity: 1,
      strokeColor: '#fff',
      strokeWeight: 2,
    },
    zIndex: 999,
  });

  return mapInstance;
}

// ---- Zobraz poskytovateľov z Firestore na mape ----
export function showProvidersOnMap(providers, onClickCallback) {
  clearMarkers();
  providers.forEach(p => {
    if (!p.location) return;
    const marker = new google.maps.Marker({
      position: { lat: p.location.latitude, lng: p.location.longitude },
      map: mapInstance,
      title: p.title,
      icon: {
        url: _createMarkerIcon(p.category),
        scaledSize: new google.maps.Size(40, 40),
      },
    });
    marker.addListener('click', () => {
      infoWindow.setContent(_createInfoWindowContent(p));
      infoWindow.open(mapInstance, marker);
      if (onClickCallback) onClickCallback(p);
    });
    markers.push(marker);
  });
}

// ---- Hľadaj miestne firmy cez Places API ----
export function searchNearbyPlaces(center, query, radius = 5000) {
  return new Promise((resolve) => {
    const service = new google.maps.places.PlacesService(mapInstance);
    service.nearbySearch({
      location: center,
      radius,
      keyword: query,
      type: ['establishment'],
    }, (results, status) => {
      if (status === google.maps.places.PlacesServiceStatus.OK) {
        resolve(results.map(_formatPlaceResult));
      } else {
        resolve([]);
      }
    });
  });
}

// ---- Textové vyhľadávanie firiem ----
export function textSearchPlaces(query, center) {
  return new Promise((resolve) => {
    const service = new google.maps.places.PlacesService(mapInstance);
    service.textSearch({ query, location: center, radius: 10000 }, (results, status) => {
      if (status === google.maps.places.PlacesServiceStatus.OK) {
        resolve(results.map(_formatPlaceResult));
      } else {
        resolve([]);
      }
    });
  });
}

// ---- Detail miesta (rating, telefón, hodiny) ----
export function getPlaceDetails(placeId) {
  return new Promise((resolve) => {
    const service = new google.maps.places.PlacesService(mapInstance);
    service.getDetails({
      placeId,
      fields: ['name','rating','user_ratings_total','formatted_phone_number',
               'opening_hours','vicinity','price_level','website','photos'],
    }, (result, status) => {
      if (status === google.maps.places.PlacesServiceStatus.OK) {
        resolve({
          rating:        result.rating || null,
          ratingCount:   result.user_ratings_total || 0,
          phone:         result.formatted_phone_number || null,
          openNow:       result.opening_hours?.isOpen() || null,
          hours:         result.opening_hours?.weekday_text || [],
          address:       result.vicinity || null,
          priceLevel:    result.price_level || null,
          website:       result.website || null,
          photo:         result.photos?.[0]?.getUrl({ maxWidth: 400 }) || null,
        });
      } else {
        resolve({});
      }
    });
  });
}

// ---- Čistenie markerov ----
export function clearMarkers() {
  markers.forEach(m => m.setMap(null));
  markers = [];
}

// ---- Helpers ----
function _formatPlaceResult(place) {
  return {
    id:         place.place_id,
    name:       place.name,
    address:    place.vicinity,
    rating:     place.rating || null,
    ratingCount: place.user_ratings_total || 0,
    openNow:    place.opening_hours?.isOpen() || null,
    location: {
      latitude:  place.geometry.location.lat(),
      longitude: place.geometry.location.lng(),
    },
    photo: place.photos?.[0]?.getUrl({ maxWidth: 300 }) || null,
    isGooglePlace: true,
  };
}

function _createMarkerIcon(category) {
  const emojis = {
    sewing:    '🧵', cleaning: '🧹', digging: '⛏️',
    delivery:  '🚗', garden:   '🌿', repair:  '🔧',
    default:   '📍'
  };
  const emoji = emojis[category] || emojis.default;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
    <circle cx="20" cy="20" r="18" fill="#1e3554" stroke="#f59e0b" stroke-width="2"/>
    <text x="20" y="26" font-size="18" text-anchor="middle">${emoji}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

function _createInfoWindowContent(p) {
  return `
    <div style="font-family:'DM Sans',sans-serif;padding:4px;min-width:180px;max-width:240px;">
      <div style="font-weight:700;font-size:14px;margin-bottom:4px;">${p.title || p.name}</div>
      <div style="color:#64748b;font-size:12px;margin-bottom:6px;">${p.categoryLabel || ''}</div>
      ${p.rating ? `<div style="color:#f59e0b;font-size:12px;">★ ${p.rating} (${p.ratingCount})</div>` : ''}
      ${p.price ? `<div style="font-weight:600;font-size:13px;margin-top:4px;">${p.price}</div>` : ''}
      <button onclick="window._mapCardClick('${p.id}')"
        style="margin-top:8px;padding:6px 14px;background:#f59e0b;border:none;border-radius:8px;
               font-weight:600;font-size:12px;cursor:pointer;width:100%;">
        Zobraziť detail
      </button>
    </div>`;
}

// ---- Dark map style ----
const DARK_MAP_STYLE = [
  { elementType: 'geometry',   stylers: [{ color: '#0c1828' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0c1828' }] },
  { elementType: 'labels.text.fill',   stylers: [{ color: '#94a3b8' }] },
  { featureType: 'road',        elementType: 'geometry',            stylers: [{ color: '#192d44' }] },
  { featureType: 'road',        elementType: 'geometry.stroke',     stylers: [{ color: '#0c1828' }] },
  { featureType: 'road',        elementType: 'labels.text.fill',    stylers: [{ color: '#64748b' }] },
  { featureType: 'water',       elementType: 'geometry',            stylers: [{ color: '#0c1828' }] },
  { featureType: 'poi',         elementType: 'geometry',            stylers: [{ color: '#111f30' }] },
  { featureType: 'poi',         elementType: 'labels.text.fill',    stylers: [{ color: '#64748b' }] },
  { featureType: 'transit',     elementType: 'geometry',            stylers: [{ color: '#111f30' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke',  stylers: [{ color: '#1e3554' }] },
];
