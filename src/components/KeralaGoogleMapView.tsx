import { useMemo, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
} from '@vis.gl/react-google-maps';
import { KERALA_DISTRICTS } from '../data/districts';
import { PlaceRecord } from '../data/gazetteer';
import { Compass, MapPin } from 'lucide-react';

export interface KeralaGoogleMapViewProps {
  places: PlaceRecord[];
  activePlaceId: string;
  onDriveCoordinates: (lat: number, lon: number, label?: string) => void;
}

const KERALA_CENTER = { lat: 10.35, lng: 76.3 };
const GMP_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

export function KeralaGoogleMapView({
  places,
  onDriveCoordinates,
}: KeralaGoogleMapViewProps) {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';
  const [selectedDistrictId, setSelectedDistrictId] = useState<string | null>(null);
  const [mapType, setMapType] = useState<'roadmap' | 'hybrid'>('hybrid');

  const selectedDistrict = useMemo(
    () => KERALA_DISTRICTS.find((d) => d.id === selectedDistrictId) ?? null,
    [selectedDistrictId]
  );

  // Representative district headquarters pins from verified local dataset
  const districtPins = useMemo(
    () =>
      KERALA_DISTRICTS.map((d) => {
        const match =
          places.find((p) => p.districtId === d.id && p.category === 'town') ??
          places.find((p) => p.districtId === d.id);
        return {
          district: d,
          lat: match?.lat ?? d.lat,
          lng: match?.lon ?? d.lon,
          label: match?.name_en ?? d.name,
        };
      }),
    [places]
  );

  if (!apiKey) {
    return (
      <div className="w-full h-full min-h-[380px] rounded border border-[var(--nv-border)] bg-[#0b1814] flex flex-col items-center justify-center p-6 text-center gap-3">
        <MapPin className="w-8 h-8 text-[var(--nv-gold)]" />
        <div className="text-sm font-semibold text-[var(--nv-cream)]">
          Google Maps Live View is not configured
        </div>
        <p className="text-xs text-[var(--nv-muted)] max-w-md leading-relaxed">
          Your free OpenFreeMap / MapLibre atlas and real 3D Kerala streets remain active. Configure a Google Maps key in your environment to enable satellite hybrid preview.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[460px] rounded overflow-hidden border border-[var(--nv-border)] bg-[#091511]">
      <APIProvider
        apiKey={apiKey}
        language="en"
        region="IN"
        solutionChannel="GMP_codeassist_v1_aistudio"
      >
        <GoogleMap
          className="w-full h-[460px]"
          defaultCenter={KERALA_CENTER}
          defaultZoom={7}
          mapId="DEMO_MAP_ID"
          mapTypeId={mapType}
          mapTypeControl={false}
          gestureHandling="greedy"
          disableDefaultUI={false}
          streetViewControl={true}
          internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
        >
          {districtPins.map(({ district, lat, lng, label }) => {
            const isSel = selectedDistrictId === district.id;
            return (
              <AdvancedMarker
                key={district.id}
                position={{ lat, lng }}
                title={`${district.name} — ${label}`}
                onClick={() => setSelectedDistrictId(district.id)}
              >
                <Pin
                  background={isSel ? '#f4c95d' : '#1b7a58'}
                  glyphColor="#081410"
                  borderColor="#f6f1e4"
                />
              </AdvancedMarker>
            );
          })}

          {selectedDistrict && (() => {
            const pin = districtPins.find((p) => p.district.id === selectedDistrict.id);
            if (!pin) return null;
            return (
              <InfoWindow
                position={{ lat: pin.lat, lng: pin.lng }}
                onCloseClick={() => setSelectedDistrictId(null)}
              >
                <div className="text-[#10201a] p-1 space-y-1.5 min-w-[175px]">
                  <div className="text-xs font-bold leading-tight">{selectedDistrict.name}</div>
                  <div className="text-[10px] text-[#3a544a]">
                    {selectedDistrict.regionProfile.replace(/_/g, ' ')} · {selectedDistrict.areaKm2} km²
                  </div>
                  <button
                    type="button"
                    onClick={() => onDriveCoordinates(pin.lat, pin.lng, pin.label)}
                    className="w-full py-1 px-2 rounded bg-[#145940] hover:bg-[#197051] text-[#f8f5ea] text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Compass className="w-3 h-3" />
                    Drive {pin.label}
                  </button>
                </div>
              </InfoWindow>
            );
          })()}
        </GoogleMap>
      </APIProvider>

      {/* Subtle Map Type Toggle */}
      <div className="absolute top-3 left-3 z-10 flex rounded overflow-hidden border border-[var(--nv-border)] bg-[#0b1814]/90 text-[10px] shadow-md">
        <button
          type="button"
          onClick={() => setMapType('hybrid')}
          className={`px-2.5 py-1 font-semibold cursor-pointer ${
            mapType === 'hybrid'
              ? 'bg-[var(--nv-gold)] text-[#101c18]'
              : 'text-[var(--nv-muted)] hover:text-white'
          }`}
        >
          Satellite Hybrid
        </button>
        <button
          type="button"
          onClick={() => setMapType('roadmap')}
          className={`px-2.5 py-1 font-semibold cursor-pointer ${
            mapType === 'roadmap'
              ? 'bg-[var(--nv-gold)] text-[#101c18]'
              : 'text-[var(--nv-muted)] hover:text-white'
          }`}
        >
          Road Map
        </button>
      </div>
    </div>
  );
}
