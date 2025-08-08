'use client';

import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, FeatureGroup, Polygon } from 'react-leaflet';
import { EditControl } from 'react-leaflet-draw';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw/dist/leaflet.draw.css';
import dynamic from 'next/dynamic';
import { Button } from './Button';

// GeoJSON types
declare namespace GeoJSON {
  type Position = number[];
  
  interface Geometry {
    type: string;
    coordinates: any;
  }
  
  interface Polygon extends Geometry {
    type: 'Polygon';
    coordinates: number[][][];
  }
}

interface ZoneMapProps {
  existingBoundaries: GeoJSON.Polygon | null;
  onBoundariesChange: (polygon: GeoJSON.Polygon | null) => void;
}

// Convert Leaflet LatLngs to GeoJSON coordinates
const latLngsToCoordinates = (latLngs: L.LatLng[]): number[][][] => {
  // GeoJSON uses [longitude, latitude] format
  const coordinates = latLngs.map(latLng => [latLng.lng, latLng.lat]);
  
  // GeoJSON polygons need to be closed (first point = last point)
  if (coordinates.length > 0 && 
    (coordinates[0][0] !== coordinates[coordinates.length - 1][0] || 
     coordinates[0][1] !== coordinates[coordinates.length - 1][1])) {
    coordinates.push([...coordinates[0]]);
  }
  
  // Return as a GeoJSON polygon coordinates array
  return [coordinates];
};

// Convert GeoJSON coordinates to Leaflet LatLngs
const coordinatesToLatLngs = (coordinates: number[][][]): L.LatLng[] => {
  if (!coordinates || !coordinates[0]) return [];
  
  // GeoJSON uses [longitude, latitude] format, Leaflet uses [latitude, longitude]
  return coordinates[0].map(coord => L.latLng(coord[1], coord[0]));
};

// Define types for the component props
interface ZoneMapComponentProps {
  onBoundaryChange: (boundaries: any) => void;
  initialBoundaries?: any | null;
}

// Since Leaflet and React-Leaflet require window/DOM and don't work with SSR,
// we'll create a wrapper component that only renders on the client side
const ZoneMapComponent = ({ onBoundaryChange, initialBoundaries = null }: ZoneMapComponentProps) => {
  const mapRef = useRef(null);
  const [boundaries, setBoundaries] = useState(initialBoundaries);
  const [mapReady, setMapReady] = useState(false);

  // Mock function to simulate saving boundaries
  const saveBoundaries = () => {
    if (boundaries) {
      onBoundaryChange(boundaries);
      alert('Zone boundaries saved successfully!');
    } else {
      alert('Please draw a boundary first.');
    }
  };

  // Simulate drawing on the map
  const handleMapClick = (e: React.MouseEvent) => {
    // This is just a placeholder - in a real implementation,
    // this would be handled by the map's drawing tools
    
  };

  return (
    <div className="flex flex-col h-full">
      <div className="bg-gray-100 rounded-lg border border-gray-300 h-96 mb-4 relative">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center p-6 bg-white rounded-lg shadow-sm">
            <h3 className="font-semibold mb-2">Map Visualization Placeholder</h3>
            <p className="text-gray-600 text-sm mb-4">
              This is a placeholder for the interactive map. In the actual implementation, 
              this would be replaced with a full Leaflet/Google Maps integration.
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
              <div className="border p-2 rounded-md">
                <div className="font-medium">Draw Mode</div>
                <div>Click to start drawing a polygon</div>
              </div>
              <div className="border p-2 rounded-md">
                <div className="font-medium">Edit Mode</div>
                <div>Drag vertices to adjust the boundary</div>
              </div>
              <div className="border p-2 rounded-md">
                <div className="font-medium">Delete Mode</div>
                <div>Remove a selected area</div>
              </div>
              <div className="border p-2 rounded-md">
                <div className="font-medium">View Mode</div>
                <div>Pan and zoom the map</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="flex justify-end">
        <Button onClick={saveBoundaries}>Save Boundaries</Button>
      </div>
    </div>
  );
};

// Export a dynamic component that only renders on the client
const ZoneMap = (props: ZoneMapComponentProps) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  return <ZoneMapComponent {...props} />;
};

export default ZoneMap; 
