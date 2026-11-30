'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Tabs as TabsPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

function Tabs({
  className,
  orientation = 'horizontal',
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      className={cn(
        'group/tabs flex gap-3 data-[orientation=horizontal]:flex-col',
        className,
      )}
      {...props}
    />
  );
}

const tabsListVariants = cva(
  'group/tabs-list inline-flex w-fit items-center justify-start gap-2 rounded-[2px] border border-cabinet-ridge bg-cabinet-recessed p-1 text-bone-muted',
  {
    variants: {
      variant: {
        default: 'bg-cabinet-recessed',
        line: 'gap-2 border-x-0 border-t-0 bg-transparent px-0 pb-2',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

function TabsList({
  className,
  variant = 'default',
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  );
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] border border-cabinet-ridge bg-cabinet-surface px-4 py-2 text-xs font-bold tracking-widest uppercase text-bone-muted transition-colors hover:border-bone-lettering hover:text-bone-lettering focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tuning-phosphor disabled:pointer-events-none disabled:opacity-50 data-[state=active]:border-tuning-phosphor data-[state=active]:bg-cabinet-blackout data-[state=active]:text-tuning-phosphor',
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn('flex-1 outline-none', className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants };
