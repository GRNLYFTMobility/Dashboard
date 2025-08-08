'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/Dialog';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { Checkbox } from '../../../components/Checkbox';
import { Label } from '../../../components/Label';
import { Slider } from '../../../components/Slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/Select';
import { Switch } from '../../../components/Switch';
import { Alert, AlertDescription, AlertTitle } from '../../../components/Alert';
import { broadcastRideToDrivers, getBroadcastTemplates } from '../../../services/broadcastNotificationService';
import { AlertCircle, Bell, Check, Info } from 'lucide-react';
import { NotificationChannel } from '../../../services/notificationService';

interface BroadcastModalProps {
  isOpen: boolean;
  onClose: () => void;
  rideId: string;
  pickupLatitude: number;
  pickupLongitude: number;
  onBroadcastComplete: (result: any) => void;
}

export default function BroadcastModal({
  isOpen,
  onClose,
  rideId,
  pickupLatitude,
  pickupLongitude,
  onBroadcastComplete
}: BroadcastModalProps) {
  // Broadcast configuration
  const [radius, setRadius] = useState(5);
  const [maxDrivers, setMaxDrivers] = useState(20);
  const [channels, setChannels] = useState<NotificationChannel[]>(['push']);
  const [strategy, setStrategy] = useState<'sequential' | 'parallel'>('sequential');
  const [enableFallback, setEnableFallback] = useState(true);
  const [fallbackDelay, setFallbackDelay] = useState(30);
  const [customTemplates, setCustomTemplates] = useState(false);
  const [templates, setTemplates] = useState<Record<NotificationChannel, string>>({
    push: 'new_ride_request',
    sms: 'new_ride_request',
    email: 'new_ride_request'
  });
  const [availableTemplates, setAvailableTemplates] = useState<Record<NotificationChannel, string[]>>({
    push: [],
    sms: [],
    email: []
  });

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [result, setResult] = useState<any>(null);

  // Load available templates on mount
  useEffect(() => {
    async function loadTemplates() {
      const templateOptions = await getBroadcastTemplates();
      setAvailableTemplates(templateOptions);
    }
    
    if (isOpen) {
      loadTemplates();
    }
  }, [isOpen]);

  const handleBroadcast = async () => {
    setIsLoading(true);
    setError(null);
    setIsSuccess(false);
    
    try {
      // Prepare configuration
      const config = {
        radiusKm: radius,
        maxDrivers,
        channels,
        ...(enableFallback && {
          fallbackDelay,
          fallbackOrder: ['push', 'sms', 'email'].filter(ch => channels.includes(ch as NotificationChannel)) as NotificationChannel[]
        }),
        ...(customTemplates && {
          messageTemplates: channels.reduce((acc, channel) => {
            acc[channel] = templates[channel];
            return acc;
          }, {} as Record<NotificationChannel, string>)
        })
      };

      // Broadcast ride
      const broadcastResult = await broadcastRideToDrivers(
        rideId,
        pickupLatitude,
        pickupLongitude,
        config,
        strategy
      );

      if (broadcastResult.success) {
        setIsSuccess(true);
        setResult(broadcastResult);
        onBroadcastComplete(broadcastResult);
      } else {
        setError(broadcastResult.error || 'Failed to broadcast ride');
      }
    } catch (error: any) {
      setError(error.message || 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChannelToggle = (channel: NotificationChannel, checked: boolean) => {
    if (checked) {
      setChannels(prev => [...prev, channel]);
    } else {
      setChannels(prev => prev.filter(ch => ch !== channel));
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      setError(null);
      setIsSuccess(false);
      setResult(null);
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Broadcast Ride to Drivers</DialogTitle>
          <DialogDescription>
            Configure how this ride request will be broadcast to nearby drivers.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {isSuccess && (
            <Alert variant="success">
              <Check className="h-4 w-4" />
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>
                Notification sent to {result?.notifiedCount} nearby drivers.
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="radius">Search Radius: {radius} km</Label>
            <Slider
              id="radius"
              min={1}
              max={10}
              step={1}
              value={[radius]}
              onValueChange={([value]) => setRadius(value)}
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="max-drivers">Maximum Drivers: {maxDrivers}</Label>
            <Slider
              id="max-drivers"
              min={5}
              max={50}
              step={5}
              value={[maxDrivers]}
              onValueChange={([value]) => setMaxDrivers(value)}
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label>Notification Channels</Label>
            <div className="grid grid-cols-3 gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="channel-push"
                  checked={channels.includes('push')}
                  onCheckedChange={(checked) => handleChannelToggle('push', !!checked)}
                  disabled={isLoading}
                />
                <Label htmlFor="channel-push">Push</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="channel-sms"
                  checked={channels.includes('sms')}
                  onCheckedChange={(checked) => handleChannelToggle('sms', !!checked)}
                  disabled={isLoading}
                />
                <Label htmlFor="channel-sms">SMS</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="channel-email"
                  checked={channels.includes('email')}
                  onCheckedChange={(checked) => handleChannelToggle('email', !!checked)}
                  disabled={isLoading}
                />
                <Label htmlFor="channel-email">Email</Label>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="strategy">Distribution Strategy</Label>
            <Select
              value={strategy}
              onValueChange={(value) => setStrategy(value as 'sequential' | 'parallel')}
              disabled={isLoading}
            >
              <SelectTrigger id="strategy">
                <SelectValue placeholder="Select strategy" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sequential">Sequential (One driver at a time)</SelectItem>
                <SelectItem value="parallel">Parallel (All drivers at once)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="enable-fallback"
              checked={enableFallback}
              onCheckedChange={setEnableFallback}
              disabled={isLoading || channels.length <= 1}
            />
            <Label htmlFor="enable-fallback">Enable Channel Fallback</Label>
          </div>

          {enableFallback && channels.length > 1 && (
            <div className="space-y-2 ml-6">
              <Label htmlFor="fallback-delay">Fallback Delay: {fallbackDelay} seconds</Label>
              <Slider
                id="fallback-delay"
                min={10}
                max={60}
                step={5}
                value={[fallbackDelay]}
                onValueChange={([value]) => setFallbackDelay(value)}
                disabled={isLoading}
              />
              <p className="text-sm text-gray-500">
                If the primary channel fails, the system will wait this long before trying the next channel.
              </p>
            </div>
          )}

          <div className="flex items-center space-x-2">
            <Switch
              id="custom-templates"
              checked={customTemplates}
              onCheckedChange={setCustomTemplates}
              disabled={isLoading}
            />
            <Label htmlFor="custom-templates">Use Custom Templates</Label>
          </div>

          {customTemplates && (
            <div className="space-y-4 ml-6">
              {channels.map((channel) => (
                <div key={channel} className="space-y-2">
                  <Label htmlFor={`template-${channel}`}>{channel.charAt(0).toUpperCase() + channel.slice(1)} Template</Label>
                  <Select
                    value={templates[channel]}
                    onValueChange={(value) => setTemplates(prev => ({ ...prev, [channel]: value }))}
                    disabled={isLoading}
                  >
                    <SelectTrigger id={`template-${channel}`}>
                      <SelectValue placeholder={`Select ${channel} template`} />
                    </SelectTrigger>
                    <SelectContent>
                      {availableTemplates[channel].map((template) => (
                        <SelectItem key={template} value={template}>
                          {template}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleBroadcast} disabled={isLoading || channels.length === 0} isLoading={isLoading}>
            <Bell className="h-4 w-4 mr-2" />
            Broadcast
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
} 