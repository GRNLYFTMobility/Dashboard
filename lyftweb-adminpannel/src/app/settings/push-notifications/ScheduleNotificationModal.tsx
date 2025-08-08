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
import { Textarea } from '../../../components/Textarea';
import { Select } from '../../../components/Select';
import { DatePicker } from '../../../components/DatePicker';
import { TimePicker } from '../../../components/TimePicker';
import { Checkbox } from '../../../components/Checkbox';
import { Label } from '../../../components/Label';
import { NotificationChannel } from '../../../services/notificationService';
import { NotificationSegment } from '../../../services/pushNotificationService';
import { NotificationChannelIcon } from './NotificationChannelIcon';
import { Alert, AlertDescription, AlertTitle } from '../../../components/Alert';
import { AlertCircle, CheckCircle } from 'lucide-react';
import { useToast } from '../../../hooks/useToast';

interface ScheduleNotificationModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function ScheduleNotificationModal({
  onClose,
  onSuccess
}: ScheduleNotificationModalProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [channel, setChannel] = useState<NotificationChannel>('push');
  const [targetType, setTargetType] = useState<'all' | 'segment' | 'specific'>('all');
  const [segments, setSegments] = useState<NotificationSegment[]>([]);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string>('');
  const [scheduledDate, setScheduledDate] = useState<Date | undefined>(new Date());
  const [scheduledTime, setScheduledTime] = useState<Date | undefined>(new Date());
  const [recipientIds, setRecipientIds] = useState<string>('');
  const [isRepeat, setIsRepeat] = useState(false);
  const [repeatType, setRepeatType] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    // Fetch segments if needed for segment targeting
    if (targetType === 'segment') {
      fetchSegments();
    }
  }, [targetType]);

  const fetchSegments = async () => {
    try {
      const response = await fetch('/api/notifications/segments');
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch segments');
      }

      setSegments(data.segments || []);
    } catch (error) {
      console.error('Error fetching segments:', error);
      addToast({
        title: 'Error',
        description: (error as Error).message,
        type: 'error',
      });
    }
  };

  const combineDateTime = () => {
    if (!scheduledDate || !scheduledTime) return new Date();

    // Combine date and time
    const combined = new Date(scheduledDate);
    combined.setHours(
      scheduledTime.getHours(),
      scheduledTime.getMinutes(),
      0,
      0
    );
    return combined;
  };

  const handleSubmit = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Validate inputs
      if (!title.trim() || !body.trim()) {
        setError('Title and body are required');
        return;
      }

      if (targetType === 'segment' && !selectedSegmentId) {
        setError('Please select a segment');
        return;
      }

      if (targetType === 'specific' && !recipientIds.trim()) {
        setError('Please enter at least one recipient ID');
        return;
      }

      // Prepare notification data
      const scheduledAt = combineDateTime();
      const payload: any = {
        title,
        body,
        channel,
        target_type: targetType,
        scheduled_at: scheduledAt.toISOString(),
        repeat_type: isRepeat ? repeatType : 'none'
      };

      // Add target-specific data
      if (targetType === 'segment') {
        const selectedSegment = segments.find(s => s.id === selectedSegmentId);
        payload.target_segment = {
          id: selectedSegmentId,
          user_type: selectedSegment?.user_type || 'both',
          filter_criteria: selectedSegment?.filter_criteria || {}
        };
      } else if (targetType === 'specific') {
        payload.recipient_ids = recipientIds.split(',').map(id => id.trim());
      }

      // Schedule the notification
      const response = await fetch('/api/notifications/scheduled', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to schedule notification');
      }

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
      }, 1500);
    } catch (error) {
      console.error('Error scheduling notification:', error);
      setError((error as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Schedule New Notification</DialogTitle>
          <DialogDescription>
            Schedule a notification to be sent at a specific time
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

          {success && (
            <Alert variant="success">
              <CheckCircle className="h-4 w-4" />
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>Notification scheduled successfully</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="notification-title">Title</Label>
            <Input
              id="notification-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Notification title"
              disabled={isLoading || success}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notification-body">Message</Label>
            <Textarea
              id="notification-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Notification message"
              rows={3}
              disabled={isLoading || success}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notification-channel">Channel</Label>
            <Select
              id="notification-channel"
              value={channel}
              onChange={(e) => setChannel(e.target.value as NotificationChannel)}
              disabled={isLoading || success}
            >
              <option value="push">Push Notification</option>
              <option value="sms">SMS</option>
              <option value="email">Email</option>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="target-type">Target Recipients</Label>
            <Select
              id="target-type"
              value={targetType}
              onChange={(e) => setTargetType(e.target.value as 'all' | 'segment' | 'specific')}
              disabled={isLoading || success}
            >
              <option value="all">All Users</option>
              <option value="segment">Segment</option>
              <option value="specific">Specific Users</option>
            </Select>
          </div>

          {targetType === 'segment' && (
            <div className="space-y-2">
              <Label htmlFor="segment">Select Segment</Label>
              <Select
                id="segment"
                value={selectedSegmentId}
                onChange={(e) => setSelectedSegmentId(e.target.value)}
                disabled={isLoading || success}
              >
                <option value="">Select a segment</option>
                {segments.map((segment) => (
                  <option key={segment.id} value={segment.id}>
                    {segment.name} ({segment.user_type})
                  </option>
                ))}
              </Select>
            </div>
          )}

          {targetType === 'specific' && (
            <div className="space-y-2">
              <Label htmlFor="recipient-ids">
                Recipient IDs (comma separated)
              </Label>
              <Textarea
                id="recipient-ids"
                value={recipientIds}
                onChange={(e) => setRecipientIds(e.target.value)}
                placeholder="e.g. user-123, user-456"
                rows={2}
                disabled={isLoading || success}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="scheduled-date">Date</Label>
              <DatePicker
                date={scheduledDate}
                setDate={setScheduledDate}
                disabled={isLoading || success}
                placeholder="Select date"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scheduled-time">Time</Label>
              <TimePicker
                time={scheduledTime ? `${scheduledTime.getHours().toString().padStart(2, '0')}:${scheduledTime.getMinutes().toString().padStart(2, '0')}` : undefined}
                setTime={(timeStr) => {
                  if (timeStr) {
                    const [hours, minutes] = timeStr.split(':').map(Number);
                    const newTime = new Date();
                    newTime.setHours(hours, minutes);
                    setScheduledTime(newTime);
                  } else {
                    setScheduledTime(undefined);
                  }
                }}
                disabled={isLoading || success}
                placeholder="Select time"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="is-repeat"
              checked={isRepeat}
              onCheckedChange={(checked) => setIsRepeat(!!checked)}
              disabled={isLoading || success}
            />
            <Label htmlFor="is-repeat">Repeat notification</Label>
          </div>

          {isRepeat && (
            <div className="space-y-2">
              <Label htmlFor="repeat-type">Repeat Frequency</Label>
              <Select
                id="repeat-type"
                value={repeatType}
                onChange={(e) => setRepeatType(e.target.value as 'daily' | 'weekly' | 'monthly')}
                disabled={isLoading || success}
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </Select>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isLoading || success}
            isLoading={isLoading}
          >
            <NotificationChannelIcon channel={channel} className="h-4 w-4 mr-2" />
            Schedule Notification
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
} 
