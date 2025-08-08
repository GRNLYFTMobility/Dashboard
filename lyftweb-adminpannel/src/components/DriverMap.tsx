'use client';

import React, { useRef, useEffect } from 'react';
import { DriverMapData } from '../types/driver-vehicle';
import { ServiceType } from '../constants';
import { MapPin, Car, Bike, Truck, Umbrella } from 'lucide-react';

type DriverMapProps = {
  drivers: DriverMapData[];
  onDriverClick?: (driverId: string) => void;
  center?: { lat: number; lng: number } | null;
  zoom?: number;
};

const DriverMap: React.FC<DriverMapProps> = ({ 
  drivers, 
  onDriverClick,
  center = null, 
  zoom = 12 
}) => {
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initialize the map if it doesn't exist yet
    if (!mapRef.current && mapContainerRef.current) {
      // Check if Google Maps API is loaded
      if (window.google && window.google.maps) {
        initializeMap();
      } else {
        // If Google Maps API isn't loaded yet, load it dynamically
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}&libraries=places`;
        script.async = true;
        script.onload = initializeMap;
        document.head.appendChild(script);
      }
    } else {
      // If map already exists, update markers
      updateDriverMarkers();
    }
  }, [drivers]);

  // Initialize the Google Map
  const initializeMap = () => {
    if (!mapContainerRef.current) return;

    // Default map center (can be overridden by props or first driver)
    let mapCenter = { lat: 20.5937, lng: 78.9629 }; // Default to center of India
    
    if (center) {
      mapCenter = center;
    } else if (drivers.length > 0 && drivers[0].current_location) {
      mapCenter = {
        lat: drivers[0].current_location.latitude,
        lng: drivers[0].current_location.longitude
      };
    }

    // Create the map
    mapRef.current = new google.maps.Map(mapContainerRef.current, {
      center: mapCenter,
      zoom: zoom,
      mapTypeControl: true,
      streetViewControl: false,
      fullscreenControl: true,
      zoomControl: true,
    });

    // Add markers for all drivers
    updateDriverMarkers();
  };

  // Update markers when drivers data changes
  const updateDriverMarkers = () => {
    if (!mapRef.current) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];

    // Add new markers for each driver
    drivers.forEach(driver => {
      if (!driver.current_location) return;

      // Create marker
      const marker = new google.maps.Marker({
        position: {
          lat: driver.current_location.latitude,
          lng: driver.current_location.longitude
        },
        map: mapRef.current,
        title: driver.full_name,
        icon: getMarkerIconByServiceType(driver.service_type),
      });

      // Create info window with driver details
      const infoContent = `
        <div class="p-2">
          <div class="font-bold">${driver.full_name}</div>
          <div class="text-sm">
            <div>${getServiceTypeLabel(driver.service_type)}</div>
            ${driver.rating ? `<div>Rating: ${driver.rating.toFixed(1)} ⭐</div>` : ''}
            ${driver.vehicle ? `<div>Vehicle: ${driver.vehicle.make} ${driver.vehicle.model}</div>` : ''}
            ${driver.vehicle ? `<div>Plate: ${driver.vehicle.license_plate}</div>` : ''}
            <div class="mt-1 ${driver.is_online ? 'text-green-600' : 'text-gray-500'}">${driver.is_online ? '● Online' : '● Offline'}</div>
            ${driver.current_ride ? `<div class="mt-1 text-blue-600">Currently on ride</div>` : ''}
          </div>
        </div>
      `;

      const infoWindow = new google.maps.InfoWindow({
        content: infoContent,
      });

      // Add click event to marker
      marker.addListener('click', () => {
        // Close any open info windows
        markersRef.current.forEach(m => {
          const infoWindow = (m as any).infoWindow;
          if (infoWindow) infoWindow.close();
        });

        // Open this info window
        infoWindow.open(mapRef.current, marker);

        // Store reference to this info window on the marker
        (marker as any).infoWindow = infoWindow;

        // Call the onDriverClick callback if provided
        if (onDriverClick) {
          onDriverClick(driver.id);
        }
      });

      // Store the marker in our ref
      markersRef.current.push(marker);
    });

    // Adjust map bounds to fit all markers if we have multiple drivers
    if (drivers.length > 1) {
      const bounds = new google.maps.LatLngBounds();
      markersRef.current.forEach(marker => {
        bounds.extend(marker.getPosition()!);
      });
      mapRef.current.fitBounds(bounds);
    }
  };

  const getMarkerIconByServiceType = (serviceType: ServiceType): google.maps.Icon | string => {
    // Use custom marker icons based on service type
    // This is a simple implementation - you can replace with custom SVGs or images
    const size = new google.maps.Size(36, 36);
    const anchor = new google.maps.Point(18, 36);

    switch (serviceType) {
      case 'cab':
        return {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: '#3b82f6', // blue
          fillOpacity: 0.8,
          strokeWeight: 2,
          strokeColor: '#1e40af',
        };
      case 'bike':
        return {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#22c55e', // green
          fillOpacity: 0.8,
          strokeWeight: 2,
          strokeColor: '#166534',
        };
      case 'auto':
        return {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 9,
          fillColor: '#eab308', // yellow
          fillOpacity: 0.8,
          strokeWeight: 2,
          strokeColor: '#854d0e',
        };
      case 'toto':
        return {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 9,
          fillColor: '#a855f7', // purple
          fillOpacity: 0.8,
          strokeWeight: 2,
          strokeColor: '#6b21a8',
        };
      default:
        return {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 9,
          fillColor: '#64748b', // gray
          fillOpacity: 0.8,
          strokeWeight: 2,
          strokeColor: '#334155',
        };
    }
  };

  const getServiceTypeLabel = (serviceType: ServiceType): string => {
    switch (serviceType) {
      case 'cab': return 'Cab';
      case 'bike': return 'Bike';
      case 'auto': return 'Auto';
      case 'toto': return 'Toto';
      default: return serviceType;
    }
  };

  return (
    <div className="h-full w-full bg-gray-100 rounded">
      <div ref={mapContainerRef} className="h-full w-full rounded" />
    </div>
  );
};

export default DriverMap; 