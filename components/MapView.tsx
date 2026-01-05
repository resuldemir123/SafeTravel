  import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { CATEGORY_ICONS, CATEGORY_LABELS } from '../constants';
import { Coordinates, IncidentReport, Severity } from '../types';

interface MapViewProps {
  center: Coordinates;
  reports: IncidentReport[];
  onMapClick: (coords: Coordinates) => void;
  userLocation?: Coordinates | null;
  timeFilter?: '24h' | '7d' | '30d' | null;
  showHeatmap?: boolean;
}

export interface MapViewRef {
  zoomIn: () => void;
  zoomOut: () => void;
}

// Since we are loading Leaflet via CDN in index.html, we access it via window
declare global {
  interface Window {
    L: any;
  }
}

const MapView = forwardRef<MapViewRef, MapViewProps>(({
  center, 
  reports, 
  onMapClick, 
  userLocation,
  timeFilter,
  showHeatmap = false
}, ref) => {
  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<any>(null); // MarkerClusterGroup
  const userLocationMarkerRef = useRef<any>(null);
  const heatmapLayerRef = useRef<any>(null);

  // Severity renkleri
  const getSeverityColor = (severity: Severity): string => {
    switch (severity) {
      case Severity.SAFE:
        return '#22C55E'; // Yeşil
      case Severity.LOW:
        return '#FBBF24'; // Sarı
      case Severity.MEDIUM:
        return '#F59E0B'; // Turuncu
      case Severity.HIGH:
        return '#DC2626'; // Kırmızı
      default:
        return '#6B7280'; // Gri
    }
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    if (window.L) {
      mapRef.current = window.L.map(mapContainerRef.current).setView([center.lat, center.lng], 14);

      // TomTom Harita Tile Layer
      const TOMTOM_API_KEY = import.meta.env.VITE_TOMTOM_API_KEY || 'fSGD3PdX3gOZuHRg5KOHlJzlfQZUJaVw';
      
      // TomTom Basic style tile layer
      window.L.tileLayer(`https://api.tomtom.com/map/1/tile/basic/main/{z}/{x}/{y}.png?key=${TOMTOM_API_KEY}`, {
        attribution: '&copy; <a href="https://www.tomtom.com" target="_blank">TomTom</a>',
        maxZoom: 22,
        tileSize: 256,
        zoomOffset: 0
      }).addTo(mapRef.current);

      mapRef.current.on('click', (e: any) => {
        onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng });
      });

      // MarkerClusterGroup oluştur
      if (window.L.markerClusterGroup) {
        markersRef.current = window.L.markerClusterGroup({
          chunkedLoading: true,
          maxClusterRadius: 50,
          spiderfyOnMaxZoom: true,
          showCoverageOnHover: false,
          zoomToBoundsOnClick: true
        });
        markersRef.current.addTo(mapRef.current);
      }
    }
  }, []); // Init once

  // Update Center
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.flyTo([center.lat, center.lng], mapRef.current.getZoom());
    }
  }, [center]);

  // Update User Location Marker
  useEffect(() => {
    if (!mapRef.current || !window.L) return;

    // Remove existing user location marker
    if (userLocationMarkerRef.current) {
      userLocationMarkerRef.current.remove();
      userLocationMarkerRef.current = null;
    }

    // Add user location marker if available
    if (userLocation) {
      const userIconHtml = `
        <div class="flex items-center justify-center w-10 h-10 rounded-full border-3 shadow-lg animate-pulse" style="border-color: #22C55E; background-color: rgba(34, 197, 94, 0.2);">
          <div class="w-4 h-4 rounded-full border-2 border-white" style="background-color: #22C55E;"></div>
        </div>
      `;

      const userIcon = window.L.divIcon({
        html: userIconHtml,
        className: 'user-location-icon',
        iconSize: [40, 40],
        iconAnchor: [20, 20],
        popupAnchor: [0, -20]
      });

      userLocationMarkerRef.current = window.L.marker(
        [userLocation.lat, userLocation.lng], 
        { icon: userIcon, zIndexOffset: 1000 }
      )
        .addTo(mapRef.current)
        .bindPopup(`
          <div class="font-sans">
            <strong class="block text-sm mb-1" style="color: #22C55E;">📍 Konumunuz</strong>
            <p class="text-xs" style="color: #334155;">Lat: ${userLocation.lat.toFixed(6)}</p>
            <p class="text-xs" style="color: #334155;">Lng: ${userLocation.lng.toFixed(6)}</p>
          </div>
        `);
    }
  }, [userLocation]);

  // Update Heatmap
  useEffect(() => {
    if (!mapRef.current || !window.L || !showHeatmap) {
      // Remove heatmap if exists
      if (heatmapLayerRef.current) {
        mapRef.current?.removeLayer(heatmapLayerRef.current);
        heatmapLayerRef.current = null;
      }
      return;
    }

    // HIGH severity raporları için heatmap
    const highSeverityReports = reports.filter(r => r.severity === Severity.HIGH);
    
    if (highSeverityReports.length === 0) return;

    // Remove existing heatmap
    if (heatmapLayerRef.current) {
      mapRef.current.removeLayer(heatmapLayerRef.current);
    }

    // Heatmap data points (lat, lng, intensity)
    const heatmapData = highSeverityReports.map(report => [
      report.coordinates.lat,
      report.coordinates.lng,
      1.0 // Intensity
    ]);

    if (window.L.heatLayer) {
      heatmapLayerRef.current = window.L.heatLayer(heatmapData, {
        radius: 25,
        blur: 15,
        maxZoom: 17,
        gradient: {
          0.0: 'blue',
          0.5: 'yellow',
          1.0: 'red'
        }
      }).addTo(mapRef.current);
    }
  }, [reports, showHeatmap]);

  // Update Markers with Clustering
  useEffect(() => {
    if (!mapRef.current || !window.L) return;

    // Clear existing markers
    if (markersRef.current) {
      markersRef.current.clearLayers();
    } else {
      // Create cluster group if doesn't exist
      if (window.L.markerClusterGroup) {
        markersRef.current = window.L.markerClusterGroup({
          chunkedLoading: true,
          maxClusterRadius: 50,
          spiderfyOnMaxZoom: true,
          showCoverageOnHover: false,
          zoomToBoundsOnClick: true
        });
        markersRef.current.addTo(mapRef.current);
      }
    }

    // Create markers for each report
    const markers: any[] = [];
    
    reports.forEach(report => {
      const severityColor = getSeverityColor(report.severity);
      
      const iconHtml = `
        <div class="flex items-center justify-center w-8 h-8 rounded-full border-2 border-white shadow-lg" style="background-color: ${severityColor};">
          <span class="text-sm">${CATEGORY_ICONS[report.category]}</span>
        </div>
      `;

      const icon = window.L.divIcon({
        html: iconHtml,
        className: 'custom-div-icon',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16]
      });

      const marker = window.L.marker(
        [report.coordinates.lat, report.coordinates.lng], 
        { icon }
      ).bindPopup(`
        <div class="font-sans" style="min-width: 200px;">
          <strong class="block text-sm mb-1" style="color: #0F172A;">${report.title}</strong>
          <p class="text-xs mb-2" style="color: #334155;">${report.description}</p>
          <div class="flex items-center justify-between">
            <span class="text-[10px] uppercase font-bold px-2 py-1 rounded" style="background-color: #EFF6FF; color: #2563EB;">${CATEGORY_LABELS[report.category]}</span>
            <span class="text-[10px] font-semibold px-2 py-1 rounded" style="background-color: ${severityColor}20; color: ${severityColor};">${report.severity}</span>
          </div>
        </div>
      `);

      markers.push(marker);
    });

    // Add all markers to cluster group
    if (markersRef.current && markers.length > 0) {
      markersRef.current.addLayers(markers);
    }
  }, [reports]);

  // Expose zoom functions to parent
  useImperativeHandle(ref, () => ({
    zoomIn: () => {
      if (mapRef.current) {
        mapRef.current.zoomIn();
      }
    },
    zoomOut: () => {
      if (mapRef.current) {
        mapRef.current.zoomOut();
      }
    }
  }));

  return <div ref={mapContainerRef} className="w-full h-full z-0" />;
});

MapView.displayName = 'MapView';

export default MapView;
