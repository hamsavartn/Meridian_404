'use client';

import * as React from 'react';
import { Slider as SliderPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root>) {
  const values = React.useMemo(
    () =>
      Array.isArray(value)
        ? value
        : Array.isArray(defaultValue)
          ? defaultValue
          : [min, max],
    [value, defaultValue, min, max],
  );

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      className={cn(
        'relative flex min-h-[44px] w-full touch-none items-center select-none data-[disabled]:opacity-40',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="relative h-2 w-full grow overflow-hidden rounded-[2px] border border-cabinet-ridge bg-cabinet-recessed"
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className="absolute h-full bg-tuning-phosphor/75"
        />
      </SliderPrimitive.Track>
      {Array.from({ length: values.length }, (_, index) => (
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          key={index}
          aria-label={
            values.length === 1
              ? ariaLabel
              : ariaLabel
                ? `${ariaLabel} thumb ${index + 1}`
                : undefined
          }
          aria-labelledby={ariaLabelledBy}
          className="block size-5 shrink-0 cursor-ew-resize rounded-[2px] border-2 border-cabinet-blackout bg-tuning-phosphor shadow-md transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone-lettering focus-visible:ring-offset-2 focus-visible:ring-offset-cabinet-blackout disabled:pointer-events-none"
        />
      ))}
    </SliderPrimitive.Root>
  );
}

export { Slider };
