"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker, ChevronProps } from "react-day-picker"
import { ar } from "date-fns/locale"
import { cn } from "@/app/lib/utils"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      locale={ar}
      dir="rtl"
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        months: "flex flex-col sm:flex-row gap-2",
        month: "flex flex-col gap-4 relative",
        month_caption: "flex justify-center pt-1 relative items-center w-full",
        caption_label: "text-[13px] font-medium text-gray-700",
        nav: "absolute inset-x-0 top-1 flex items-center justify-between px-1 z-10",
        button_previous: cn(
          "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
          "inline-flex items-center justify-center rounded-md text-[13px] font-medium",
          "ring-offset-white transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
          "disabled:pointer-events-none disabled:opacity-50"
        ),
        button_next: cn(
          "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
          "inline-flex items-center justify-center rounded-md text-[13px] font-medium",
          "ring-offset-white transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
          "disabled:pointer-events-none disabled:opacity-50"
        ),
        month_grid: "w-full border-collapse space-x-1",
        weekdays: "flex",
        weekday: "text-gray-500 rounded-md w-9 font-normal text-[12px]",
        week: "flex w-full mt-2",
        day: cn(
          "relative p-0 text-center text-[13px] focus-within:relative focus-within:z-20",
          "[&:has([aria-selected])]:bg-primary/10 first:[&:has([aria-selected])]:rounded-r-md last:[&:has([aria-selected])]:rounded-l-md",
          "h-9 w-9 p-0 font-normal aria-selected:opacity-100",
          "inline-flex items-center justify-center rounded-md text-[13px] font-medium",
          "ring-offset-white transition-colors",
          "hover:bg-gray-100 hover:text-gray-900",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
          "disabled:pointer-events-none disabled:opacity-50"
        ),
        day_button: "w-full h-full",
        selected: "bg-primary text-white hover:bg-primary-hover hover:text-white focus:bg-primary focus:text-white",
        today: "bg-gray-100 text-gray-900",
        outside: "text-gray-400 opacity-50",
        disabled: "text-gray-400 opacity-50",
        range_middle: "aria-selected:bg-primary/20 aria-selected:text-gray-900",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, ...props }: ChevronProps) => {
          const Icon = orientation === "left" ? ChevronRight : ChevronLeft
          return <Icon className="h-4 w-4" {...props} />
        },
      }}
      {...props}
    />
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
