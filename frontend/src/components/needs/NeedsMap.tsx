import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { where } from 'firebase/firestore';
import { Need } from '../../types';
import { useFirestoreListener } from '../../hooks/useFirestoreListener';
import 'leaflet/dist/leaflet.css';

const BAND_COLORS = {
  green: '#057A55',
  amber: '#FF5A1F',
  red: '#E02424',
};

interface NeedsMapProps {
  needs: Need[];
  onNeedClick?: (need: Need) => void;
}

function MapUpdater({ needs }: { needs: Need[] }) {
  const map = useMap();
  useEffect(() => {
    if (needs.length > 0) {
      const bounds = needs
        .filter(n => n.latitude && n.longitude)
        .map(n => [n.latitude, n.longitude] as [number, number]);
      if (bounds.length > 0) {
        try { map.fitBounds(bounds, { padding: [20, 20] }); } catch {}
      }
    }
  }, [needs.length]);
  return null;
}

export function NeedsMap({ needs: initialNeeds, onNeedClick }: NeedsMapProps) {
  const [liveNeeds, setLiveNeeds] = useState<Need[]>(initialNeeds);

  // Real-time updates from Firestore
  useFirestoreListener({
    collectionPath: 'needs',
    constraints: [where('status', '!=', 'merged')],
    onData: (docs) => setLiveNeeds(docs as Need[]),
  });

  // Fall back to prop-passed needs if listener hasn't fired yet
  const activeNeeds = liveNeeds.length > 0 ? liveNeeds : initialNeeds.filter(n => n.status !== 'merged');

  return (
    <div className="h-96 rounded-lg overflow-hidden border border-gray-200">
      <MapContainer
        center={[20, 0]}
        zoom={2}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapUpdater needs={activeNeeds} />
        {activeNeeds.map(need => (
          <CircleMarker
            key={need.id}
            center={[need.latitude || 0, need.longitude || 0]}
            radius={Math.max(6, Math.min(20, need.affectedPopulation / 10))}
            pathOptions={{
              color: BAND_COLORS[need.urgencyBand] || BAND_COLORS.green,
              fillColor: BAND_COLORS[need.urgencyBand] || BAND_COLORS.green,
              fillOpacity: 0.7,
              weight: 2,
            }}
            eventHandlers={{ click: () => onNeedClick?.(need) }}
          >
            <Popup>
              <div className="text-sm min-w-48">
                <p className="font-semibold text-gray-900">{need.category}</p>
                <p className="text-gray-600 mt-1">{need.severityDescription?.substring(0, 120)}...</p>
                <div className="mt-2 space-y-1 text-xs text-gray-500">
                  <p>Urgency: <span className="font-medium text-gray-700">{need.urgencyScore}/100</span></p>
                  <p>Affected: <span className="font-medium text-gray-700">{need.affectedPopulation} people</span></p>
                  <p>Status: <span className="font-medium text-gray-700 capitalize">{need.status}</span></p>
                </div>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
