"use client"

import * as React from "react"
import { format, parse } from "date-fns"
import { ar } from "date-fns/locale"
import { Calendar as CalendarIcon } from "lucide-react"
import { cn } from "@/app/lib/utils"
import { Calendar } from "@/app/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/app/components/ui/popover"

export interface DatePickerProps {
  date?: Date | string
  onDateChange?: (date: Date | undefined) => void
  onDateStringChange?: (dateString: string) => void
  label?: string
  placeholder?: string
  error?: string
  disabled?: boolean
  className?: string
}

export function DatePicker({
  date,
  onDateChange,
  onDateStringChange,
  label,
  placeholder = "Select date",
  error,
  disabled,
  className,
}: DatePickerProps) {
  const id = React.useId()
  
  // Convert string date to Date object if needed
  const dateObject = typeof date === 'string' && date ? parse(date, 'yyyy-MM-dd', new Date()) : date as Date | undefined
  
  const handleDateChange = (newDate: Date | undefined) => {
    onDateChange?.(newDate)
    if (newDate && onDateStringChange) {
      onDateStringChange(format(newDate, 'yyyy-MM-dd'))
    }
  }
  
  return (
    <div className={cn("w-full", className)}>
      {label && (
        <label
          htmlFor={id}
          className="block text-[13px] font-bold text-gray-700 mb-2"
        >
          {label}
        </label>
      )}
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            className={cn(
              "w-full flex items-center justify-between px-4 py-2 border border-gray-300 rounded-lg bg-white text-[13px] transition-colors outline-none",
              "hover:border-gray-400 focus:ring-2 focus:ring-primary focus:border-transparent",
              "disabled:bg-gray-50 disabled:cursor-not-allowed",
              !dateObject ? "text-gray-400" : "text-gray-800",
              error && "border-red-500"
            )}
          >
            <span>{dateObject ? format(dateObject, "PPP", { locale: ar }) : placeholder}</span>
            <CalendarIcon className="h-4 w-4 text-gray-400 shrink-0" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={dateObject}
            onSelect={handleDateChange}
            initialFocus
          />
        </PopoverContent>
      </Popover>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}
