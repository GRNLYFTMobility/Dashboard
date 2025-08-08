'use client';

import * as React from 'react';
import { Clock } from 'lucide-react';

import { cn } from '../lib/utils';
import { Button } from './Button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './Select';
import { Popover, PopoverContent, PopoverTrigger } from './Popover';

export interface TimePickerProps {
  time?: string;
  setTime: (time?: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function TimePicker({
  time,
  setTime,
  disabled = false,
  placeholder = "Select time"
}: TimePickerProps) {
  const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
  const minutes = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));
  const [selectedHour, setSelectedHour] = React.useState<string>(time?.split(':')[0] || '00');
  const [selectedMinute, setSelectedMinute] = React.useState<string>(time?.split(':')[1] || '00');

  React.useEffect(() => {
    if (selectedHour && selectedMinute) {
      setTime(`${selectedHour}:${selectedMinute}`);
    }
  }, [selectedHour, selectedMinute, setTime]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'w-full justify-start text-left font-normal',
            !time && 'text-gray-500'
          )}
          disabled={disabled}
        >
          <Clock className="mr-2 h-4 w-4" />
          {time ? time : <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-4">
        <div className="flex items-center space-x-2">
          <Select
            value={selectedHour}
            onValueChange={setSelectedHour}
          >
            <SelectTrigger className="w-20">
              <SelectValue placeholder="Hour" />
            </SelectTrigger>
            <SelectContent>
              {hours.map((hour) => (
                <SelectItem key={hour} value={hour}>
                  {hour}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-center">:</span>
          <Select
            value={selectedMinute}
            onValueChange={setSelectedMinute}
          >
            <SelectTrigger className="w-20">
              <SelectValue placeholder="Minute" />
            </SelectTrigger>
            <SelectContent>
              {minutes.map((minute) => (
                <SelectItem key={minute} value={minute}>
                  {minute}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </PopoverContent>
    </Popover>
  );
} 
